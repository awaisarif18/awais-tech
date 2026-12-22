import type { Metadata } from "next";
import { listCalendar, wasLive } from "../../lib/blog/posts";
import { can, requireStudioUser } from "../../lib/studio/session";
import { StudioShell } from "../studio-shell";
import { Calendar } from "./calendar";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const user = await requireStudioUser();
  const posts = listCalendar(user).map((post) => ({ id: post.id, title: post.title || "Untitled", at: post.publishedAt.toISOString(), scheduled: !wasLive(post) }));
  const canMove = can.publish(user);
  return (
    <StudioShell user={user} section="calendar">
      <main className="studio-main" id="main">
        <div className="studio-head">
          <div>
            <h1>Calendar</h1>
            <p>
              {canMove ? "When posts go live. " : "When your posts go live. "}
              {canMove && posts.some((post) => post.scheduled) && <span className="cal-hint">Drag a scheduled post to another day to move it. It keeps its time. </span>}
              To schedule a draft, open it and use “Or schedule”.
            </p>
          </div>
        </div>
        <Calendar posts={posts} canMove={canMove} />
      </main>
    </StudioShell>
  );
}
