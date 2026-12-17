import { ChooseEntry, ImportError, importLimits, importMarkdown } from "../../../lib/studio/import";
import { assertStudioUser, StudioAccessError } from "../../../lib/studio/session";

/** Creates a draft from a .md file or a .zip with its images. */
export async function POST(request: Request) {
  let user;
  try {
    user = await assertStudioUser();
  } catch (error) {
    if (error instanceof StudioAccessError) return Response.json({ error: "Sign in again." }, { status: 401 });
    throw error;
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > importLimits.zipBytes + 64 * 1024) return Response.json({ error: "Files can be up to 50 MB." }, { status: 413 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Choose a file to import." }, { status: 400 });

  try {
    const result = await importMarkdown(user, {
      name: file.name,
      bytes: new Uint8Array(await file.arrayBuffer()),
      entry: String(form?.get("entry") ?? "") || null,
      folderId: String(form?.get("folderId") ?? "") || null,
    });
    return Response.json(result);
  } catch (error) {
    if (error instanceof ChooseEntry) return Response.json({ choose: error.entries }, { status: 409 });
    if (error instanceof ImportError) return Response.json({ error: error.message }, { status: 400 });
    console.error("Markdown import failed", error);
    return Response.json({ error: "Something went wrong on the server while importing." }, { status: 500 });
  }
}
