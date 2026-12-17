import type { Metadata } from "next";
import { listMediaWithUploader, mediaUrl } from "../../lib/studio/media";
import { requireStudioUser } from "../../lib/studio/session";
import { StudioShell } from "../studio-shell";
import { MediaCard, MediaUploader } from "./media-client";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage() {
  const user = await requireStudioUser();
  const items = listMediaWithUploader();
  return (
    <StudioShell user={user} section="media">
      <main className="studio-main" id="main">
        <div className="studio-head">
          <div>
            <h1>Media</h1>
            <p>Images are converted to WebP and resized to at most 2400 px. Every image needs alt text before a post can be published.</p>
          </div>
          <MediaUploader />
        </div>
        {items.length === 0 ? (
          <p className="studio-card studio-empty">No images yet. Upload one here or straight from the editor.</p>
        ) : (
          <div className="media-grid">
            {items.map(({ item, uploader }) => <MediaCard key={item.id} id={item.id} url={mediaUrl(item)} alt={item.alt} width={item.width} height={item.height} bytes={item.bytes} uploader={uploader} />)}
          </div>
        )}
      </main>
    </StudioShell>
  );
}
