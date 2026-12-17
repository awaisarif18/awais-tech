# Blog studio, phase 2: team

Phase 1 is live. This plan covers working with hired writers. Testing the full flow on the live site (writing and publishing a real post) happens after the deploy, together with you.

## Short answer: how writers get in

- **No public sign-up page.** If `/studio` had one, anyone on the internet could create an account. Sign-up stays off (`disableSignUp: true`).
- **An invite link is their sign-up.** You open **Team**, enter the writer's name, email and role, and the studio shows a link once, for example `awaisarif.tech/studio/invite/k3J9...`. You send it to them however you like (WhatsApp, email, Slack). They open it and choose their own password, so you never see it. The link works once and expires after 7 days.
- **Sign-in is the same page you use**, `/studio/login`, with their own email, password and 2FA code. Each person has a separate account, separate sessions and their own entry in the audit log.
- **Forgotten passwords:** there's no email service yet, so you make a reset link on the Team page and send it to them. It works once and expires after 24 hours.

## What already exists (from phase 1)

The server already enforces most of the rules. What's missing is the screens and flows around them.

| Already works | File |
|---|---|
| Roles admin, editor and writer; new users default to writer | `app/lib/auth.ts` |
| Only editors and admins can publish | `app/lib/blog/posts.ts` `publishPost` |
| Writers see and edit only their own posts, and can't edit published posts | `posts.ts` `assertCanEdit`, `listStudioPosts` |
| Writers can submit for review and withdraw | `post-editor.tsx`, `setStatus` |
| Writers can only edit or delete their own uploads | `app/studio/media/actions.ts` |
| Suspended (banned) users can't sign in and count as signed out | Better Auth admin plugin, `session.ts` |
| A revision is saved on each publish (title and body only) | `posts.ts` `snapshot` |

Gaps found while reading the code:

1. There's no way to add a user except `/studio/setup`, which only works for the first admin.
2. Submitting for review doesn't run the SEO checks, so an editor can get a post that can't be published.
3. A writer can keep editing while the post is in review, so the editor may approve one version and publish another.
4. Revisions only store title and body, not slug, SEO fields, excerpt, cover or tags. There's no way to view or restore them.
5. The public byline guesses who you are from the name "Awais Arif" (`app/blog/[slug]/page.tsx`).
6. The editor's account has no profile (bio, photo), so there's nothing to show in an author box.

## Decisions for you (my recommendation first)

1. **Whose name goes on a writer's post?**
   - **Recommended: yours, by default.** You said they'll write on your behalf. The studio keeps who actually wrote it (for permissions and history), and the public byline shows you. On any post you can switch the byline to the writer if you want to credit them.
   - Or: the writer's own name, always.
2. **2FA for writers.**
   - **Recommended: required for everyone.** A writer's account can upload images, and every upload is a public URL on your domain, even before a post is published. 2FA stops a leaked password from being enough.
   - Or: optional for writers (today's behaviour), required for editors and admins.
3. **Editing while in review.**
   - **Recommended: locked.** Once a writer submits, the post is read-only for them until an editor sends it back or they withdraw it.
   - Or: writers keep editing, and the editor sees a "changed since submitted" warning.
4. **Email.**
   - **Recommended: copy-links now, email later.** Invites, resets and review requests show up in the studio, and you send the links yourself. Adding Resend later needs DNS records on awaisarif.tech and one secret on the VM.
   - Or: set up Resend in this phase (invite emails, "post ready for review" emails, and a backup-failure alert).

The plan below assumes the recommended answers. Changing any of them only changes the step it names.

## Roles after phase 2

| | Writer | Editor | Admin (you) |
|---|---|---|---|
| Write and autosave own drafts | yes | yes | yes |
| Upload images, edit own uploads | yes | yes, any | yes, any |
| Submit for review | yes | yes | yes |
| Open and edit other people's posts | no | yes | yes |
| Publish, schedule, update live, unpublish | no | yes | yes |
| Send back with a note ("request changes") | no | yes | yes |
| Change the byline | no | yes | yes |
| View and restore history | own posts | all posts | all posts |
| Invite, change roles, suspend, reset links | no | no | yes |
| Activity log | no | no | yes |

An admin can't demote or suspend themself, and the last admin can't be removed.

## Steps

### 1. Database (migration `0002_team`)

- `invites`: id, `token_hash` (SHA-256 of the link token, never the token itself), kind (`invite` or `reset`), email, name, role, `user_id` (for resets), `created_by`, `expires_at`, `used_at`, `revoked_at`, created_at.
- `author_profiles`: `user_id` (primary key), slug (unique), `display_name`, bio, `job_title`, `avatar_media_id`, links (JSON: website, LinkedIn, X, GitHub), `is_owner` (true for your account only). The migration creates your profile from your user row, with `is_owner` set.
- `posts`: add `byline_id` (who the public sees; defaults to the owner) and keep `author_id` (who wrote it in the studio).
- `post_reviews`: id, `post_id`, `user_id`, action (`submitted`, `withdrawn`, `changes_requested`, `published`), note, created_at. Shown as a short timeline in the publish panel.
- `post_revisions`: add a `data` JSON column holding the full post (title, slug, excerpt, body, SEO fields, cover, tags) and a `kind` column (`milestone` or `checkpoint`).

The migration runs on its own when the new version starts, like `0001`. Before deploying, I run the backup service by hand so the bucket has a copy taken right before it.

### 2. Invites, resets and the Team page (admin only)

- **`/studio/team`** lists everyone: name, email, role, 2FA on or off, last sign-in, and status (active, invited, suspended). Pending invites appear with their expiry.
- **Invite form:** name, email, role. It creates a 32-byte random token, stores only its hash and shows the full link once with a Copy button. Inviting an email that already has an account is refused.
- **Actions per user:**
  - change role
  - suspend or restore (suspending signs them out everywhere)
  - sign out all their sessions
  - make a password reset link
  - reset 2FA (for a lost phone; they set it up again at next sign-in)
  - revoke a pending invite
- **`/studio/invite/[token]`** (public): shows the email (fixed) and name (editable), plus password and confirm fields. On submit it checks the token is unused, unexpired and unrevoked. Then it creates the user with the invited role, marks the invite used, signs them in and sends them to 2FA setup. A bad or used link shows "This link has expired or was already used" with a 404 status.
- **`/studio/reset/[token]`** (public): new password twice. It updates the password, marks the link used and signs the user out of every other session.
- Both pages are added to the proxy's public paths and send `Referrer-Policy: no-referrer`, so the token never leaks to another site. Every step is written to the audit log.
- Creating users reuses the same Better Auth calls as `/studio/setup` (create user, link a credential account with a hashed password).

### 3. Review flow

- **Submit for review** runs the same blocking checks as publishing (titles, description, alt text, CTA and so on). If something fails, the writer sees the list and the post stays a draft. An optional note goes to the editor.
- **While in review** the editor is read-only for the writer, with a banner: "Waiting for review. Withdraw to keep editing."
- **Editors see** a "Needs review (3)" link in the studio nav and a filter on the posts list, oldest first.
- **An editor can:**
  - edit the post directly (the edits are saved as revisions, so the writer can see what changed)
  - **Publish** or **Schedule** it
  - **Request changes** with a required note, which sends it back to draft. The writer sees the note in a banner on the post until they submit again.
- The review timeline (submitted, changes requested, published, with names and notes) shows in the publish panel.
- A writer's published post stays read-only for them (unchanged). To change a live post they ask an editor, or an editor unpublishes it back to draft.

### 4. Version history

- **When a revision is saved:**
  - Milestones: submit, request changes, publish, update live post, unpublish and restore. These are kept forever.
  - Checkpoints while editing: on autosave, if the last revision of that post is more than 10 minutes old, or the last one was made by someone else. Checkpoints older than 30 days are deleted beyond the newest 50 per post.
- **History tab** in the editor sidebar: a list with time, person and label ("Published", "Checkpoint", "Restored from 14 Dec 10:02").
- **Compare:** pick a revision to see it next to the current post. Changed fields (title, slug, SEO title, description, excerpt, cover, tags) are listed with before and after. The body is compared block by block with word-level highlights (the small `diff` package).
- **Restore** loads the old version as a new save. On a live post it becomes a pending edit, so nothing changes on the public page until someone clicks **Update live post**. Restoring never deletes later revisions.

### 5. Profiles, bylines and author pages

- **`/studio/profile`** for every user: display name, job title, a short bio (up to 300 characters), photo (picked from the media library or uploaded), and links. Their own sessions are listed with a Sign out button for each.
- **Byline field** in the editor's Post tab (editors and admins only): it defaults to you, and lists everyone with a profile.
- **Public post page:**
  - Byline and an author box at the end (photo, name, job title, bio, link).
  - JSON-LD `author`: for you, the existing `personId` (the same Person as the homepage). For anyone else, a Person with name, URL and `sameAs` links.
  - This replaces the "Awais Arif" name guess.
- **`/blog/authors/[slug]`** for people credited on at least one live post: photo, bio, links and their posts, with ProfilePage JSON-LD. Pages with no live posts return 404 and stay out of the sitemap. Your author link goes to this page too, and its schema points at the same Person as the homepage.
- Author pages are added to the sitemap and `llms.txt`, and the blog list shows the byline on each card.

### 6. Security tightening

- 2FA required for all roles (decision 2): `needsTwoFactor` drops the writer exception.
- **Activity page** (`/studio/team/activity`, admin only): the audit log, newest first, filterable by person, with sign-ins, invites, role changes, publishes and deletes.
- **Sign-in history:** last sign-in time and IP per user on the Team page (Better Auth already stores these on sessions).
- **Lost admin access recovery:** there's no email, so `/usr/local/sbin/awais-tech-studio-recover` on the VM can reset your password or 2FA over SSH. It's root-only and logged. This covers losing both your phone and your backup codes.
- Image uploads stay limited to signed-in users. Writers keep their 10 MB per-file limit, and the media page shows who uploaded each image.

### 7. CI and deploy

- The CI smoke test also checks that `/studio/invite/not-a-token` and `/studio/reset/not-a-token` return 404 and `/studio/team` redirects to login.
- **Deploy order:**
  1. Run a manual backup on the VM.
  2. Push.
  3. Check the live release and the migration.
  4. Test with you.

No new secrets are needed with copy-links. Resend, if chosen, adds one secret to `/etc/awais-tech/blog.env`.

## Verification

1. Lint, types and build pass, and a CI-style build creates no database.
2. **Local, three accounts** (admin, editor, writer):
   - invite link → set password → 2FA → sign in; the used link fails a second time, and an expired link fails
   - the writer writes, uploads and submits; a failing SEO check blocks the submit; the editor is locked during review
   - the editor requests changes; the writer sees the note, fixes the post and resubmits; the editor publishes
   - the writer can't open other people's posts, publish, or reach `/studio/team`, either through the page or by calling the server action directly
   - byline: a post written by the writer shows you publicly, then the writer after switching; JSON-LD matches each time
   - history: compare two versions; restore on a live post creates a pending edit and leaves the public page unchanged
   - suspend the writer: their open tab gets "signed out" on the next save, and they can't sign in
   - reset link: the new password works, the old one fails, other sessions end
3. No sideways scroll at 375px on the Team, profile, invite and history screens. The console is clean.
4. **Live, with you:**
   - invite a test writer (a second email of yours) and go through the flow
   - write and publish the first real post
   - check its schema, sitemap, RSS and social preview
   - remove the test writer

## Phase 2 as built (17 Dec 2026)

Built with the recommended answers to all four decisions. Differences from the plan above:

- **Nobody changes their own access**, and the site owner's role, suspension and 2FA can't be changed from the Team page. The owner can still make a reset link for themself.
- **Resetting someone's 2FA also signs them out everywhere**, so they set it up again at their next sign-in.
- **Lost invite links** aren't shown again. Inviting the same email again replaces the old link.
- **Editors don't submit for review.** They publish directly. "Request changes" needs a note, and only writers see it as a banner.
- **The recovery script's reset link lasts 1 hour**, not 24, because it's for the owner over SSH.
- **The login page says when an account is suspended**, instead of "wrong password".
- **Revisions saved before phase 2** only have a title and body. Comparing against them shows the other fields as unchanged.
