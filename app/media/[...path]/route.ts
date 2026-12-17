import { readFile } from "node:fs/promises";
import { resolveMediaPath } from "../../lib/studio/media";

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const file = resolveMediaPath((await params).path);
  if (!file) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(file);
    return new Response(body, {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(body.byteLength),
        // Every upload gets a new name with a random part, so files never change.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
