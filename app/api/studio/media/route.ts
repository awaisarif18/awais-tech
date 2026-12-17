import { logAudit } from "../../../lib/studio/audit";
import { maxUploadBytes, mediaUrl, saveUpload } from "../../../lib/studio/media";
import { assertStudioUser, StudioAccessError } from "../../../lib/studio/session";

/** Uploads one image. The library uploads batches one file at a time through here. */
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
  if (/\.(heic|heif)$/i.test(file.name) || /image\/hei[cf]/i.test(file.type)) {
    return Response.json({ error: "iPhone HEIC photos can’t be read. Export it as JPG and upload that." }, { status: 415 });
  }

  try {
    const { item, duplicate } = await saveUpload(Buffer.from(await file.arrayBuffer()), {
      alt: String(form?.get("alt") ?? ""),
      userId: user.id,
      originalName: file.name,
      folderId: String(form?.get("folderId") ?? "") || null,
    });
    if (!duplicate) logAudit(user.id, "media.upload", item.id, file.name.slice(0, 120));
    return Response.json({
      id: item.id, url: mediaUrl(item), width: item.width, height: item.height, alt: item.alt, name: item.name, folderId: item.folderId, duplicate,
    });
  } catch {
    return Response.json({ error: "That file isn’t an image we can read. Try a JPG, PNG, WebP, AVIF or GIF." }, { status: 415 });
  }
}
