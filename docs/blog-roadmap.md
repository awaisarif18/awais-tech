# Blog and studio roadmap

Every improvement agreed on 18 Dec 2026, in the order it gets built. Effort: **S** is under half a day, **M** a day or two, **L** several days. Each phase is built and deployed on its own, with a go-ahead before it starts.

## Phase 1: authors, newsletter signup, quick reader wins (building now)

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

## Phase 2: editor power and discovery

| # | What | Effort |
|---|---|---|
| N2 | **Newsletter sending:** "Email this post to subscribers" from the publish panel, sent through Resend Broadcasts. | M |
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
