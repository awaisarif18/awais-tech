import type { Metadata } from "next";
import { requireStudioUser } from "../../lib/studio/session";
import { StudioShell } from "../studio-shell";
import { MediaLibrary } from "./media-library";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage() {
  const user = await requireStudioUser();
  return (
    <StudioShell user={user} section="media">
      <main className="studio-main studio-main--wide" id="main">
        <div className="studio-head">
          <div>
            <h1>Media</h1>
            <p>Drop photos anywhere on this page to upload them. They’re converted to WebP and resized to at most 2400 px. Every image needs alt text before a post that uses it can go live.</p>
          </div>
        </div>
        <MediaLibrary />
      </main>
    </StudioShell>
  );
}
