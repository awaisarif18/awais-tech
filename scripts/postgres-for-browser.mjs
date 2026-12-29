// Copies PGlite, a Postgres that runs in the browser, to public/postgres/ for the Undo case study.
// Runs before `npm run dev` and `npm run build`. The large files are zipped, and postgres.worker.ts unzips them.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const from = path.dirname(fileURLToPath(import.meta.resolve("@electric-sql/pglite")));
const to = path.resolve("public/postgres");
const { version } = JSON.parse(readFileSync(path.join(from, "../package.json"), "utf8"));
const stamp = path.join(to, "version.txt");

const current = () => { try { return readFileSync(stamp, "utf8"); } catch { return ""; } };
if (current() !== version) {
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  // index.js and the files it imports, without the ones for Node or for saving to disk.
  const scripts = new Set(["index.js"]);
  for (const name of scripts) {
    const code = readFileSync(path.join(from, name), "utf8");
    writeFileSync(path.join(to, name), code);
    for (const [, file] of code.matchAll(/(?:from|import)"\.\/([\w-]+\.js)"/g)) scripts.add(file);
  }
  for (const name of ["pglite.wasm", "initdb.wasm", "pglite.data"]) writeFileSync(path.join(to, `${name}.gz`), gzipSync(readFileSync(path.join(from, name)), { level: 9 }));
  writeFileSync(stamp, version);
}
