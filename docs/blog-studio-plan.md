# Blog studio plan

A custom blog with its own editor and logins, built into awaisarif.tech and running on the Oracle VM.

## Goals

- Write, format and publish posts with images, YouTube embeds and custom blocks.
- Every post gets full SEO without manual work: metadata, schema, sitemap, RSS, `llms.txt`, social images and indexing pings.
- Writers get their own logins with limited rights. Only admins and editors publish.
- Later, an automation turns YouTube videos into drafts through an API. A person always approves before anything goes live.

## What I found on the VM (read-only check, 17 Dec 2026)

| Item | Finding | What it means |
|---|---|---|
| Machine | Ubuntu 24.04 ARM64, **1 OCPU**, 7.7 GB RAM, no swap, 32 GB disk free | Plenty for SQLite and a small blog. Image processing must run one job at a time. |
| Site service | `awais-tech.service`, Node 24.22.3, runs as `awais-web`, `MemoryMax=768M`, `ProtectSystem=strict` | The app can only write to its cache folder today. It needs a permanent data folder. |
| Next.js memory | About 400 MB in use | Fine. The editor runs in the browser, not on the server. |
| Deploys | Signed releases unpacked into `/srv/awais-tech/releases/<sha>`, with `current` switched by symlink | Anything written inside a release is lost on the next deploy, so posts and images must live outside it. |
| Shared VM | Also runs the OpenCode bots, the invoice reviewer, Tailscale and the preview proxy | Keep the blog light, and don't touch the other services. |
| Caddy | 2.6.2, site config in `/etc/caddy/awais-tech.caddy` | No change needed for phase 1. |
| Email | No mail server or provider | Invites will be copy-and-send links at first. An email provider can come later. |
| Backups | No `oci`, `rclone` or `litestream` installed | A backup job has to be set up before real posts go in. |
| Logs | Bots already send fake Server Action requests (`Received "x"`) | Expected internet noise, but a reminder that every action must check auth. |

## Architecture

```
Browser ──HTTPS──> Caddy ──> Next.js (awais-web)
                                ├─ /blog, /blog/[slug], /blog/rss.xml   public pages
                                ├─ /studio/...                          editor (login required)
                                ├─ /media/...                           uploaded images, streamed from disk
                                └─ /api/v1/drafts                       automation API (phase 3)
                                        │
                     /var/lib/awais-tech/  (permanent, survives deploys)
                        ├─ blog.db (+ -wal, -shm)                       SQLite
                        └─ media/2026/12/<id>.webp                      images
                                        │
                     nightly backup ──> Oracle Object Storage bucket
```

### Choices and why

| Area | Choice | Why |
|---|---|---|
| Database | **SQLite** with `better-sqlite3` 13 in WAL mode | One file, no extra server, microsecond reads. Prebuilt ARM64 binary ships inside the package. |
| Data access | **Drizzle ORM** 0.45 + `drizzle-kit` | Typed queries, SQL migration files, migrations applied when the app starts. |
| Auth | **Better Auth** 1.7 (MIT) with its Drizzle adapter | Supports Next 16. Roles, 2FA and API keys are plugins. Sessions live in our own database. |
| Editor | **Tiptap v3** (MIT) | Rich text with the extensions we need, including YouTube with the no-cookie domain. Custom blocks are straightforward. |
| Public rendering | **`@tiptap/static-renderer`** | Turns the saved JSON into React on the server, with no browser DOM. Only node types we map are rendered, so stray HTML can't get in. |
| Images | **sharp** (already installed) | Re-encodes every upload to WebP, fixes rotation, strips metadata and caps the size. |
| Caching | **No cache layer.** Pages read SQLite on each request. | A local SQLite read takes well under a millisecond, so publishing shows instantly with nothing to invalidate. It also avoids two problems the Next 16 docs raised: ISR files can't be written inside the read-only release folder, and tag invalidation is kept only in memory and lost on restart. Caching can be added later if traffic needs it. |

### Next.js 16 points the build must follow

- **Middleware is now `proxy.ts`** and runs on Node. It only checks that a session cookie exists and redirects to login. The real permission check happens in a server-only data access layer that every page, action and route calls.
- **Server Actions** are open endpoints. Each one checks the session and role itself, because bots already probe them.
- **Dynamic APIs are async:** `params`, `searchParams`, `cookies()` and `headers()` must all be awaited.
- **Image uploads** go through a route handler, not a Server Action, to avoid the 1 MB action body limit.
- **`next/image`** gets `localPatterns` for `/media/**` plus the existing `/images/**` paths. Without them, every local image would return 400.
- **Cache Components stays off.** It would break the build without a database, and the site doesn't need it.

## Data model

| Table | Key columns |
|---|---|
| `user`, `session`, `account`, `verification`, `twoFactor` | Created by Better Auth. Adds `role` (admin, editor, writer) and author profile fields: `authorSlug`, `bio`, `avatarMediaId`, `links`. |
| `posts` | `id`, `slug` (unique), `status` (draft, review, published, archived), `title`, `excerpt`, `contentJson`, `contentText` (plain text for word count and checks), `seoTitle`, `seoDescription`, `focusKeyword`, `canonicalUrl`, `noindex`, `coverMediaId`, `ogMediaId`, `authorId`, `publishedAt`, `updatedAt`, `version` (for edit conflicts), `source` (manual, api, youtube), `sourceRef` |
| `post_revisions` | `postId`, `version`, `contentJson`, `title`, `editorId`, `createdAt`, `note` |
| `media` | `id`, `path`, `width`, `height`, `bytes`, `alt`, `uploadedBy`, `createdAt` |
| `tags`, `post_tags` | Tag name and slug, many-to-many |
| `redirects` | `fromSlug` → `postId`. A changed slug gets a 308 redirect so old links and rankings carry over. |
| `audit_log` | Who did what and when: publish, unpublish, role change, login, API use |

A scheduled post is a published post with a future `publishedAt`. Public queries filter on `publishedAt <= now`, so it appears on time with no background job.

## The editor (`/studio`)

**Screens**
- Login with 2FA.
- Posts list with filters by status and author, and search.
- The post editor.
- Media library.
- Users (admin only, from phase 2).
- Settings: IndexNow key and default social image.

**Editor features**
- Headings (H2 to H4; the title is the only H1), bold, italic, underline, strike, inline code, links (internal link picker plus external links), bullet and numbered lists, quotes, code blocks, tables and horizontal rules.
- Images by upload, paste or drag-and-drop, with a caption and required alt text.
- YouTube: paste a link and it becomes a `youtube-nocookie.com` embed with an optional start time.
- Custom blocks: **Callout** (note or warning), **CTA button** (book a call, live demo, service page) and **FAQ** (question-and-answer pairs).
- Autosave every few seconds. A version number prevents two people overwriting each other.
- Preview at the real public layout before publishing.

**SEO panel**, shown beside the editor:
- SEO title (counter, aim for 60 or fewer) and meta description (counter, 155 or fewer), with a Google results preview.
- Slug, editable with a warning once published. Changing it creates a redirect.
- Focus keyword checks: whether it appears in the title, slug, description, first paragraph and at least one H2.
- Structure checks: no skipped heading levels, more than 300 words, at least one internal link to a service or case study.
- Image checks: alt text on every image (blocks publishing) and a cover image set.
- Canonical URL override, noindex switch, social image (auto-generated if empty), tags, excerpt, reading time and word count.
- Publishing is blocked until the required checks pass. The rest are warnings.

## Public blog

- **`/blog`:** a list of posts with cover, title, excerpt, date and reading time, filterable by tag. The FDE article stays at `/forward-deployed-engineer` and appears in the list too.
- **`/blog/[slug]`:** uses the same type and layout as the case studies (Barlow + Atkinson). It includes a table of contents from the H2s, an author box and a booking CTA at the end.
- **`/blog/author/[slug]`:** author pages (phase 2).
- **SEO output:**
  - `generateMetadata` sets the title, description, canonical, Open Graph and Twitter card.
  - `BlogPosting` JSON-LD with author `Person`, `datePublished`, `dateModified` and image, plus `BreadcrumbList`.
  - A social image is generated with `ImageResponse` in the site's style.
- **Discovery:**
  - The sitemap adds posts with `lastModified`. Existing pages get `lastModified` too, which covers the earlier offer.
  - `/blog/rss.xml`.
  - `llms.txt` gets a Blog section.
  - On publish, an **IndexNow** ping goes to Bing, Yandex and others.
  - Google has no instant API for blog posts, so it relies on the sitemap and Search Console.
- **Nav:** "Blog" goes between Services and FAQ.

## Security

- No public sign-up. Accounts are created by an admin. The first admin is created once with a command over SSH.
- **2FA is required for admins and editors.** Better Auth doesn't enforce it by role, so the studio checks it and blocks access until 2FA is set up.
- **Login limits:** 3 attempts per 10 seconds per IP, using the real client IP from Caddy's `X-Forwarded-For`, with counters stored in the database.
- **Cookies:** sessions are `Secure`, `HttpOnly` and `SameSite=Lax`. Server Actions keep Next's origin check.
- **Uploads:**
  - Limits are 10 MB and image types only.
  - The type is detected by decoding the file with sharp, not from its name.
  - Every upload is re-encoded to WebP with a new random filename.
- **Content:** stored as JSON and rendered only through an allowlist of node types. YouTube embeds accept only YouTube IDs. External links get `rel="noopener"`.
- **Secrets:** kept in `/etc/awais-tech/env` (owned by root, readable by `awais-web`) and loaded with `EnvironmentFile`. They never go into the repo.
- **Search engines:** `/studio` sends `noindex` headers and is disallowed in `robots.txt`.

## Changes to CI and deploy

- **Build:** no database at build time. Blog pages call `connection()` so they render on request.
- **Package:** copy the `drizzle/` migrations folder into the standalone release, and confirm the `better-sqlite3` `.node` binary is traced into it.
- **Smoke test:** start the server with `BLOG_DB_PATH` set to a temporary file. Check that `/blog`, `/blog/rss.xml` and `/studio/login` return 200, and that migrations run on startup.
- **Production check:** add `/blog` to the HTTPS checks.

## VM changes (I run these over SSH, with your OK at the time)

1. Add a **systemd drop-in** for `awais-tech.service`:
   ```ini
   [Service]
   StateDirectory=awais-tech
   StateDirectoryMode=0750
   EnvironmentFile=/etc/awais-tech/env
   Environment=BLOG_DB_PATH=/var/lib/awais-tech/blog.db BLOG_MEDIA_DIR=/var/lib/awais-tech/media
   ```
   `StateDirectory` creates `/var/lib/awais-tech`, owned by `awais-web`, and makes it writable despite `ProtectSystem=strict`. Memory stays at 768 MB unless measurements say otherwise.
2. **Secrets file:** `/etc/awais-tech/env` holds `BETTER_AUTH_SECRET` (random, 32 bytes) and `BETTER_AUTH_URL=https://awaisarif.tech`.
3. **First admin:** after the first blog release, run a one-off command that creates your admin account. You set the password and 2FA in the browser.
4. **Backups:** install `sqlite3` and `rclone`. A nightly systemd timer then:
   - runs `sqlite3 blog.db ".backup"` into a snapshot,
   - archives the media folder,
   - uploads both to an Oracle Object Storage bucket,
   - keeps 14 daily and 8 weekly copies.

   **You** create the bucket and a Customer Secret Key in the OCI console. I can't do that over SSH. The Always Free limit is 20 GB and 50,000 requests a month, and this job stays far under both.
5. **Restore drill:** restore the latest backup to a scratch path and open it, so we know the backups actually work.

Nothing on the VM changes until you approve phase 1, and I'll show each command before running it.

## Phases

### Phase 1: editor and public blog (largest)
1. Split the layouts into route groups: `(site)` keeps the nav and background, and `(studio)` gets a plain app layout. No URL changes.
2. Database: schema, migrations and the startup migrator, with the database at `BLOG_DB_PATH` (`./.data/blog.db` locally).
3. Better Auth: email and password with sign-up off, the admin role, enforced 2FA, rate limits, `proxy.ts` and the data access layer.
4. Media: the upload route, sharp pipeline, `/media` route and media library.
5. Editor: Tiptap with the features above, autosave, preview and the SEO panel.
6. Publishing: status changes, validation, redirects on slug change, audit log and the IndexNow ping.
7. Public pages: `/blog`, `/blog/[slug]`, RSS, social images, sitemap, `llms.txt` and the nav link.
8. CI: migrations packaging, smoke tests and the production check.
9. VM: drop-in, secrets, first admin and backups, each step run with your OK.
10. Verification: lint, types, build, a local end-to-end run (write, upload, embed, publish, view, edit, unpublish) and a check at 375px. Then deploy, publish a test post on the live site, check its SEO output and run the restore drill.

**Done when:** you can log in with 2FA at `awaisarif.tech/studio`, write a post with images and a YouTube video, see the SEO checks pass, publish it, and find it on `/blog`, in the sitemap and in RSS with correct schema. A backup of it must also exist in Object Storage.

### Phase 2: team

The detailed plan is in [blog-phase-2-plan.md](blog-phase-2-plan.md).
- Invite links (admin creates the user and copies a one-time link), plus editor and writer roles with permissions enforced server-side.
- A review flow: writers submit, editors and admins publish. The posts list shows what's waiting.
- Version history with compare and restore.
- Author pages and author boxes.
- Optionally, an email provider for invites and review notifications.

### Phase 3: automation
- API keys (`@better-auth/api-key`), created by an admin and limited to creating drafts. Each key is rate-limited and logged.
- `POST /api/v1/drafts` accepts Markdown or Tiptap JSON and always creates a draft marked "AI draft, needs review".
- A YouTube-to-draft worker, run as a separate small service or a GitHub Action, not inside the website process:
  - gets captions through the YouTube Data API with your OAuth consent (about 250 quota units per video out of 10,000 a day),
  - has an AI model write the draft with the video embedded,
  - posts it to the API.
- Nothing gets published automatically.

## Risks and how they're handled

| Risk | Mitigation |
|---|---|
| Losing posts if the VM disk fails | Nightly off-site backups, a restore drill, and Oracle boot volume backups as a second layer |
| An account takeover publishes spam | No public sign-up, enforced 2FA, rate limits, an audit log and revision history for rollback |
| Memory pressure on the shared VM | The editor runs in the browser, sharp processes one image at a time, and memory is measured after launch |
| Open studio tabs break after a deploy | Autosave plus a "new version available, reload" notice when an action fails after a deploy |
| Thin or AI-written content hurting SEO | The SEO checks, human review before publishing, and the automation only ever creating drafts |
| Native module missing from the standalone build | The CI smoke test opens the database, so a missing binary fails the build, not production |

## Decisions I need from you

1. **Studio address:** `awaisarif.tech/studio` (recommended), or a subdomain such as `studio.awaisarif.tech`.
2. **Backups:** please create an OCI Object Storage bucket and a Customer Secret Key when we reach that step. I'll give exact clicks.
3. **Invites by email** in phase 2: copy-link invites to start, or set up an email provider (for example Resend) then.

## Phase 1 as built (17 Dec 2026)

Differences from the plan above, found while building and testing:

- **Layouts:** instead of moving every page into route groups, a small `SiteChrome` client component hides the site nav and background under `/studio`. URLs and files stay where they were.
- **Edits to published posts wait.** Autosave on a live post stores the change in `posts.pending_json`. The public page doesn't change until someone clicks **Update live post**. Unpublishing applies pending edits to the draft.
- **Cover images need alt text** before publishing, like images in the body. The alt is edited under the cover in the Post tab.
- **First admin:** `/studio/setup` works once, only while no user exists and `STUDIO_SETUP_TOKEN` is set on the server. After that it returns 404.
- **Build safety:** opening the database during `next build` throws an error, so a page that forgets to read the request first fails CI, not production.
- **Native binary:** `next.config.ts` always traces `better-sqlite3`'s Linux binaries, because the library chooses its binary at runtime and tracing only picked the build machine's one.
- **Studio dates** are formatted in the browser, so each writer sees their own time zone.
