import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import builtIn from "next/dist/server/lib/incremental-cache/file-system-cache.js";

const FileSystemCache = builtIn.default ?? builtIn;
const maxAge = 60 * 24 * 60 * 60 * 1000;
let cleaned = false;

/**
 * Pages use Next's own cache, in memory only because the server's release folder is read-only.
 * Resized images are saved in .next/cache, which stays writable and is kept between releases.
 * Next's `isrFlushToDisk: false` turns off its disk cache for both, so images need this.
 */
export default class CacheHandler extends FileSystemCache {
  constructor(options) {
    super(options);
    // proxy.ts gets a handler with no folder or file access. It caches nothing, as without this file.
    this.enabled = Boolean(options.serverDistDir);
    if (this.enabled) this.imageDir = path.join(options.serverDistDir, "..", "cache", "resized-images");
  }

  // Keys are case-sensitive but some file systems aren't, so file names use hex.
  imageFile(key) {
    return path.join(this.imageDir, Buffer.from(key).toString("hex"));
  }

  async get(key, context) {
    if (!this.enabled) return null;
    if (context.kind !== "IMAGE") return super.get(key, context);
    try {
      const file = await readFile(this.imageFile(key));
      const start = 4 + file.readUInt32BE(0);
      const { lastModified, ...value } = JSON.parse(file.toString("utf8", 4, start));
      return { lastModified, value: { ...value, buffer: file.subarray(start) } };
    } catch {
      return null;
    }
  }

  async set(key, data, context) {
    if (!this.enabled) return;
    if (data?.kind !== "IMAGE") return super.set(key, data, context);
    const { buffer, ...value } = data;
    const header = Buffer.from(JSON.stringify({ ...value, lastModified: Date.now() }));
    const length = Buffer.alloc(4);
    length.writeUInt32BE(header.length);
    const file = this.imageFile(key);
    const temporary = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}`;
    await mkdir(this.imageDir, { recursive: true });
    await writeFile(temporary, Buffer.concat([length, header, buffer]));
    await rename(temporary, file);
    if (!cleaned) {
      cleaned = true;
      await this.removeOldImages();
    }
  }

  /** An image in use is saved again whenever it's refreshed, so an old file is one nobody needs. */
  async removeOldImages() {
    for (const name of await readdir(this.imageDir)) {
      const file = path.join(this.imageDir, name);
      const info = await stat(file).catch(() => null);
      if (info && Date.now() - info.mtimeMs > maxAge) await rm(file, { force: true });
    }
  }
}
