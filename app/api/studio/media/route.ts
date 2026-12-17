import { logAudit } from "../../../lib/studio/audit";
import { maxUploadBytes, mediaUrl, saveUpload } from "../../../lib/studio/media";
import { assertStudioUser, StudioAccessError } from "../../../lib/studio/session";

export async function POST(request: Request) {
  let user;
  try {
    user = await assertStudioUser();
  } catch (error) {
    if (error instanceof StudioAccessError) return Response.json({ error: "Sign in again." }, { status: 401 });
    throw error;
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxUploadBytes + 64 * 1024) return Response.json({ error: "Images can be up to 10 MB." }, { status: 413 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Choose an image to upload." }, { status: 400 });
  if (file.size > maxUploadBytes) return Response.json({ error: "Images can be up to 10 MB." }, { status: 413 });

  try {
    const item = await saveUpload(Buffer.from(await file.arrayBuffer()), String(form?.get("alt") ?? ""), user.id);
    logAudit(user.id, "media.upload", item.id, file.name.slice(0, 120));
    return Response.json({ id: item.id, url: mediaUrl(item), width: item.width, height: item.height, alt: item.alt });
  } catch {
    return Response.json({ error: "That file isn’t an image we can read. Try a JPG, PNG, WebP, AVIF or GIF." }, { status: 415 });
  }
}
