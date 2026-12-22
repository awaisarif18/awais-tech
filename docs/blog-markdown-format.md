# Blog post Markdown format (for AI writers)

Paste everything below the line into any AI tool before asking it for a blog post. A file that follows it imports into the awaisarif.tech studio with nothing to fix.

---

Write the blog post as one Markdown file that follows these rules exactly.

**File**
- UTF-8, named `<slug>.md`.
- Start with a front matter block, then the article body. Nothing else: no publishing notes, SEO tables or comments to me inside the file. Put those in your chat reply.

**Front matter (between `---` lines at the very top)**
```
---
title: The H1 headline readers see
seo_title: Shorter title for Google, 47 characters or fewer
description: Meta description, 70 to 155 characters, says what the reader gets.
slug: lowercase-words-with-hyphens
excerpt: One or two sentences for the blog list.
focus_keyword: the main search phrase
tags: [Tag one, Tag two]
authors: [Lead Author Name, Co-author Name]
cover: https://full-address-of-the-cover-image.png
cover_alt: What the cover image shows
---
```
- `seo_title`: 47 characters or fewer. The site adds " | Awais Arif".
- `slug`: lowercase letters, numbers and single hyphens, 75 characters or fewer, and it includes the focus keyword.
- `tags`: up to 8, each 40 characters or fewer.
- `authors`: optional, up to 5 names, lead author first ("By A, with B"). Use names exactly as they appear in the studio. Leave it out to credit Awais Arif.
- `cover`: an `https://` image address, or a path inside the zip (see Images). Leave it out if there's no cover.
- `series` and `part`: only when I say the post belongs to a series. `series` is its exact name and `part` is a number, for example `series: RAG Basics` and `part: 2`.
- Never add `canonical`, `status`, `date`, `author` or `category`. Never mention any domain other than awaisarif.tech.

**Body**
- Don't repeat the title as a `#` heading, and don't add a byline or date line.
- Headings: `##` for sections, `###` and `####` below them. Never skip a level.
- Put the focus keyword in the first paragraph and in at least one `##` or `###` heading. It must also appear in `seo_title`, `description` and `slug`.
- Aim for 600 words or more.
- Allowed: paragraphs, **bold**, *italic*, ~~strike~~, `inline code`, links, bullet lists, numbered lists, simple pipe tables (no merged cells), fenced code blocks with a language, `>` quotes, and `---` dividers.
- Links: at least one link to another page on the site, written as a path: `/rag-chatbots`, `/zapier-automation`, `/projects`, `/projects/<slug>`, `/blog/<slug>`. Write other sites as full `https://` links.
- Callouts: a quote whose first line is `[!NOTE]`, `[!TIP]` or `[!WARNING]`, containing only paragraphs:
  ```
  > [!TIP]
  > The advice goes here.
  ```
- YouTube: put the video's address alone on its own line (`https://www.youtube.com/watch?v=ID`, plus `&t=90` to start at 90 seconds).
- Images: normally each one on its own line, with a blank line around it, as `![alt text](address)`.
  - Alt text is required and describes what the image shows.
  - The address is `https://…` or a path relative to the .md file. If you use local paths, deliver a .zip with the .md and its image folder.
  - To show 2 or 3 images side by side, put them on the same line with a space between: `![alt text](address) ![alt text](address)`. Only when comparing them helps the reader.
  - JPG, PNG, WebP, AVIF or GIF up to 10 MB. No HEIC.
  - To make an image a link, wrap it: `[![alt text](address)](/rag-chatbots)`. Only when it helps the reader.
  - No captions or image widths in Markdown; I add those in the editor.
- FAQ: make it the last `##` section, titled `## FAQs`. Each question is a `###` heading followed by its answer as plain paragraphs. Answers lose links and formatting, so keep important links in the body.
- Don't use raw HTML, iframes, scripts, footnotes, task-list checkboxes, emoji in headings, or embeds other than YouTube.
- Don't write buttons or a closing "book a call" or "about the author" section. The site adds those itself. If a button should go somewhere, say where in your chat reply and I'll add it in the editor.

**Check before you send**
- [ ] Front matter is complete, with `seo_title` 47 characters or fewer and `description` 70–155 characters.
- [ ] The focus keyword is in the title, slug, description, first paragraph and one subheading.
- [ ] There's at least one internal link written as a site path.
- [ ] Every image has alt text and a working address.
- [ ] Headings go `##` → `###` → `####` without skipping, and there's no `#` heading.
- [ ] Nothing in the file except front matter and the article.
