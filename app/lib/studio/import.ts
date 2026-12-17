import "server-only";
import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";
import path from "node:path";
import { eq } from "drizzle-orm";
import { Unzip, UnzipInflate } from "fflate";
import { siteUrl } from "../../content/seo";
import { slugify } from "../blog/content";
import { markdownToPost, MarkdownError, type ImageResolver, type ImportReport } from "../blog/markdown";
import { findAuthorsByName } from "../blog/authors";
import { createPost, savePost, uniqueSlug } from "../blog/posts";
import { getDb } from "../db";
import { media } from "../db/schema";
import { logAudit } from "./audit";
import { getMedia, maxUploadBytes, mediaUrl, saveUpload, updateAlt } from "./media";
import type { StudioUser } from "./session";

export class ImportError extends Error {}
/** The zip holds several Markdown files: the person picks one. */
export class ChooseEntry extends Error {
  constructor(readonly entries: string[]) {
    super("Choose which file to import.");
  }
}

export const importLimits = { markdownBytes: 2 * 1024 * 1024, zipBytes: 50 * 1024 * 1024, zipEntries: 300, zipUnpacked: 200 * 1024 * 1024, downloads: 30 };

const markdownFile = /\.(md|markdown|mdown|txt)$/i;
const imageFile = /\.(jpe?g|png|webp|avif|gif|tiff?|svg)$/i;

type Upload = { name: string; bytes: Uint8Array; entry?: string | null };
type Source = { markdown: string; fileName: string; baseDir: string; assets: Map<string, Uint8Array> };

/** Reads a .md file, or the chosen .md (plus its images) from a .zip. The zip is read in memory with size limits. */
export function readUpload({ name, bytes, entry }: Upload): Source {
  if (/\.zip$/i.test(name)) {
    if (bytes.length > importLimits.zipBytes) throw new ImportError("Zip files can be up to 50 MB.");
    const files = new Map<string, Uint8Array>();
    let entries = 0;
    let unpacked = 0;
    let problem = "";
    const unzip = new Unzip((file) => {
      entries += 1;
      if (entries > importLimits.zipEntries) problem = `The zip has more than ${importLimits.zipEntries} files.`;
      const clean = file.name.replace(/\\/g, "/");
      if (problem || clean.endsWith("/") || clean.split("/").some((part) => part === "__MACOSX" || part.startsWith("._"))) return;
      if (!markdownFile.test(clean) && !imageFile.test(clean)) return;
      const chunks: Uint8Array[] = [];
      let size = 0;
      file.ondata = (error, chunk, final) => {
        if (error || problem) {
          problem ||= "The zip file is damaged.";
          return;
        }
        size += chunk.length;
        unpacked += chunk.length;
        if (unpacked > importLimits.zipUnpacked || size > (markdownFile.test(clean) ? importLimits.markdownBytes : maxUploadBytes * 2)) {
          problem = unpacked > importLimits.zipUnpacked ? "The zip unpacks to more than 200 MB." : `“${path.posix.basename(clean)}” is too large.`;
          file.terminate();
          return;
        }
        chunks.push(chunk);
        if (final) {
          const all = new Uint8Array(size);
          let offset = 0;
          for (const part of chunks) {
            all.set(part, offset);
            offset += part.length;
          }
          files.set(clean, all);
        }
      };
      file.start();
    });
    unzip.register(UnzipInflate);
    try {
      unzip.push(bytes, true);
    } catch {
      throw new ImportError("That zip file couldn’t be opened.");
    }
    if (problem) throw new ImportError(problem);
    const markdowns = [...files.keys()].filter((file) => markdownFile.test(file)).sort();
    if (!markdowns.length) throw new ImportError("The zip has no Markdown (.md) file.");
    const chosen = entry && markdowns.includes(entry) ? entry : markdowns.length === 1 ? markdowns[0] : null;
    if (!chosen) throw new ChooseEntry(markdowns);
    const assets = new Map<string, Uint8Array>();
    for (const [file, data] of files) if (imageFile.test(file)) assets.set(file.toLowerCase(), data);
    return { markdown: new TextDecoder().decode(files.get(chosen)), fileName: chosen, baseDir: path.posix.dirname(chosen), assets };
  }
  if (!markdownFile.test(name)) throw new ImportError("Choose a .md, .markdown, .txt or .zip file.");
  if (bytes.length > importLimits.markdownBytes) throw new ImportError("Markdown files can be up to 2 MB.");
  return { markdown: new TextDecoder().decode(bytes), fileName: name, baseDir: ".", assets: new Map() };
}

/* Safe downloads: https only, never to addresses inside the server's own network. */

function privateAddress(address: string) {
  if (isIP(address) === 6) {
    const lower = address.toLowerCase();
    const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)?.[1];
    if (mapped) return privateAddress(mapped);
    return lower === "::" || lower === "::1" || /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(lower) || lower.startsWith("64:ff9b") || lower.startsWith("2001:db8");
  }
  const [a, b] = address.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT, which Tailscale uses
    (a === 169 && b === 254) || // link-local, including the cloud metadata service
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19));
}

async function safeLookup(hostname: string) {
  if (isIP(hostname)) {
    if (privateAddress(hostname)) throw new ImportError("blocked address");
    return { address: hostname, family: isIP(hostname) };
  }
  const results = await lookup(hostname, { all: true });
  if (!results.length || results.some((result) => privateAddress(result.address))) throw new ImportError("blocked address");
  return results[0];
}

/** Downloads one image, checking every redirect, with size and time limits. */
async function download(url: string, redirects = 0): Promise<{ bytes: Buffer; name: string }> {
  const target = new URL(url);
  if (target.protocol !== "https:") throw new ImportError("only https images can be downloaded");
  if (target.username || target.password) throw new ImportError("addresses with passwords aren’t allowed");
  const resolved = await safeLookup(target.hostname.replace(/^\[|\]$/g, ""));
  return new Promise((resolve, reject) => {
    const req = request(target, {
      method: "GET",
      timeout: 10_000,
      headers: { "User-Agent": "AwaisArifStudio/1.0 (+https://awaisarif.tech)", Accept: "image/*" },
      // Connect to the address that was checked, so DNS can't change between the check and the request.
      lookup: (_host, options, callback) => {
        if ((options as { all?: boolean }).all) (callback as unknown as (error: null, addresses: { address: string; family: number }[]) => void)(null, [resolved]);
        else callback(null, resolved.address, resolved.family);
      },
    }, (res) => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        if (redirects >= 3) return reject(new ImportError("too many redirects"));
        return resolve(download(new URL(res.headers.location, target).toString(), redirects + 1));
      }
      if (status !== 200) {
        res.resume();
        return reject(new ImportError(`the server answered ${status}`));
      }
      if (!/^image\//i.test(String(res.headers["content-type"] ?? ""))) {
        res.resume();
        return reject(new ImportError("not an image"));
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > maxUploadBytes) {
          req.destroy();
          reject(new ImportError("larger than 10 MB"));
          return;
        }
        chunks.push(chunk);
      });
      res.on("end", () => resolve({ bytes: Buffer.concat(chunks), name: decodeURIComponent(path.posix.basename(target.pathname)) || "image" }));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new ImportError("took longer than 10 seconds")));
    req.on("error", (error) => reject(error instanceof ImportError ? error : new ImportError("couldn’t be downloaded")));
    req.end();
  });
}

const ownMedia = new RegExp(`^(?:${siteUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})?/media/(\\d{4}/\\d{2}/[a-z0-9][a-z0-9-]{0,90}\\.webp)$`, "i");

/**
 * Finds each image a Markdown file refers to and puts it in the library:
 * files in the zip, downloads, embedded data, or images already on this site.
 */
export function imageResolver(options: { source: Pick<Source, "assets" | "baseDir">; userId: string; folderId: string | null; report: ImportReport }): ImageResolver {
  let downloads = 0;
  const store = async (bytes: Buffer, name: string) => {
    if (bytes.length > maxUploadBytes) throw new ImportError("larger than 10 MB");
    const { item, duplicate } = await saveUpload(bytes, { userId: options.userId, originalName: name, folderId: options.folderId });
    if (duplicate) options.report.imagesReused += 1;
    else {
      options.report.imagesAdded += 1;
      logAudit(options.userId, "media.upload", item.id, `${name.slice(0, 100)} (import)`);
    }
    return { src: mediaUrl(item), width: item.width, height: item.height, alt: item.alt };
  };

  return async (raw) => {
    const src = raw.replace(/^<|>$/g, "").trim();
    const own = src.match(ownMedia);
    if (own) {
      const item = getDb().select().from(media).where(eq(media.fileName, own[1])).get();
      if (item) {
        options.report.imagesReused += 1;
        return { src: mediaUrl(item), width: item.width, height: item.height, alt: item.alt };
      }
    }
    const data = src.match(/^data:image\/[a-z0-9.+-]+;base64,([a-z0-9+/=\s]+)$/i);
    if (data) return store(Buffer.from(data[1], "base64"), "embedded image");
    if (/^https?:\/\//i.test(src)) {
      if (downloads >= importLimits.downloads) {
        options.report.warnings.push(`Only the first ${importLimits.downloads} web images were downloaded.`);
        return null;
      }
      downloads += 1;
      try {
        const file = await download(src);
        return await store(file.bytes, file.name);
      } catch (error) {
        options.report.warnings.push(`${src.slice(0, 120)}: ${error instanceof ImportError ? error.message : "couldn’t be downloaded"}`);
        return null;
      }
    }
    // A path inside the zip, relative to the Markdown file.
    let relative = src.split(/[?#]/)[0];
    try {
      relative = decodeURIComponent(relative);
    } catch {
      // Keep it as written.
    }
    const joined = path.posix.normalize(path.posix.join(options.source.baseDir, relative.replace(/\\/g, "/"))).replace(/^(\.\/)+/, "");
    const bytes = options.source.assets.get(joined.toLowerCase()) ?? options.source.assets.get(path.posix.normalize(relative).replace(/^(\.\/)+/, "").toLowerCase());
    return bytes ? store(Buffer.from(bytes), path.posix.basename(joined)) : null;
  };
}

/** Creates a draft from an uploaded Markdown file or zip. Never publishes or submits it. */
export async function importMarkdown(user: StudioUser, upload: Upload & { folderId: string | null }) {
  const source = readUpload(upload);
  const report: ImportReport = { words: 0, imagesAdded: 0, imagesReused: 0, missingImages: [], htmlRemoved: 0, warnings: [] };
  const resolveImage = imageResolver({ source, userId: user.id, folderId: upload.folderId, report });
  let converted;
  try {
    converted = await markdownToPost(source.markdown, { resolveImage });
  } catch (error) {
    if (error instanceof MarkdownError) throw new ImportError(error.message);
    throw error;
  }
  const { fields, doc } = converted;
  const merged = { ...converted.report, imagesAdded: report.imagesAdded, imagesReused: report.imagesReused, warnings: [...report.warnings, ...converted.report.warnings] };

  let coverMediaId: string | null = null;
  if (fields.cover) {
    const cover = await resolveImage(fields.cover).catch(() => null);
    const item = cover ? getDb().select().from(media).where(eq(media.fileName, cover.src.replace(/^\/media\//, ""))).get() : null;
    if (item) {
      coverMediaId = item.id;
      if (fields.coverAlt && !getMedia(item.id)?.alt) updateAlt(item.id, fields.coverAlt);
    } else merged.missingImages.push(`${fields.cover} (cover)`);
  }

  // "authors:" in the front matter credits existing authors; unknown names are listed in the report.
  let authorIds: string[] | undefined;
  if (fields.authors.length) {
    const { found, unknown } = findAuthorsByName(fields.authors);
    if (found.length) authorIds = found.map((author) => author.id);
    if (unknown.length) merged.warnings.push(`Not credited (no author with that name yet): ${unknown.join(", ")}. Add them under Authors, then credit them in the Post tab.`);
  }

  const fileTitle = path.posix.basename(source.fileName).replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  const title = fields.title || fileTitle || "Imported post";
  const id = createPost(user, { title, source: "import", sourceRef: source.fileName.slice(0, 200), contentJson: doc });
  const slugBase = slugify(fields.slug || title) || `imported-${id.slice(0, 6)}`;
  savePost(user, id, 1, {
    title,
    slug: uniqueSlug(slugBase, id),
    excerpt: fields.excerpt,
    contentJson: doc,
    seoTitle: fields.seoTitle,
    seoDescription: fields.seoDescription,
    focusKeyword: fields.focusKeyword,
    canonicalUrl: fields.canonicalUrl,
    noindex: false,
    coverMediaId,
    tags: fields.tags,
    authorIds,
    nextPostId: null,
  });
  logAudit(user.id, "post.import", id, `${source.fileName.slice(0, 120)} · ${merged.imagesAdded} new images · ${merged.missingImages.length} missing`);
  return { id, report: { ...merged, fileName: source.fileName } };
}

/** Paste Markdown: converted content to insert at the cursor. Front matter and the first # are kept as content. */
export async function convertPastedMarkdown(user: StudioUser, text: string, folderId: string | null) {
  if (text.length > importLimits.markdownBytes) throw new ImportError("That’s too much text to paste at once.");
  const report: ImportReport = { words: 0, imagesAdded: 0, imagesReused: 0, missingImages: [], htmlRemoved: 0, warnings: [] };
  const resolveImage = imageResolver({ source: { assets: new Map(), baseDir: "." }, userId: user.id, folderId, report });
  try {
    const { doc, report: converted } = await markdownToPost(text, { resolveImage, takeTitle: false, readFrontMatter: false });
    return { content: doc.content ?? [], report: { ...converted, imagesAdded: report.imagesAdded, imagesReused: report.imagesReused, warnings: [...report.warnings, ...converted.warnings] } };
  } catch (error) {
    if (error instanceof MarkdownError) throw new ImportError(error.message);
    throw error;
  }
}
