# The other pages: the rest of the night

The homepage is one night in the mountains (see [homepage.md](homepage.md)). Every other page is a different hour of it, and most of them end in the same sunrise.

| Page | Hour | Files |
|---|---|---|
| `/projects` | six lamps on a trail | `app/projects/page.tsx`, `project-trail.tsx` |
| `/projects/...` | the night of that project | `app/components/case/` |
| Service pages | the morning after | `app/components/service/`, words in each `page.tsx` |
| `/zapier-automation` | the morning after | its own `page.tsx`, with the pieces of the service pages |
| `/blog` | a night camp | `app/blog/page.tsx`, `camp.tsx`, `post-list.tsx` |
| Posts and `/forward-deployed-engineer` | reading by night | `app/blog/post-article.tsx` |

## Shared pieces

`app/components/night/` holds what the pages share:

- **`night.module.css`:** colours, text sizes, buttons and the sunrise. A page picks its colours with `data-hour` on `<main>`: `survey`, `clinic`, `undo`, `travel`, `build`, `trade`, `day` or `blog`.
- **`sunrise-end.tsx`:** the sunrise at the end, with a title, a text and the booking button. Anything you put inside it replaces the button. The sun rises with the scroll (`rise.tsx`), from the page's own last colour. `--before`, `--horizon` and `--peak-1` to `--peak-3` are the colours before daylight: night on dark pages, mist on bright ones.
- **`mountains.ts` and `ridges.tsx`:** the drawn mountains. They are made on the server, so don't import `mountains.ts` in a file that starts with `"use client"`.
- **`use-playback.ts`:** plays a small demo step by step. Demos start finished, because that is what shows without JavaScript.

The default text styles in `night.module.css` use `:where()`, so any page can change them without `!important`.

## The menu

`app/components/nav/horizon-nav.tsx` is the menu on every page. Something from the page travels along its lower edge as you scroll.

- **`horizons.tsx`** has a horizon for each kind of page: its line, its colours and its traveller, about 20 pixels high.
- **`navigation.tsx`** says which page has which. A new project needs a line in `horizons.tsx` under its `kind`; TypeScript asks for it.
- It folds away while you scroll down, and opens when you scroll up, point at it, tap it or tab into it.
- In a post it follows the reading instead of the page (`data-minutes` in `post-article.tsx`), and says how long is left.
- When the sunrise at the end is up (`data-sunrise`), the bar turns warm and Contact lights up.

## Barfi

Barfi is a markhor, Pakistan's national animal. He leans in from the left with an invitation to book a call, and eats it when someone says "Not now". The files are in `app/components/barfi/`:

- **`barfi-visit.tsx`** has his manners. He comes once per visit: with the first scroll on the homepage, after two fifths of other pages, or near the last words of a post. He stays away while someone types or while the page's own booking button or newsletter form is near (`asks.ts`). After "Not now" or a booking he stays away for a month.
- **`outfits.tsx`** has what he wears and says on each kind of page, by the same `kind` as the menu. A new kind needs a line there; TypeScript asks for it.
- **`barfi.tsx`** is his performance, and **`drawing.tsx`** draws him. Both load only when he is on his way. With reduced motion he simply appears and goes.
- He leaves by himself when the reader starts typing, four seconds after the page's own booking button comes into view, or when the reader has scrolled on for a screen and at least seven seconds.

To see him at once, add `?barfi` to the address of a page, for example `/projects/mint-trades?barfi`. Then he ignores what he remembers and stays until he gets an answer.

**Test him with real scrolling.** A script that jumps to the middle and waits finds nothing wrong, while readers who keep moving may never see him.

## The question about analytics

It is asked as footprints in the snow, in `app/components/snow/`. "Yes, count them" gives each print a number, and "No, cover them" lets fresh snow fall on them. The answer counts at the click, before the ending plays; nothing of Google Analytics loads before a yes.

- **`analytics-preferences.tsx`** keeps the answer and has the button in the footer that asks again.
- **`turns.ts`** lets Barfi and the question take turns, because they stand in the same place. On the homepage he goes first. On other pages the question does, and sinks out of the way when he comes.
- Someone who reads on without answering keeps a low edge of snow. A tap brings it back up.

## Case studies

The words are in `app/content/projects.ts`. `steps` is the story: each step has a title and one or more paragraphs, and stands left or right of the thread.

Every project has a place of its own for its story. `app/components/case/scenes.tsx` says which: `stage` replaces the first picture, `story` tells the steps, and `demo` is the walkthrough inside the story, which gives the first screen a button that leads to it. A project without a `story` gets its steps left and right of a line of light.

**Mint Trades (`case/metro/`):** an underground map. The trade is a train, and four wagons are one lot. `underground.tsx` has one station for each step. `metro-map.tsx` measures where the stations stand on the screen and lays the lines through them, so the lines fit every width. `track.ts` does the arithmetic. While `ServiceBoard` says the gateway is down, the whole map goes dark; while a limit is tripped in `Signals`, Account A's line does. Both are the last rules before the phone styles in `metro.module.css`.

**Build Lab (`case/port/`):** a container port at night. `night-shift.tsx` moves the crane: one container between two steps, so six containers for seven steps. Their times come from the homepage's build log, `home/build-times.ts`. As on the road, the sky stands behind the words and a veil of the same sky in front of them.

**Survey (`case/paper/`):** a paper-sorting machine. `answers.ts` holds the answers visitors can feed it, each with exactly two parts. The scissors, the tubes and the cabinets all show the one that was chosen. `cabinets.tsx` has one cabinet for each step after the walkthrough, in the same order as the steps. The jars and the reviewer's desk use the walkthrough's sample answers from `survey-demo-data.ts`. `machine.tsx` gives each part `--p`, from 0 to 1, as it comes into view.

**Clinic (`case/clinic/`):** a waiting room with a flip board. `waiting-room.tsx` lists what the board says at the top, and `follow-board.tsx` what it says beside each step. A patient fits in 14 letters, a status in 9.

**Undo (`case/theatre/`):** a theatre during a dress rehearsal. On every stage the eight ropes are the 1,000 users of Undo's demo shop, the scenery is their orders and the coins are the payments; `shop.ts` explains the arithmetic. `theatre-story.tsx` has one floor for each step.

- **The walkthrough (`director.tsx`)** shows Undo's own answers from `rehearsals.ts`, recorded with version 0.2. If Undo's wording changes, record them again.
- **Undoing** a signed change goes through the same rehearsal and signature. After a delete, Undo puts the rows back. After an edit no rows are missing, so it recovers the backup into a new database.
- **The install steps** are in `tour.tsx`, in a case that opens. They are the ones from Undo's README, so change both.
- **"Write your own SQL"** starts PGlite, a real Postgres, in the visitor's browser. `postgres.worker.ts` measures a change like Undo's `measure.py`, in a worker, so SQL that never ends can be stopped after ten seconds. Its files (about 6 MB) load only when someone presses "Rehearse It". Meanwhile `building.tsx` shows how many bytes have arrived, as a stage that gets built. `scripts/postgres-for-browser.mjs` copies them to `public/postgres/` before every `npm run dev` and `npm run build`; they are not in git.
- **The cover** (`undo-cover.webp`) is a picture of the first stage after the ropes are cut.

**Travel AI (`case/road/`):** a drive up the Karakoram Highway. `highway.ts` has one stop for each step, with its real altitude, and draws the road from them. `drive.tsx` moves the scenery so that the truck reaches a milestone when that step is in the middle of the sky. The sky stands behind the words, and the mountains, the road and a veil of the same sky stand in front, so the words never sit on top of the scenery. If you add or remove a step, add or remove a stop.

### Adding a project

1. Add it to `app/content/projects.ts`. A new `kind` also goes into `ProjectKind`.
2. Add its picture to `app/content/pictures.ts`.
3. Add its line to `scenes.tsx`. An empty `{}` is fine: the steps then stand along a line of light.
4. For a new `kind`, give it colours in `night.module.css` and `project-trail.module.css`.

## Service pages

Each page passes its words and a small `demo` to `ServicePage`. The demos are in `app/components/service/`. `RunLog` is for anything that happens step by step.

## The blog

- The three newest posts are the tents. The featured post, or else the newest, is the large card.
- A post without a cover gets a drawn sunrise in the list.
- The three tags with the most posts show as topics. The rest are behind "All topics".
- **Light mode** is the last block in `app/blog/blog.css`. It changes colours only. It works on pages with the light mode button.
- **The contents list** (`PostToc` in `post-reading.tsx`) opens only the smaller sections of the part being read, and moves along by itself when it is taller than the screen. It must not scroll by hand, or it catches the scroll when the cursor is over it.
- `.post-body` styles the text of a post, here and in the studio editor, so writers see the real result.
