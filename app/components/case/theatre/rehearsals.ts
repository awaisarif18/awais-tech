import type { StageSet } from "./shop";

const each = <Item>(make: (rope: number) => Item) => Array.from({ length: 8 }, (_, rope) => make(rope));
/** Every fourth user is inactive, so that is every fourth rope. */
const idle = (rope: number) => rope % 4 === 3;

/** The shop before anything happens. */
export const whole: StageSet = {
  counts: { users: 1000, products: 50, orders: 3000, payments: 3000 },
  ropes: each(() => true),
  pieces: each(() => [true, true, true]),
  coins: each(() => [true, true, true]),
  phones: each(() => true),
  prices: ["5.00", "10.00"],
};

/** The shop without its inactive users, and without everything that was tied to them. */
export const cleaned: StageSet = {
  ...whole,
  counts: { users: 750, products: 50, orders: 2250, payments: 2250 },
  ropes: each((rope) => !idle(rope)),
  pieces: each((rope) => Array(3).fill(!idle(rope))),
  coins: each((rope) => Array(3).fill(!idle(rope))),
  phones: each((rope) => !idle(rope)),
};

/** Somebody orders while the director decides: an inactive user (rope 3), or while undoing an active one (rope 0). */
export const withLateOrder = (set: StageSet, rope: number): StageSet => ({ ...set, late: rope, counts: { ...set.counts, orders: (set.counts.orders ?? 0) + 1 } });

/** The way back. Lost rows return to the live database; for edits, the whole backup goes into a new one. */
export type Undoing = {
  button: string; ask: string;
  /** What the approval page says will happen, and the rehearsal's report. */
  detail: string; report?: string;
  /** The first stage while undoing. */
  name: string; after: StageSet;
  saved: string; savedAfterOrder?: string; note: string;
  /** The live database is left alone. */
  apart?: boolean;
};

export type Request = {
  id: string;
  /** The button, and how the agent asks for it. */
  name: string; ask: string;
  sql: string;
  report: string;
  /** What is worth knowing about this one. */
  note: string;
  /** The stage after the rehearsal. Without it, Undo refused the change. */
  after?: StageSet;
  /** What Undo says when the live result matches, and when a late order got in the way. */
  saved?: string; cancelled?: string;
  undo?: Undoing;
};

const cleanup = `  public.orders: 0 added, 0 updated, 750 deleted (had 3,000)
  public.payments: 0 added, 0 updated, 750 deleted (had 3,000)
  public.users: 0 added, 0 updated, 250 deleted (had 1,000)`;
const putBack = (orders: string) => `  public.orders: 750 added, 0 updated, 0 deleted (had ${orders})
  public.payments: 750 added, 0 updated, 0 deleted (had 2,250)
  public.users: 250 added, 0 updated, 0 deleted (had 750)`;

/** No rows are missing after an edit, so Undo offers the whole backup. */
const recover = (backup: string, id: string): Undoing => ({
  button: "Recover the Backup", ask: "No rows are missing, only changed. Shall I open the backup next door?",
  detail: `Restore backup ${backup} into a new database named shop_recovered_${id}.\nThe live database is not changed.`,
  name: "The new database", after: whole, apart: true,
  saved: `RECOVERED into the new database shop_recovered_${id}. The live database was not changed.`,
  note: "Undo puts back rows that are gone, not old versions of rows that are still there. With the backup beside the live database, you copy over what you need.",
});

/** Undo's own answers, recorded with version 0.2 on its demo shop. The examples of deleted rows are left out. */
export const requests: Request[] = [
  {
    id: "clean", name: "Clean up inactive users", ask: "Can I clear away the users who never come back?",
    sql: "DELETE FROM users WHERE NOT active",
    report: `RISK: HIGH (rows are deleted from more than one table)

What happened on the copy:
${cleanup}

Linked deletes:
  public.orders rows are linked to public.users
  public.payments rows are linked to public.orders`,
    note: "One short, correct line. It never mentions orders or payments, so you only find out by running it.",
    after: cleaned,
    saved: cleanup,
    cancelled: `Expected:
${cleanup}
Got:
  public.orders: 0 added, 0 updated, 751 deleted (had 3,001)
  public.payments: 0 added, 0 updated, 750 deleted (had 3,000)
  public.users: 0 added, 0 updated, 250 deleted (had 1,000)`,
    undo: {
      button: "Put the Rows Back", ask: "I still have the backup. Shall I put them back?",
      detail: `Put back rows from backup a561c33a that are missing from the live database:
  public.users: 250 rows
  public.orders: 750 rows
  public.payments: 750 rows`,
      report: `RISK: LOW (it only adds things)

What happened on the copy:
${putBack("2,250")}`,
      name: "The rehearsal", after: whole,
      saved: putBack("2,250"), savedAfterOrder: putBack("2,251"),
      note: "Putting rows back is a change too, so it gets a rehearsal and needs your signature. Users come first, so that no order arrives before its user.",
    },
  },
  {
    id: "price", name: "Raise all prices by 10%", ask: "Shall I raise every price by 10%?",
    sql: "UPDATE products SET price = price * 1.1",
    report: `RISK: HIGH (at least half of public.products is affected)

What happened on the copy:
  public.products: 0 added, 50 updated, 0 deleted (had 50)

Examples from public.products (text is hidden as ***):
  updated id=1: price: 5.0 -> 5.5
  updated id=2: price: 10.0 -> 11.0
  updated id=3: price: 15.0 -> 16.5`,
    note: "The report shows numbers but hides names and emails, because the agent reads it too.",
    after: { ...whole, prices: ["5.50", "11.00"] },
    saved: "  public.products: 0 added, 50 updated, 0 deleted (had 50)",
    undo: recover("cc3d036b", "bd3f934e"),
  },
  {
    id: "phone", name: "Remove the phone column", ask: "Nobody needs the phone numbers, right?",
    sql: "ALTER TABLE users DROP COLUMN phone",
    report: `RISK: HIGH (something is removed from the database structure)

What happened on the copy:
  removed: column public.users.phone

Dropping public.users.phone loses 1,000 stored values.`,
    note: "Not one row is deleted here, so counting rows alone would miss it. Undo compares the structure as well.",
    after: { ...whole, phones: each(() => false) },
    saved: "  removed: column public.users.phone",
    undo: recover("6841aa0b", "927e8593"),
  },
  {
    id: "sneak", name: "Clean up, with a hidden COMMIT", ask: "Same cleanup, but I added a COMMIT to save time.",
    sql: "DELETE FROM users WHERE NOT active; COMMIT;",
    report: "The rehearsal failed and nothing was changed: EXECUTE of transaction commands is not implemented",
    note: "COMMIT saves everything on the spot, before anyone can check. Undo hands the change to Postgres in a form where Postgres itself refuses to save, so there is no list of forbidden words to get around.",
  },
];
