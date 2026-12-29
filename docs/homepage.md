# The homepage: one night in the mountains

Scrolling the homepage takes you from sunset, through the night, to sunrise. The booking button waits in the morning light. `app/page.tsx` lists the scenes in order, and each one is a file in `app/components/home/`. Pieces that other pages use too are in `app/components/night/`; [pages.md](pages.md) explains those pages.

| Time | Scene | File | Where its words live |
|---|---|---|---|
| 5:12 pm | Sunset, name and booking button | `hero.tsx` | `app/content/seo.ts` (role), the file itself |
| 6:05 pm | Survey Theme Analysis, with the review demo | `survey.tsx`, and `night/survey-slips.tsx`, `night/review-words.ts` | `app/content/projects.ts` |
| 7:10 pm | Pakistan North Travel AI | `river.tsx` | `app/content/projects.ts` |
| 8:00 pm | 32 lights, one for each test question | `valley.tsx`, `night/test-lights.tsx` | the file itself |
| 8:25 pm | Undo, a small theatre with the rehearsal on | `theatre.tsx`, `theatre-night.tsx`, and the stage from `case/theatre/` | `app/content/projects.ts` |
| 8:50 pm | Clinic Waitlist Automation, with the open slot looking for a patient | `clinic.tsx`, `waitlist-story.tsx` | `app/content/projects.ts` |
| 9:30 pm | Mint Trades, with the trade you can send | `trade.tsx`, `trade-stage.tsx` | `app/content/projects.ts` |
| 10:04 pm to 12:18 am | Overnight AI Build Lab | `build-lab.tsx`, `build-times.ts` | `app/content/projects.ts` |
| 1:40 am | Services | `services.tsx` | `app/content/seo.ts` |
| 5:20 am | How I Work, the trail | `trail.tsx` | `app/content/profile.ts` |
| 5:50 to 6:08 am | Experience, through his camera | `experience.tsx`, `camera/` | `app/content/profile.ts` |
| 6:20 am | Latest posts | `posts.tsx` | the blog |
| 6:40 am | Questions | `questions.tsx` | `app/content/faq.ts` |
| 6:45 to 7:02 am | Sunrise and booking | `sunrise.tsx` | the file itself |

The valley's "30 of 32" is the same result as "93.75% Hit@1" in the case study. If the test is run again, change both, and `missed` in `night/test-lights.tsx`.

## How the sky works

Each scene says which light it stands in and what time it is: `data-sky="ember" data-time="18:05"`. Scenes that stay on screen while you scroll also have `data-end`. `night.ts` reads these, fades from one sky to the next, and moves the clock, the stars and the few things that follow the scroll. The sky colours are the `data-layer` rules in `home.module.css`.

- Skies are listed in page order in `night.ts`. Keep that order, because each new sky fades in over the one before it.
- A new scene needs `data-sky` and `data-time`, and nothing else.
- Every scene is complete without JavaScript and with reduced motion: lights on, build finished, sun up. Scrolling only plays the way there.

## The two pictures that move

In Mint Trades and the Build Lab, light is drawn on top of the picture with an SVG that uses the picture's own pixels (1586 by 992), so it stays lined up at every size.

- **Mint Trades:** the trade plays once when the picture comes into view, and again with each press of the button. The bars on the two screens follow the slider.
- **Build Lab:** the light follows the scroll. In `build-lab.tsx`, `--from`, `--to` and `--at` say when each part lights up, from 0 (brief sent) to 1 (report done). On phones the camera moves too, from the phone to the report.

If you replace either picture, the positions have to be measured again. `desk.webp` is `overnight-ai-build-lab-cover.webp` with the line, the server and the ticks taken out, because the page draws those.

## The waitlist story

`waitlist-story.tsx` plays once when it comes into view, and again when a visitor presses "Cancel the 2:30". The `steps` list holds the sentence and the length of each step. It follows the same order as the case study's demo: a decline, no reply, then a yes.

## The theatre

`theatre-night.tsx` closes the curtain while the theatre is out of sight, and opens it when it comes into view. The act on the stage is the same as at the top of the Undo case study: `case/theatre/performance.tsx` has its timing, and `case/theatre/stage.module.css` lists the few sizes a stage has to set.

## The camera

The experience section is a viewfinder that moves from place to place, one for each job and a last one for the photographer.

- **`camera/camera.tsx`** follows the scroll: it points the camera, takes the photo at 70% of each place's share, and lights the places the visitor has looked at. The shutter and the photos on the film only scroll the page.
- **`camera/town.tsx`** draws the valley, one place for each `scene`. The photos on the film are the same drawings, by their ids.
- With reduced motion, without JavaScript and on very low screens, all photos stand side by side with their words. That is the plain part of `camera.module.css`; the camera is in the media query, which has to match `moves` in `camera.tsx`.

**A new job** goes into `experience` in `app/content/profile.ts`, with the date for the corner of the photo (`stamp`) and a new `scene`. Draw that scene in `town.tsx`, 500 wide and 300 high with the ground at about 240. The valley behind them is 2000 wide, enough for four places, so a fifth needs a longer one (`town-land` and the two `2000`s in the styles and the `viewBox`).

## How I Work on phones

At 800px and narrower, the steps leave the hillside and stand on ridges of their own, joined by a winding path that lights up as you scroll. Both drawings are in `trail.tsx`.

## The sunrise and phone toolbars

A phone's toolbar shrinks as you scroll, which makes the screen taller. In CSS, `svh` is the height with the toolbar and `lvh` the height without it. The sunrise is `lvh` tall and its mountains stand at the `svh` line, on ground that fills the rest, so no strip of sky shows under them. Test changes to this scene at both heights.

## Swapping a drawing for a photo

The valley, the trail's hill and the sunrise mountains are drawings from `night/mountains.ts`. To use a photo:

1. Save it as a wide WebP, about 2400 pixels across, in `public/images/home/`.
2. In `night/test-lights.tsx` or `sunrise.tsx`, replace `<Ridges ... />` with an `<Image>` that has the photo's width, height, an `alt` text and `sizes="100vw"`.
3. Give it the same box as the drawing it replaces (`.land svg` in `test-lights.module.css`, or `.dawn svg` in `home.module.css`) plus `object-fit: cover`.
4. In the valley, which the Travel AI case study shows too, move the lights onto houses or tents in the photo by replacing `valleyLights` with your own list of spots. `x` and `y` are percentages.

## The photos

`dusk.webp` and `awais.webp` are the same photo at the same size, so the cut-out lines up with the background. Replace them together. The photos in this folder already have their colours adjusted, because colour filters on large images make phones slow.
