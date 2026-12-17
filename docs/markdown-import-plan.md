# Markdown import: plan

Upload a `.md` file (or a `.zip` with its images) and it becomes a new draft in the studio editor, ready to edit, check and publish like any other post. You can also paste Markdown into a post you're already writing.

## What people would import

- Notes from Obsidian, Notion (Export → Markdown & CSV gives a `.zip` with images), Bear or VS Code.
- Google Docs (File → Download → Markdown).
- Drafts written in ChatGPT or Claude, or by the phase 3 YouTube automation.
- GitHub README files.

## How it works for the writer

1. **Posts page → Import Markdown.** A window asks for:
   - the file: `.md`, `.markdown`, `.txt` or `.zip`
   - the media folder for its images, defaulting to the last one used
2. **Import.** The server converts it and creates a **draft**: it is never published or sent for review automatically.
3. The editor opens with a report at the top, for example:
   > Imported "how-i-test-rag.md": 1,240 words, 6 images added to *Web adventures*, 1 image missing, 2 HTML blocks removed.

   Each missing image appears in the post as a box saying "Missing image: ./photos/k2.jpg" with a **Choose from library** button. You can't publish until each one is replaced or deleted.
4. From there it's a normal draft: autosave, SEO checks, review, history.

**Inside an existing post:** a **Paste Markdown** button in the toolbar opens a box to paste into. The converted content goes in at the cursor. The post's title and fields stay as they are, and images from web addresses are downloaded the same way.

## What converts into what

| Markdown | In the editor |
|---|---|
| `# Title` (the first H1) | The post title, if the file has no `title:` at the top |
| `##`, `###`, `####` | H2, H3, H4. Other H1s become H2, and H5/H6 become H4. |
| Paragraphs, **bold**, *italic*, ~~strike~~, `code`, links | The same |
| Lists (including nested), numbered lists, task lists | Lists. Task lists become plain lists, because the blog has no checkboxes. |
| `> quote` | Quote |
| `> [!NOTE]`, `> [!TIP]`, `> [!WARNING]` (GitHub and Obsidian style) | Callout: note, tip or warning |
| Code blocks with a language | Code block |
| Tables | Table |
| `---` | Divider |
| `![alt](image)` | Image with that alt text, uploaded to the library (see below) |
| A YouTube link on its own line | YouTube embed, keeping a `?t=` start time |
| A `## FAQ` or `## Frequently asked questions` section with `###` questions | FAQ block |
| Raw HTML, scripts, iframes | Removed, but any text inside is kept. A YouTube iframe becomes a YouTube embed. |
| Footnotes | Turned into a "Notes" list at the end |

Buttons (CTAs) have no Markdown form, so you add them in the editor.

### Post fields from the top of the file

A Markdown file can start with a block of settings between `---` lines (called front matter):

```markdown
---
title: How I Test a RAG Chatbot
description: The test set I build from real questions before anyone relies on a chatbot.
slug: test-rag-chatbot
tags: [RAG, Testing]
excerpt: A practical checklist.
focus_keyword: test rag chatbot
cover: ./images/cover.jpg
cover_alt: Chart of retrieval scores
---
```

- **Fields it fills:** title, description (the meta description), seo_title, slug, excerpt, tags, focus_keyword, canonical, cover and cover_alt. Anything else is ignored.
- **Fields it never sets:** status, date and author. Those stay human decisions in the studio. The byline still defaults to you.
- **Safety:** front matter is read with a YAML-only parser that never runs code (unlike some popular libraries).

## Images

Every image ends up as a normal media-library image, with its name taken from the file name, so the post never depends on anyone else's server.

1. **Inside the `.zip`:** matched by path (`./images/k2.jpg`, `images/k2.jpg`, spaces written as `%20`), then uploaded. Uploading the same image twice reuses the existing one.
2. **Web addresses (`https://…`):** downloaded by the server, with these guards:
   - https only, with no addresses inside the server's own network (stops a file being used to probe the VM)
   - at most 3 redirects, each one checked again
   - 10 MB per image and 10 seconds per download
   - at most 30 downloads per import
3. **Embedded images (`data:image/...`):** decoded, then the same 10 MB limit applies.
4. **Anything else** (a bare `.md` that points to local files, or a failed download) becomes the "Missing image" box described above.

Images are converted to WebP and resized exactly like normal uploads.

## Limits and safety

- **Sizes:** a `.md` file up to 2 MB, a `.zip` up to 50 MB.
- **Zip contents:** 300 files at most and 200 MB once unpacked, which stops "zip bombs". Only one `.md` file is imported; if the zip has several, the window asks which one.
- **Nothing written to disk:** the zip is read in memory, and nothing in it is written anywhere except images going through the normal image pipeline.
- **Content check:** the result goes through the same validator as every save, so only content the editor supports gets stored.
- **Records:** every import is written to the activity log (who, which file, how many images). The post is marked "created by import" with the file name.

## Decisions for you (my recommendation first)

1. **Can writers import?**
   - **Recommended: yes.** It only creates a draft they own, which still goes through review.
   - Or: editors and admins only.
2. **Images from web addresses.**
   - **Recommended: download them into the library.** Linking to other people's servers breaks when they move the file, and it's slower.
   - Or: refuse them and mark them missing.
3. **Pasting Markdown.**
   - **Recommended: an explicit "Paste Markdown" button.**
   - Or: also detect Markdown automatically when someone pastes plain text into the editor. That's faster, but it can surprise people who paste text that only looks like Markdown.
4. **Export too?** The same converter can work in reverse: **Download as Markdown** from any post, for backups or reuse elsewhere.
   - **Recommended: add it.** It's a small extra.
   - Or: leave it out.

## How it's built

- **Converter (`app/lib/blog/markdown.ts`):** uses `@tiptap/markdown`, the official Tiptap package, at the same version as the rest of the editor (3.35.2). It turns Markdown into the editor's own content format on the server, using the blog's existing list of content types. A small step before and after handles our extras: callouts, YouTube lines, the FAQ section, HTML clean-up, and the missing-image boxes.
  - Step 1 below first confirms the package runs on the server without a browser. If it doesn't, the converter reads Markdown with `marked`, which the Tiptap package uses inside, and builds the content itself. Either way the rest of the plan is the same.
- **Shared with phase 3:** one function, `markdownToPost(text, { resolveImage })`, returns the post fields, the content and a report. The upload, the paste box, and later the phase 3 draft API and YouTube worker all call it.
- **New packages:** `@tiptap/markdown` (plus `marked`, which it uses), `fflate` for reading zips (small, no native code) and `yaml` for front matter.
- **Server routes:**
  - `POST /api/studio/import`: signed-in users only. It takes the file and folder, and returns the new post's id and the report.
  - A server action for **Paste Markdown**, returning content to insert at the cursor.
- **Editor:**
  - the image type gets a "missing" state, which the editor shows as the box with **Choose from library**
  - a new blocking SEO check: "N images still missing"
  - the public page never shows an image that has no file
- **Data:** no database change. Posts gain a new origin label, `import`, alongside `manual`, `api` and `youtube`.

## Steps

1. Converter plus a set of sample files that cover every row of the table, including a real Notion export, an Obsidian note, a Google Docs download and a ChatGPT answer.
2. Front matter, zip reading, image upload, and safe downloading from web addresses.
3. The import route, the Import window on the Posts page, and the report banner in the editor.
4. Missing-image boxes, the blocking SEO check, and Paste Markdown.
5. Download as Markdown, if you want it (decision 4).
6. Lint, types, build and CI checks, then a manual backup and deploy, like before.

## Verification

1. Each sample file converts as the table says, and the result passes the content validator.
2. Front matter fills the fields, and status, date and author are ignored. A bare `.md` takes its title from the first `#`.
3. **Zips:** a Notion export imports with all its images, landing in the chosen folder with names from their files. The same zip imported twice reuses the images.
4. **Web images:**
   - a working `https` image downloads
   - `http://127.0.0.1/...`, `http://169.254.169.254/...` and a redirect to a private address are all refused
   - an 11 MB image and a non-image are refused
   - all of these become "missing" boxes
5. **Limits:** a zip bomb and oversized files are refused with a clear message. A file with a `<script>` imports with the script removed.
6. **Missing images:** they block publishing until replaced from the library, then the post publishes normally.
7. **Paste Markdown:** content lands at the cursor and the title is untouched.
8. **Writer:** can import, gets a draft they own, and can submit it for review.
9. No sideways scroll at 375px, and the console is clean. Then a live test with one of your own notes.

## As built (17 Dec 2026)

Built with the recommended answers to all four decisions. Tested with these sample files:

- **Full feature file:** every row of the conversion table.
- **Notion-style zip:** spaces and `%20` in paths, a `__MACOSX` folder, and a web image.
- **Zip with two Markdown files:** the importer asks which one.
- **Zip bomb:** refused with "unpacks to more than 200 MB".
- **Google Docs file:** reference-style and inline `data:` images.
- **Blocked web images:** plain http, 127.0.0.1, 169.254.169.254, localhost, the Tailscale address and a non-image were all refused.

Differences from the plan above:

- **Footnotes:** `[^1]` marks become `[1]`, and the definitions become a "Notes" list at the end.
- **Images already on this site** (`/media/...` or `https://awaisarif.tech/media/...`) are reused, not downloaded again. So an exported post imports back without copies.
- **The import report** is kept in the browser tab until it's dismissed. It isn't stored with the post.
- **The settings block's title wins.** If it differs from the first `#` heading, that heading stays in the post as an H2.
