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
2. ~~**N2** (newsletter sending), **AR** (archive posts) and **E** (studio emails, including the backup alert)~~: built 22 Dec 2026.
3. The editor and blog upgrades in the rest of the table. ~~#6, #10 and #11~~, then ~~#4, #21, #29 and #33~~, then ~~#1, #8, #12, #13 and #15~~, then ~~#26 and #27~~: done 23 Dec 2026.
4. **RK** (ranking work on the service pages), once Search Console shows which searches matter.

| # | What | Effort |
|---|---|---|
| LK ✓ | **Links to blog posts** from the homepage, matching case studies and service pages, plus a noindex header on the RSS feed (details below). | S |
| V ✓ | **Leftover phase 1 checks:** run Lighthouse on a post page and fix what it finds; confirm the Copy buttons for code, share link and headings really copy. | S |
| RK | **Ranking work:** a `/services` page, more links between service pages, and deeper service pages (details below). | M |
| N2 ✓ | **Newsletter sending:** "Email subscribers" on a live post, sent through Resend Broadcasts (details below). | M |
| AR ✓ | **Archive posts:** take a post off the blog without deleting it, and bring it back later (details below). | S |
| E ✓ | **Studio emails:** invite links by email, "ready for review" alerts, and a backup-failure alert. Uses the same Resend setup. | S–M |
| 1 ✓ | **Slash menu:** type `/` to insert any block. | M |
| 4 ✓ | **Image block:** width (normal, wide, full), a visible caption, Replace, and making the image a link. | M |
| 6 ✓ | **Link search** of your pages and posts when adding a link, plus a broken-link check in the SEO tab. | M |
| 8 ✓ | **Readability checks:** long paragraphs and very long sentences, highlighted in place. | S–M |
| 10 ✓ | **Compare with live** before "Update live post". | S |
| 11 ✓ | **Offline safety net:** a browser copy kept when a save fails. | S |
| 12 ✓ | **Focus mode** with live word count and reading time. | S |
| 13 ✓ | **Templates and Duplicate post.** | S–M |
| 15 ✓ | **Keyboard shortcut list** (press `?`). | S |
| 21 ✓ | **Click images to view them full-size.** | S–M |
| 26 ✓ | **Blog list:** a featured post on top and pages of 12. | S–M |
| 27 ✓ | **Tag pages** at `/blog/tag/<tag>`, included in the sitemap once a tag has 2 posts. | M |
| 29 ✓ | **Cover focus point:** choose which part of the cover stays visible when it's cropped. | S–M |
| 33 ✓ | **Speed check** before publishing (large images, too many videos). | S |

### #26 and #27 as built (23 Dec 2026)

- **Featured post:** editors and admins tick **Feature at the top of the blog** on a published post (Post tab). It applies straight away and replaces the previous one. With none chosen, or if the chosen post isn't live, the newest post goes on top with the label "Latest".
- **Pages:** 12 posts each under the top post, at `/blog?page=2` and so on. Pages that don't exist return "not found".
- **Tag pages:** `/blog/tag/<tag>`, also 12 to a page. They exist while a live post uses the tag. The old `/blog?tag=` addresses redirect to them for good.
- **Search engines:** a tag with fewer than 2 indexable posts has a noindex tag and stays out of the sitemap, because its page would only repeat one post. It joins on its own at 2 posts (`minPostsForIndexedTag` in `app/lib/blog/list-pages.ts`). Reusing the same tags across posts is what makes these pages useful.
- **Tag row:** the 12 tags with the most posts.

### #1, #8, #12, #13 and #15 as built (23 Dec 2026)

- **Slash menu:** type `/` on a new line or after a space, then part of a name ("table", "tip", "photo"). Arrow keys and Enter pick a block, and Escape closes the menu. It opens in ordinary paragraphs, not inside lists, tables or callouts.
- **Templates:** How-to guide, Build write-up, Comparison and Test results, from **Templates** on the posts list. Notes to the writer are in `[[double brackets]]`, and a post can't be published or sent for review while any are left. This applies to every post, not only ones made from a template. The outlines are in `app/content/post-templates.ts`.
- **Duplicate:** in the posts list and the Post tab. The copy is a new draft with the same text, cover, tags, authors and search settings, including edits still waiting on a live post. It gets its own address. The canonical link, "Continue reading" and "Show on pages" aren't copied.
- **Focus mode:** the **Focus** button or `Ctrl+Shift+F` hides everything but the title, the text and a faint toolbar. Word count, reading time and save status stay in the corner.
- **Readability:** the SEO tab lists sentences over 30 words and paragraphs over 120, with **Show in post** and an option to highlight them all in the text. It never blocks publishing.
- **Shortcut list:** press `?` outside the text, `Ctrl+/` anywhere, or the keyboard button. `Ctrl+K` for links is new.

### #4, #21, #29 and #33 as built (23 Dec 2026)

- **Image block:** Normal (the text column, as before), Wide (the whole article) or Full (edge to edge). The caption is written right under the image. **Replace** swaps the file and keeps the width, caption and link. An image can link to a page, using the same link search as everywhere else. The SEO tab warns when a file is too small for the chosen width.
- **Full-size images:** clicking an image in a post opens the original file over the page, with **Actual size** when it's larger than the screen. Images with a link follow the link instead. The cover doesn't open.
- **Cover focus point:** click or drag on the cover in the Post tab. It's saved with the post, so on a live post it waits for "Update live post". It's used on the blog list, author pages and "Continue reading". LinkedIn and other sites crop shared covers themselves, from the centre.
- **Speed check:** the SEO tab downloads each image as a reader's browser would and lists the real sizes. It flags a cover over 200 KB, any image over 300 KB, more than 1.5 MB together, or more than 3 videos. It never blocks publishing, but the Post tab mentions it above the publish button.
- **Fixed on the way:** a Markdown file with a linked image, `[![alt](image)](link)`, used to fail to import. It now becomes an image with that link, and exports the same way. Image width isn't kept in Markdown.

### #6, #10 and #11 as built (23 Dec 2026)

- **Link search:** every link field (toolbar, selected text, buttons) searches your pages, case studies and live posts as you type. With nothing typed, pages that share words with the selected text come first.
- **Link check:** **Check links** in the SEO tab opens every link and button address from the server. It reports pages that are missing, moved or hidden from readers, `#section` links with no matching section, and websites that don't exist or have a bad certificate. Sites that block automatic checks, such as LinkedIn, show as "not sure". It never blocks publishing.
- **Compare with live:** **See what will change** appears under "Update live post" when there are waiting edits. Comparisons, including the ones in History, now show changed links, formatting and image files too.
- **Browser copy:** when a save fails, the text is kept in the browser and saving is retried every 15 seconds and as soon as the connection is back. If the tab is closed first, the post offers to restore, compare or discard the copy the next time it's opened in that browser. Copies are deleted after 30 days. Restoring puts the version it replaces in History first.
- **Fixed on the way:** a lost connection used to leave the editor stuck on "Saving…", and leaving for another studio page within 1.5 seconds of typing dropped the last edit.

### N2, AR and E as built (22 Dec 2026)

**Newsletter sending**
- **Where:** on a live post, **Email subscribers** in the editor's Post tab (editors and admins). It has a subject, an optional note, a preview, a test to yourself and a second confirmation before sending. The email always uses the live version of the post.
- **How it goes out:** one Resend broadcast to the "Blog subscribers" segment. Broadcasts are free for up to 1,000 contacts and don't use the 100-a-day allowance. Test emails do.
- **Before every send** the site compares its list with the segment and fixes differences. If it can't, nothing is sent. Contacts in the segment that never confirmed on the site are taken out of it.
- **Unsubscribing in either place counts in both.** The webhook at `/api/newsletter/webhook` also takes people off the list after a permanent bounce or a spam complaint. If Resend repeats an old event after someone confirmed again, it's ignored.
- **No accidental repeats:** a double click, a second tab or another editor can't send the same post twice. If Resend doesn't clearly confirm a send, it shows as "not confirmed" with a **Check now** button, and the post can't be sent again until that's settled.
- **Results** (delivered, unsubscribed, bounced, spam) load on request at `/studio/newsletter`. Opens and clicks need tracking turned on in Resend, which is off by default. The privacy page says there are no tracking pixels, so change that page first.
- **Removing a subscriber** deletes the contact in Resend first. If that fails, they stay listed so it can be tried again.

**Archive posts**
- **Archive** is for editors and admins, on drafts and live or scheduled posts. Writers can archive and restore their own drafts that were never live.
- An archived post is read-only until **Restore to draft**. If it was live, its visitors can be sent to another live post. That redirect is temporary (307), because browsers remember permanent ones. Older addresses of the post follow it too.
- A post that was ever live can only be deleted by an editor or admin.

**Studio emails**, from `studio@awaisarif.tech`
- Invite and password reset links (both can still be copied), "ready for review" to editors and admins, and "changes requested", "published" or "scheduled" to the writer. A failed email never blocks the action.
- Server alerts to the reply address: a failed nightly backup, no successful backup for 36 hours, and a failed monthly test restore. They run on the VM, so they work when the website is down, but not when the whole VM is.

**Setup:** a **Full access** Resend key, entered with `awais-tech-email-credentials`. The script creates the segment and the webhook. The free plan allows one webhook, and this uses it.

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
| 3 ✓ | **A "+" and a drag grip on every paragraph** (Notion-style). | M–L |
| 5 ✓ | **Image gallery block** (2–3 images side by side). | M |
| 7 ✓ | **Related-link hints** based on the focus keyword. | M |
| 14 ✓ | **Inline review comments** that editors leave and writers resolve. | L |
| 23 ✓ | **Series:** "Part 2 of 4" navigation. | M |
| 25 ✓ | **Light reading mode** toggle. | M |
| 28 ✓ | **Blog search.** | M |
| 31 ✓ | **Calendar** of scheduled posts. | M |
| 32 ✓ | **Views per post** in the studio (consented analytics only). | M–L |

### #14, #25, #28, #31 and #32 as built (23 Dec 2026)

- **Review comments:** select text in the editor and choose **Comment** (or `Ctrl+Alt+M`), or comment on the whole post in the **Comments** tab. Editors and admins can comment on any post, writers on their own. Comments can be answered, resolved and opened again. An open comment is enough to **Request changes** without a note, and the email to the writer says how many there are. There's no email for each comment. Open comments never block publishing, and readers never see them. They're stored outside the post: the mark follows the text while it's edited, and if that text is deleted the comment stays with its quote.
- **Light mode:** a button at the top of every blog page. The choice is kept in the reader's browser. Dark stays the default, and the rest of the site is always dark.
- **Search:** a search box on the blog, with results at `/blog/search?q=…`. It looks in titles, tags, excerpts and text, finds the start of words ("automat" finds "automation"), and shows the closest posts when none has every word. Result pages have a noindex tag. No post can use the address `/blog/search`.
- **Calendar:** `/studio/calendar` shows a month of published and scheduled posts in your own time zone. Editors and admins can drag a scheduled post to another day; it keeps its time. Writers see their own posts.
- **Views per post:** in the posts list (30 days and total, with a "Most views" order) and in the Post tab. A view counts after 5 seconds on screen, once per browser tab, and **only for visitors who allowed analytics**, so the real number is higher. Robots and signed-in team members aren't counted. Only a number per post and day is stored. The privacy page says so.
- **Fixed on the way:** opening a live post in the editor could save a "change that isn't live yet" without anyone typing. That happened with posts saved before the image upgrade, or ending in something other than a paragraph.

### #3 and #5 as built (23 Dec 2026)

- **"+" and grip:** on a computer, moving the mouse over a block shows both in the left margin. "+" starts a new paragraph below and opens the block menu. Drag the grip to move the block, or click it for Move up, Move down, Duplicate and Delete. `Alt+Shift+↑` and `Alt+Shift+↓` move the block with the cursor. Phones and narrow windows don't show them.
- **Image gallery:** 2 or 3 images side by side at the same height, uncropped, in normal or wide width. On phones they stack. Each image keeps its own caption, alt text, link and full-size view. **Separate** turns a gallery back into single images, and a gallery with one image left becomes an ordinary image.
- **Markdown:** 2 or 3 images on the same line import as a gallery, and galleries export that way. The width isn't kept, as with single images.

### #7 and #23 as built (23 Dec 2026)

- **Series:** in the Post tab, pick a series or type a new name, and set the part number (the next free one is filled in). The other parts are listed there. Changes on a live post wait for "Update live post".
- **For readers:** once two parts are live, each part shows "Part 2 of 4" with a list of all parts above the text, and "Next in this series" at the end. A post chosen by hand under Continue reading still comes first. Only live parts are counted, so numbers never point to a missing post.
- **Markdown:** `series:` and `part:` work in import and export. Duplicating a post doesn't copy its series.
- **Pages to link to:** the SEO tab suggests up to 5 of your pages and posts that the post doesn't link to yet. **Add link** links the phrase it found in the text. Pages that only fit the focus keyword are listed without that button. The phrases for service pages and case studies are in `app/content/link-terms.ts`; posts use their focus keyword and title.

## After phase 3: automation
API keys, the draft API (it reuses the Markdown converter) and the YouTube-to-draft worker, as planned in `blog-studio-plan.md`.

## Newsletter setup (done once)
These steps are done in Resend, at your DNS provider, and on the VM:
1. Create a free account at resend.com: 1,000 subscribers for newsletters, plus 3,000 other emails a month.
2. Add the domain `awaisarif.tech` and put its DNS records in the DNS panel of your domain registrar (name servers `ns1`–`ns4.dns.host`). Then verify the domain in Resend.
3. Create an API key with **Full access**. (Sending access is enough for signups, but not for newsletters.)
4. Store the key on the VM: `ssh -t oracle-devbox "sudo /usr/local/sbin/awais-tech-email-credentials"`. The signup form appears once the key is set.

The list lives in your own database. **Export CSV** at `/studio/newsletter` moves it to any other service later.
