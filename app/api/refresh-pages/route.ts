import { revalidatePath } from "next/cache";
import { pagesWithPosts, refreshToken } from "../../lib/blog/refresh";

/** Called once by the server itself at startup (see lib/blog/refresh.ts). */
export async function POST(request: Request) {
  if (request.headers.get("x-refresh-token") !== refreshToken()) return new Response("Not found", { status: 404 });
  for (const path of pagesWithPosts) revalidatePath(path);
  return new Response(null, { status: 204 });
}
