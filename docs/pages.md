# The other pages: the rest of the night

The homepage is one night in the mountains (see [homepage.md](homepage.md)). Every other page is a different hour of it, and most of them end in the same sunrise.

| Page | Hour | Files |
|---|---|---|
| `/projects` | five lamps on a trail | `app/projects/page.tsx`, `project-trail.tsx` |
| `/projects/...` | the night of that project | `app/components/case/` |
| Service pages | the morning after | `app/components/service/`, words in each `page.tsx` |
| `/zapier-automation` | the morning after | its own `page.tsx`, with the pieces of the service pages |
| `/blog` | a night camp | `app/blog/page.tsx`, `camp.tsx`, `post-list.tsx` |
| Posts and `/forward-deployed-engineer` | reading by night | `app/blog/post-article.tsx`, `reading-sun.tsx` |

## Shared pieces

`app/components/night/` holds what the pages share:

- **`night.module.css`:** colours, text sizes, buttons and the sunrise. A page picks its colours with `data-hour` on `<main>`: `survey`, `clinic`, `travel`, `build`, `trade`, `day` or `blog`.
- **`sunrise-end.tsx`:** the sunrise at the end, with a title, a text and the booking button. Anything you put inside it replaces the button.
- **`mountains.ts` and `ridges.tsx`:** the drawn mountains. They are made on the server, so don't import `mountains.ts` in a file that starts with `"use client"`.
- **`use-playback.ts`:** plays a small demo step by step. Demos start finished, because that is what shows without JavaScript.

The default text styles in `night.module.css` use `:where()`, so any page can change them without `!important`.

## Case studies

The words are in `app/content/projects.ts`. `steps` is the story: each step has a title and one or more paragraphs, and stands left or right of the thread.

Two case studies follow a thread: a wire (TradeSync Pro) and a line of light (Build Lab). `app/components/case/scenes.tsx` says what happens along it. `scene` is a drawing across the full width that belongs to one step, by number, counted from 0. If you add or remove a step, check that number. `light` is a point of light that travels down while you read.

The other three have a place of their own. In `scenes.tsx`, `stage` replaces the first picture and `story` replaces the thread. `demo` is the walkthrough inside the story, and gives the first screen a button that leads to it.

**Survey (`case/paper/`):** a paper-sorting machine. `answers.ts` holds the answers visitors can feed it, each with exactly two parts. The scissors, the tubes and the cabinets all show the one that was chosen. `cabinets.tsx` has one cabinet for each step after the walkthrough, in the same order as the steps. The jars and the reviewer's desk use the walkthrough's sample answers from `survey-demo-data.ts`. `machine.tsx` gives each part `--p`, from 0 to 1, as it comes into view.

**Clinic (`case/clinic/`):** a waiting room with a flip board. `waiting-room.tsx` lists what the board says at the top, and `follow-board.tsx` what it says beside each step. A patient fits in 14 letters, a status in 9.

**Travel AI (`case/road/`):** a drive up the Karakoram Highway. `highway.ts` has one stop for each step, with its real altitude, and draws the road from them. `drive.tsx` moves the scenery so that the truck reaches a milestone when that step is in the middle of the sky. The sky stands behind the words, and the mountains, the road and a veil of the same sky stand in front, so the words never sit on top of the scenery. If you add or remove a step, add or remove a stop.

### Adding a project

1. Add it to `app/content/projects.ts`. A new `kind` also goes into `ProjectKind`.
2. Add its picture to `app/content/pictures.ts`.
3. Add its line to `scenes.tsx`. An empty `{}` is fine.
4. For a new `kind`, give it colours in `night.module.css` and `project-trail.module.css`, and a thread in `case.module.css`.

## Service pages

Each page passes its words and a small `demo` to `ServicePage`. The demos are in `app/components/service/`. `RunLog` is for anything that happens step by step.

## The blog

- The three newest posts are the tents. The featured post, or else the newest, is the large card.
- A post without a cover gets a drawn sunrise in the list.
- The three tags with the most posts show as topics. The rest are behind "All topics".
- **Light mode** is the last block in `app/blog/blog.css`. It changes colours only. It works on pages with the light mode button.
- `.post-body` styles the text of a post, here and in the studio editor, so writers see the real result.
