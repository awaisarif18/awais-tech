/**
 * A real Postgres in the visitor's browser, for "Write your own SQL". It measures a change the way Undo does
 * (undo/measure.py), but on one database: the rehearsal is rolled back, and signing it runs it again for real.
 * It runs in a worker, so SQL that never ends can be stopped. Its files come from scripts/postgres-for-browser.mjs.
 */
import type { PGlite } from "@electric-sql/pglite";
import { number, shopSql, tables, type Answer, type Ask, type Counts, type StageSet } from "./shop";

type Effect = { rows: Map<string, [added: number, updated: number, deleted: number]>; before: Map<string, number>; gone: string[]; fresh: string[]; changed: string[] };

const files = `${self.location.origin}/postgres`;
const say = (answer: Answer) => self.postMessage(answer);

const zipped = ["pglite.wasm", "initdb.wasm", "pglite.data"];

/** Downloads the three large files side by side, says how far along they are, and unzips them on the way. */
async function download() {
  const responses = await Promise.all(zipped.map((name) => fetch(`${files}/${name}.gz`)));
  if (responses.some(({ ok, body }) => !ok || !body)) throw new Error("The files didn't load");
  const total = responses.reduce((sum, { headers }) => sum + Number(headers.get("content-length")), 0);
  let loaded = 0, told = -1;
  const count = () => new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(chunk, controller) {
      loaded += chunk.length;
      const percent = Math.floor(loaded / total * 100);
      if (percent !== told) { told = percent; say({ progress: { loaded, total } }); }
      controller.enqueue(chunk);
    },
  });
  return Promise.all(responses.map(({ body }) => new Response(body!.pipeThrough(count()).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()));
}

async function start() {
  const [{ PGlite }, [postgres, setup, data]] = await Promise.all([
    import(/* turbopackIgnore: true */ `${files}/index.js`) as Promise<typeof import("@electric-sql/pglite")>,
    download(),
  ]);
  const [pgliteWasmModule, initdbWasmModule] = await Promise.all([WebAssembly.compile(postgres), WebAssembly.compile(setup)]);
  const db = await PGlite.create({ pgliteWasmModule, initdbWasmModule, fsBundle: new Blob([data]) });
  await db.exec(shopSql + backupSql);
  return db;
}

/** The shop as it was, for putting rows back. Undo keeps it in a file instead. */
const backupSql = `CREATE SCHEMA undo_backup;${tables.map((table) => `CREATE TABLE undo_backup.${table} AS SELECT * FROM public.${table};`).join("")}`;

const quote = (text: string) => `'${text.replaceAll("'", "''")}'`;
const ours = "n.nspname !~ '^pg_' AND n.nspname NOT IN ('information_schema', 'undo_backup')";
const tableList = `SELECT format('%I.%I', n.nspname, c.relname) AS name, c.oid FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind = 'r' AND ${ours} ORDER BY 1`;
/** Every object with its definition, as in Undo, without policies and domains. */
const objectList = `
WITH n AS (SELECT oid, nspname FROM pg_namespace n WHERE ${ours}),
     c AS (SELECT c.*, format('%I.%I', n.nspname, c.relname) AS name FROM pg_class c JOIN n ON n.oid = c.relnamespace)
SELECT 'schema ' || quote_ident(nspname) AS name, '' AS body FROM n
UNION ALL SELECT CASE relkind WHEN 'v' THEN 'view ' WHEN 'm' THEN 'materialized view ' WHEN 'S' THEN 'sequence ' ELSE 'table ' END || name,
    CASE WHEN relkind IN ('v', 'm') THEN pg_get_viewdef(oid) ELSE '' END FROM c WHERE relkind IN ('r', 'p', 'v', 'm', 'S')
UNION ALL SELECT format('column %s.%I', c.name, attname), concat_ws(' ', format_type(atttypid, atttypmod), attnotnull, pg_get_expr(adbin, adrelid))
    FROM c JOIN pg_attribute a ON attrelid = c.oid LEFT JOIN pg_attrdef ON adrelid = attrelid AND adnum = attnum
    WHERE relkind IN ('r', 'p') AND attnum > 0 AND NOT attisdropped
UNION ALL SELECT format('index %s.%I', c.name, i.relname), pg_get_indexdef(indexrelid) FROM c JOIN pg_index ON indrelid = c.oid JOIN pg_class i ON i.oid = indexrelid
UNION ALL SELECT format('constraint %s.%I', c.name, conname), pg_get_constraintdef(k.oid) FROM c JOIN pg_constraint k ON conrelid = c.oid
UNION ALL SELECT format('trigger %s.%I', c.name, tgname), pg_get_triggerdef(t.oid) FROM c JOIN pg_trigger t ON tgrelid = c.oid WHERE NOT tgisinternal
UNION ALL SELECT format('function %I.%I(%s)', nspname, proname, pg_get_function_identity_arguments(p.oid)),
    CASE WHEN prokind IN ('f', 'p') THEN pg_get_functiondef(p.oid) END FROM pg_proc p JOIN n ON n.oid = pronamespace`;
const linkList = `SELECT DISTINCT format('%I.%I', cn.nspname, c.relname) AS child_name, format('%I.%I', pn.nspname, p.relname) AS parent_name
FROM pg_constraint k JOIN pg_class c ON c.oid = conrelid JOIN pg_namespace cn ON cn.oid = c.relnamespace JOIN pg_class p ON p.oid = confrelid JOIN pg_namespace pn ON pn.oid = p.relnamespace
WHERE contype = 'f' AND conrelid <> confrelid ORDER BY 1`;

let db: PGlite;
/** A signed change stays, so the next rehearsal starts with a new shop. */
let used = false;

const all = async <Row>(sql: string) => (await db.query<Row>(sql)).rows;

async function countRows() {
  const counts = new Map<string, number>();
  for (const { name } of await all<{ name: string }>(tableList)) counts.set(name, (await all<{ n: number }>(`SELECT count(*)::int AS n FROM ONLY ${name}`))[0].n);
  return counts;
}
/** Postgres's own counters. This one-user Postgres doesn't reset them for each transaction, so they are read twice. */
const countWrites = async () => new Map((await all<{ name: string; added: number; updated: number }>("SELECT format('%I.%I', schemaname, relname) AS name, n_tup_ins::int AS added, n_tup_upd::int AS updated FROM pg_stat_xact_user_tables")).map(({ name, added, updated }) => [name, [added, updated]]));
const listObjects = async () => new Map((await all<{ name: string; body: string | null }>(objectList)).map(({ name, body }) => [name, body]));

async function runAndMeasure(sql: string): Promise<Effect> {
  const before = await countRows(), old = await listObjects(), earlier = await countWrites();
  // Postgres refuses COMMIT and the like inside EXECUTE, so the change can't leave this transaction.
  await db.query(`DO ${quote(`BEGIN EXECUTE ${quote(sql)}; END`)}`);
  await db.query("SET CONSTRAINTS ALL IMMEDIATE");
  const after = await countRows(), now = await listObjects();
  const done = await countWrites();
  const rows: Effect["rows"] = new Map();
  for (const table of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    // A dropped table takes its counters with it.
    const [added, updated] = [0, 1].map((kind) => (after.has(table) ? (done.get(table)?.[kind] ?? 0) - (earlier.get(table)?.[kind] ?? 0) : 0));
    const deleted = (before.get(table) ?? 0) + added - (after.get(table) ?? 0);
    if (added || updated || deleted) rows.set(table, [added, updated, deleted]);
  }
  return {
    rows, before,
    fresh: [...now.keys()].filter((name) => !old.has(name)).sort(),
    gone: [...old.keys()].filter((name) => !now.has(name)).sort(),
    changed: [...old.keys()].filter((name) => now.has(name) && now.get(name) !== old.get(name)).sort(),
  };
}

function summary({ rows, before, fresh, gone, changed }: Effect) {
  const lines = [...rows].map(([table, [added, updated, deleted]]) => `  ${table}: ${number(added)} added, ${number(updated)} updated, ${number(deleted)} deleted (had ${number(before.get(table) ?? 0)})`);
  for (const [word, names] of [["added", fresh], ["removed", gone], ["changed", changed]] as const) {
    // A new or dropped table already says so for its columns and indexes.
    const whole = names.filter((name) => name.startsWith("table ")).map((name) => `${name.slice(6)}.`);
    for (const name of names) if (!whole.some((table) => name.slice(name.indexOf(" ") + 1).startsWith(table))) lines.push(`  ${word}: ${name}`);
  }
  return lines.join("\n") || "  nothing";
}

function risk({ rows, before, fresh, gone, changed }: Effect) {
  const high: string[] = [];
  if (gone.length) high.push("something is removed from the database structure");
  if ([...rows.values()].filter(([, , deleted]) => deleted > 0).length > 1) high.push("rows are deleted from more than one table");
  for (const [table, [, updated, deleted]] of rows) if (before.get(table) && Math.max(updated, deleted) * 2 >= before.get(table)!) high.push(`at least half of ${table} is affected`);
  if (high.length) return `HIGH (${high.join("; ")})`;
  if (changed.length || [...rows.values()].some(([, updated, deleted]) => updated || deleted)) return "MEDIUM (existing data or structure is changed)";
  if (!rows.size && !fresh.length) return "MEDIUM (Undo couldn't see any effect, so review the SQL itself)";
  return "LOW (it only adds things)";
}

async function report(effect: Effect, links: { child_name: string; parent_name: string }[]) {
  const lines = [`RISK: ${risk(effect)}`, "", "What happened on the copy:", summary(effect)];
  const emptied = new Set([...effect.rows].filter(([, [, , deleted]]) => deleted).map(([table]) => table));
  const linked = links.filter(({ child_name, parent_name }) => emptied.has(child_name) && emptied.has(parent_name));
  if (linked.length) lines.push("", "Linked deletes:", ...linked.map(({ child_name, parent_name }) => `  ${child_name} rows are linked to ${parent_name}`));
  return lines.join("\n");
}

/** Draws the shop as it is now. A table or column that is gone counts as empty. */
async function look(): Promise<StageSet> {
  const has = new Set((await all<{ name: string }>("SELECT format('%s.%s', c.relname, a.attname) AS name FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid WHERE c.relnamespace = to_regnamespace('public') AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped")).map(({ name }) => name));
  const there = (table: string, ...columns: string[]) => columns.every((column) => has.has(`${table}.${column}`));
  const counts = {} as Counts;
  for (const table of tables) counts[table] = [...has].some((name) => name.startsWith(`${table}.`)) ? (await all<{ n: number }>(`SELECT count(*)::int AS n FROM public.${table}`))[0].n : null;

  const ropes = Array(8).fill(false), phones = Array(8).fill(false);
  const pieces = ropes.map(() => [false, false, false]), coins = ropes.map(() => [false, false, false]);
  // More than half of what a rope or a piece stands for has to be left.
  if (there("users", "id")) for (const { rope, n } of await all<{ rope: number; n: number }>("SELECT (id - 1) % 8 AS rope, count(*)::int AS n FROM public.users WHERE id BETWEEN 1 AND 1000 GROUP BY 1")) ropes[rope] = n > 62;
  if (there("users", "id", "phone")) for (const { rope, n } of await all<{ rope: number; n: number }>("SELECT (id - 1) % 8 AS rope, count(phone)::int AS n FROM public.users WHERE id BETWEEN 1 AND 1000 GROUP BY 1")) phones[rope] = n > 62;
  for (const [table, column, marks] of [["orders", "id", pieces], ["payments", "order_id", coins]] as const) {
    if (!there(table, column)) continue;
    // Order 1 belongs to user 2, and order 1001 is that user's second one.
    for (const { rope, place, n } of await all<{ rope: number; place: number; n: number }>(`SELECT ${column} % 1000 % 8 AS rope, (${column} - 1) / 1000 AS place, count(*)::int AS n FROM public.${table} WHERE ${column} BETWEEN 1 AND 3000 GROUP BY 1, 2`)) marks[rope][place] = n > 62;
  }
  const prices = there("products", "id", "price") ? (await all<{ price: string }>("SELECT price::text AS price FROM public.products WHERE id IN (1, 2) ORDER BY id")).map(({ price }) => price) : [];
  const [newest] = there("orders", "id", "user_id") ? await all<{ rope: number }>("SELECT (user_id - 1) % 8 AS rope FROM public.orders WHERE id > 3000 ORDER BY id DESC LIMIT 1") : [];
  return { counts, ropes, pieces, coins, phones, prices, late: newest?.rope };
}

const begin = () => db.exec("BEGIN ISOLATION LEVEL REPEATABLE READ");
const same = (a: Effect, b: Effect) => summary({ ...a, before: new Map() }) === summary({ ...b, before: new Map() });
const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function freshShop() {
  await db.exec("ROLLBACK; DROP SCHEMA IF EXISTS public, undo_backup CASCADE; CREATE SCHEMA public; RESET ALL");
  await db.exec(shopSql + backupSql);
  used = false;
}

/** The rehearsed change that waits for a signature. */
let pending: { sql: string; expected: Effect } | undefined;

async function rehearse(sql: string): Promise<Answer> {
  pending = undefined;
  await begin();
  try {
    const links = await all<{ child_name: string; parent_name: string }>(linkList);
    const expected = await runAndMeasure(sql);
    const rehearsal = { ok: true as const, report: await report(expected, links), after: await look() };
    pending = { sql, expected };
    return { rehearsal };
  } catch (error) {
    return { rehearsal: { ok: false, report: `The rehearsal failed and nothing was changed: ${reason(error)}` } };
  } finally {
    await db.exec("ROLLBACK");
  }
}

/** Inserts the rows that are only in the backup, users before their orders. Rows that still exist are left alone. */
async function insertLostRows() {
  const inserts: string[] = [];
  for (const table of tables) {
    const shared = (await all<{ name: string }>(`SELECT quote_ident(b.attname) AS name FROM pg_attribute b JOIN pg_attribute a ON a.attname = b.attname AND a.attrelid = to_regclass('public.${table}')
      WHERE b.attrelid = 'undo_backup.${table}'::regclass AND b.attnum > 0 AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated = '' ORDER BY b.attnum`)).map(({ name }) => name);
    if (!shared.includes("id")) continue;
    const missing = `FROM undo_backup.${table} b WHERE NOT EXISTS (SELECT FROM public.${table} a WHERE a.id = b.id)`;
    if ((await all<{ n: number }>(`SELECT count(*)::int AS n ${missing}`))[0].n) inserts.push(`INSERT INTO public.${table} (${shared.join(", ")}) SELECT ${shared.join(", ")} ${missing}`);
  }
  return inserts.join("; ");
}

async function answer(ask: Ask): Promise<Answer> {
  if (ask.act === "rehearse") {
    if (used) await freshShop();
    return rehearse(ask.sql);
  }
  if (ask.act === "restore") {
    const inserts = await insertLostRows();
    if (inserts) return rehearse(inserts);
    pending = undefined;
    return { rehearsal: { ok: false, report: "No rows are missing from the tables that are still there." } };
  }
  if (!pending) return { failed: "Rehearse the change first." };
  // An inactive user orders during the first change, and somebody who is left while it is undone. Without a shop nobody can.
  const buyer = used ? "(SELECT id FROM public.users ORDER BY (id - 1) % 8, id LIMIT 1)" : "4";
  if (ask.late) await db.exec(`INSERT INTO public.orders VALUES ((SELECT greatest(max(id), 3000) + 1 FROM public.orders), ${buyer}, (SELECT min(id) FROM public.products), now())`).catch(() => {});
  used = true;
  const { sql, expected } = pending;
  pending = undefined;
  await begin();
  try {
    const effect = await runAndMeasure(sql);
    const saved = same(expected, effect);
    await db.exec(saved ? "COMMIT" : "ROLLBACK");
    return { night: { saved, live: await look(), report: saved ? summary(effect) : `Expected:\n${summary(expected)}\nGot:\n${summary(effect)}` } };
  } catch (error) {
    await db.exec("ROLLBACK");
    return { night: { saved: false, live: await look(), report: `Nothing was changed: ${reason(error)}` } };
  }
}

const started = start().then((ready) => { db = ready; say({ ready: true }); });
started.catch((error) => say({ failed: reason(error) }));
let queue: Promise<unknown> = started;
self.onmessage = ({ data }: MessageEvent<Ask>) => { queue = queue.then(() => answer(data)).then(say, (error) => say({ failed: reason(error) })); };
