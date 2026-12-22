# Blog and studio roadmap

Every improvement agreed on 18 Dec 2026, in the order it gets built. Effort: **S** is under half a day, **M** a day or two, **L** several days. Each phase is built and deployed on its own, with a go-ahead before it starts.

## Phase 1: authors, newsletter signup, quick reader wins (live)

| # | What | Effort |
|---|---|---|
| A | **Multiple authors:** writers can credit themselves; guest authors who have no login; bylines read "By A, with B". Guests are managed at `/studio/authors`. | L |
| N1 | **Newsletter signup:** your own subscriber list with double opt-in and one-click unsubscribe. The form is at the end of every post, emails go through Resend, and `/studio/newsletter` shows the list with CSV export. | M |
| P | **`/privacy` page** covering analytics consent and the newsletter, linked from the footer. | S |
| 2 | **Mini toolbar on selected text:** bold, italic, strike, code, link, H2/H3. | S |
| 9 | **Social card preview** next to the Google preview in the SEO tab. | S |
| 16 | **Table of contents:** collapsed "On this page" on phones; on desktop it stays beside the text and highlights the current section. | S |
| 17 | **Code blocks** with colour highlighting and a Copy button. | M |
| 18 | **Heading links:** a "#" on hover copies a link to that section. | S |
| 19 | **Reading progress bar.** | S |
| 20 | **Share links:** LinkedIn, X, WhatsApp, Copy link (no tracking scripts). | S |
| 22 | **Related posts:** up to 3 posts sharing tags. | S |
| 30 | **Better posts list:** search, sort, author filter, SEO status, word count, missing-alt flag. | S–M |

## Phase 1 status
Phase 1 is live (commits 5179f4d and bc7d559). Email is set up: verified domain, sending key, newsletters from `Awais Arif <newsletter@awaisarif.tech>`, and replies to `m.awaisarif17@gmail.com`.

## Phase 2: editor power and discovery
Build order, updated 22 Dec 2026:
1. ~~**LK** (links to blog posts) and **V** (leftover phase 1 checks)~~: done 22 Dec 2026.
2. **N2** (newsletter sending), **AR** (archive posts) and **E** (studio emails, including the backup alert).
3. The editor and blog upgrades in the rest of the table.
4. **RK** (ranking work on the service pages), once Search Console shows which searches matter.

| # | What | Effort |
|---|---|---|
| LK ✓ | **Links to blog posts** from the homepage, matching case studies and service pages, plus a noindex header on the RSS feed (details below). | S |
| V ✓ | **Leftover phase 1 checks:** run Lighthouse on a post page and fix what it finds; confirm the Copy buttons for code, share link and headings really copy. | S |
| RK | **Ranking work:** a `/services` page, more links between service pages, and deeper service pages (details below). | M |
| N2 | **Newsletter sending:** "Email subscribers" on a published post, sent through Resend Broadcasts (details below). | M |
| AR | **Archive posts:** take a post off the blog without deleting it, and bring it back later (details below). | S |
| E | **Studio emails:** invite links by email, "ready for review" alerts, and a backup-failure alert. Uses the same Resend setup. | S–M |
| 1 | **Slash menu:** type `/` to insert any block. | M |
| 4 | **Image block:** width (normal, wide, full), a visible caption, Replace, and making the image a link. | M |
| 6 | **Link search** of your pages and posts when adding a link, plus a broken-link check in the SEO tab. | M |
| 8 | **Readability checks:** long paragraphs and very long sentences, highlighted in place. | S–M |
| 10 | **Compare with live** before "Update live post". | S |
| 11 | **Offline safety net:** a browser copy kept when a save fails. | S |
| 12 | **Focus mode** with live word count and reading time. | S |
| 13 | **Templates and Duplicate post.** | S–M |
| 15 | **Keyboard shortcut list** (press `?`). | S |
| 21 | **Click images to view them full-size.** | S–M |
| 26 | **Blog list:** a featured post on top and pages of 12. | S–M |
| 27 | **Tag pages** at `/blog/tag/<tag>`, included in the sitemap. | M |
| 29 | **Cover focus point:** choose which part of the cover stays visible when it's cropped. | S–M |
| 33 | **Speed check** before publishing (large images, too many videos). | S |

### N2: newsletter sending through Resend Broadcasts (decided 18 Dec 2026)

**Why Broadcasts:** they're free for up to 1,000 subscribers and don't use the 100-a-day / 3,000-a-month allowance that confirmation and studio emails need.

**Sender:** `Awais Arif <newsletter@awaisarif.tech>`, replies to your Gmail (the existing `NEWSLETTER_FROM` and `NEWSLETTER_REPLY_TO`).

**Keeping both lists in step**

The list in our database stays the source of truth.
- **Contacts:**
  - When someone confirms, they're added as a contact in a Resend segment called "Blog subscribers".
  - When they unsubscribe on our site, the contact is marked unsubscribed in Resend.
- **Unsubscribes made in Resend** (the link in a broadcast email): a Resend webhook posts to a new route, `/api/newsletter/webhook`, which marks them unsubscribed in our list too. The route checks Resend's signature, using a webhook secret stored on the VM.
- **One-time sync:** a "Sync with Resend" button on `/studio/newsletter` copies the current active subscribers across and reports differences. It's used once at launch and whenever the counts don't match.
- **Schema:** each subscriber gets a `resend_contact_id`.

**Email subscribers panel**

On a published post, for editors and admins:
1. Subject, defaulting to the post title.
2. Optional short note shown above the post.
3. A preview of the email: note, cover, title, excerpt, a **Read the post** button, and Resend's unsubscribe link (`{{{RESEND_UNSUBSCRIBE_URL}}}`).
4. **Send a test to me** (to the signed-in person's email).
5. **Send to N subscribers.** It asks for confirmation, then creates and sends the broadcast through the Resend API.

**Sends:**
- **Tracking:** a new `newsletter_sends` table records post id, subject, broadcast id, recipient count, sender, sent_at and status.
- **No accidental resends:** a post that was already sent shows "Sent on … to N subscribers". Sending again needs an explicit "Send again" choice.
- **Activity log:** each send, its test email and the sync are recorded.

**Setup for you**
1. In Resend, create the segment, and the webhook pointing at `https://awaisarif.tech/api/newsletter/webhook` (events: contact updated and deleted).
2. Create a new API key with **Full access**. The current key has Sending access, which can't manage contacts or broadcasts. Delete the old key once the new one works.
3. Store the new key and the webhook secret with the email credentials script, which will gain a hidden prompt for the secret.

**Checks**
- A local fake Resend server records the API calls: contact create and update, broadcast create and send, a test send, and webhook signatures (valid and forged).
- On live: send a test to yourself, then a first real broadcast.

### AR: archive posts

**What it does:** takes a post off the blog without deleting it, and brings it back later.

**The "archived" status:**
- The status already exists, and the posts list filters by it, but no button sets it.
- An archived post disappears from the blog, sitemap, RSS, author pages, related posts and Continue reading. Its address returns "not found", like a draft.

**Buttons in the publish panel:**
- **Archive** on a published or draft post, for editors and admins. It asks for confirmation and applies any unpublished edits first, as Unpublish does.
- **Restore to draft** on an archived post. It goes back to draft, ready to edit and republish.
- Writers can archive their own drafts. They can't archive published posts.

**Server and records:** a new `archive` / `restore` change in `changeStatus` (`app/lib/blog/posts.ts`). It's stored as a review-history milestone and written to the activity log.

**Optional: redirect on archive.** When archiving a live post, choose a live post it should send visitors to. That keeps any search traffic it had instead of a dead link. It reuses the existing redirects table, which already maps an old address to a post. Sending visitors to a non-blog page, such as a service page, would need a small addition to that table.

### Indexing status (22 Dec 2026): solved

Search Console shows **16 pages indexed, 2 not**. The 6 pages listed as "Crawled – currently not indexed" on 18 Dec were all indexed within days, before any of the planned changes were made. They only needed time, so the indexing fix (IX) is closed.

The 2 that aren't indexed:
- **`/blog/rss.xml`** is a feed for apps, not a page for people. Google leaving it out is correct, and it has no effect on whether posts are indexed. The "Validation failed" message only means the feed still isn't indexed.
- **One more under a second reason**, not identified yet. It's probably the `http://` or `www.` address, which redirects to the main one on purpose.

**First blog post** (`/blog/knowledge-base-rag-chatbot-that-says-i-dont-know`, published 18 Dec): indexed, confirmed on 22 Dec.

### LK and V as built (22 Dec 2026)

**Links to blog posts**
- **Homepage:** "Latest From the Blog" shows the 3 newest articles, including the forward deployed engineer page. Posts hidden from search are left out.
- **Service pages and case studies:** a "From the blog" section shows up to 3 posts. Choose the pages under **Show on pages** in the editor's Post tab. The first post is set to `/rag-chatbots` and `/projects/pakistan-north-travel-ai`.
- **How it stays fast:** these pages are still prebuilt. The server refreshes them when it starts, when a post is published, updated or unpublished, and on visits at most every 5 minutes. So a scheduled post can take about 5 minutes to appear on them.
- **RSS feed:** now sends `X-Robots-Tag: noindex`.

**Leftover checks**
- **Lighthouse on the live site, before this change (mobile):** first post 100 performance, 97 accessibility, 100 best practices, 100 SEO; homepage 100 for all four.
- **Fixed:** buttons inside posts had cream text on orange, and lost their text on hover.
- **Copy buttons:** confirmed in Chrome. They now fall back to an older copy method where the clipboard is blocked, and say so if copying fails.

### RK: ranking work

**Where things stand (Search Console, 3 months to 20 Dec):** 141 impressions, 1 click, average position 32. Impressions rose clearly from 13 Dec. Position 32 is around page 4 of the results, where almost nobody clicks, so the next goal is ranking higher.

**Before building:** export the **Queries** and **Pages** tables from Search Console's Performance report, in mid-January or later. Work first on pages already showing at positions 8–30 for searches that match a service.

**Then:**
1. **A `/services` page** listing all 5 services, linked from the nav and footer.
2. **More internal links:** each service page links to its case study, 2 related services, the FDE article and related posts. Today each has 1–2 links pointing to it.
3. **Deeper service pages** (now about 450–700 words): who it's for, what's delivered, process and timeline, how pricing works, results, limits and their own FAQs. Don't repeat the case study.
4. **`/projects`:** an intro, plus an outcome and a lesson for each project, so it isn't a copy of the homepage section.
5. **Bing:** ping IndexNow for changed static pages on deploy, not only posts.
6. **Links from outside** (Awais): LinkedIn Featured, GitHub project READMEs, the Streamlit app's footer. Any time.

## Phase 3: bigger features

| # | What | Effort |
|---|---|---|
| 3 | **A "+" and a drag grip on every paragraph** (Notion-style). | M–L |
| 5 | **Image gallery block** (2–3 images side by side). | M |
| 7 | **Related-link hints** based on the focus keyword. | M |
| 14 | **Inline review comments** that editors leave and writers resolve. | L |
| 23 | **Series:** "Part 2 of 4" navigation. | M |
| 25 | **Light reading mode** toggle. | M |
| 28 | **Blog search.** | M |
| 31 | **Calendar** of scheduled posts. | M |
| 32 | **Views per post** in the studio (consented analytics only). | M–L |

## After phase 3: automation
API keys, the draft API (it reuses the Markdown converter) and the YouTube-to-draft worker, as planned in `blog-studio-plan.md`.

## Newsletter setup (done once)
These steps are done in Resend, at your DNS provider, and on the VM:
1. Create a free account at resend.com: 1,000 subscribers for newsletters, plus 3,000 other emails a month.
2. Add the domain `awaisarif.tech` and put its DNS records in the DNS panel of your domain registrar (name servers `ns1`–`ns4.dns.host`). Then verify the domain in Resend.
3. Create an API key with **Sending access** for `awaisarif.tech`.
4. Store the key on the VM: `ssh -t oracle-devbox "sudo /usr/local/sbin/awais-tech-email-credentials"`. The signup form appears once the key is set.

The list lives in your own database. **Export CSV** at `/studio/newsletter` moves it to any other service later.
