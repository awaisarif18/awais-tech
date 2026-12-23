import { buildEnd, clockTime } from "./build-times";

/** Every sky in the order the page meets them, with how strongly the stars show. Colours are in home.module.css. */
export const skies = { dusk: 0, ember: 0, blue: .3, night: .9, teal: .5, deep: 1, predawn: .6, first: .12, sunrise: 0 };
type Sky = keyof typeof skies;

/** A point on the page: how far down it is, what time it is there, and which sky it has. */
type Mark = { at: number; minutes: number; sky: Sky };

const limit = (value: number) => Math.min(1, Math.max(0, value));
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** Minutes since the evening began. Morning times belong to the next day. */
function minutesOf(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours < 12 ? hours + 24 : hours) * 60 + minutes;
}

/** The build's clock slows down and speeds up, so each step gets its share of the scroll. */
function buildTime(progress: number) {
  if (progress < .06) return 1324;
  if (progress < .14) return 1326;
  if (progress < .6) return mix(1326, 1421, (progress - .14) / .46);
  if (progress < .85) return mix(1421, 1455, (progress - .6) / .25);
  return mix(1455, buildEnd, limit((progress - .85) / .08));
}

function drawStars(canvas: HTMLCanvasElement) {
  const scale = Math.min(window.devicePixelRatio, 2);
  const width = canvas.width = canvas.clientWidth * scale;
  const height = canvas.height = canvas.clientHeight * scale;
  const context = canvas.getContext("2d");
  if (!context) return;
  for (let i = 0; i < 240; i++) {
    context.globalAlpha = .25 + .75 * Math.random() ** 2;
    context.fillStyle = i % 9 ? "#fff" : "#ffdcb0";
    context.beginPath();
    context.arc(Math.random() * width, Math.random() ** 1.25 * height, (.45 + 1.15 * Math.random() ** 4) * scale, 0, 7);
    context.fill();
  }
}

/**
 * Runs the sky, the clock and the scenes that follow the scroll. Positions are measured on load and
 * when the layout changes, so scrolling only sets opacities, transforms and a few numbers.
 * With reduced motion only the sky's colour and the clock change; every scene keeps its finished state.
 */
export function startNight(page: HTMLElement, sky: HTMLElement, clock: HTMLElement) {
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => [...page.querySelectorAll<T>(selector)];
  const layers = new Map(find("[data-layer]").map((layer) => [layer.dataset.layer as Sky, layer]));
  const stars = sky.querySelector("canvas")!;
  const timed = find("[data-time]");
  const [hero, build, trail, dawn] = ["hero", "build", "trail", "dawn"].map((name) => page.querySelector<HTMLElement>(`[data-scene="${name}"]`)!);
  const drifting = find("[data-drift]").map((frame) => ({ frame, photo: frame.firstElementChild as HTMLElement }));
  const climb = page.querySelector<HTMLElement>("[data-climb]")!;
  const buildClock = page.querySelector<HTMLElement>("[data-build-time]")!;
  const buildSteps = find("[data-build-step]");
  const buildStepTimes = buildSteps.map((step) => minutesOf(step.textContent!.trim().slice(0, 5)));
  const lights = page.querySelector<HTMLElement>("[data-lights]")!;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  let marks: Mark[] = [];
  let boxes = new Map<HTMLElement, { top: number; height: number; stay: number }>();
  let screen = 0;
  let starsWidth = 0;
  let frame = 0;

  function measure() {
    screen = window.innerHeight;
    boxes = new Map([...timed, climb, ...drifting.map((item) => item.frame)].map((element) => [
      element,
      {
        top: element.getBoundingClientRect().top + window.scrollY,
        height: element.offsetHeight,
        // How long its picture stays on screen. A phone's toolbar can make the screen taller than the picture, or shorter.
        stay: element.offsetHeight - (element.querySelector<HTMLElement>("[data-hold]")?.offsetHeight ?? screen),
      },
    ]));
    marks = timed.flatMap((scene): Mark[] => {
      const { top, height, stay } = boxes.get(scene)!;
      const start = { at: top, minutes: minutesOf(scene.dataset.time!), sky: scene.dataset.sky as Sky };
      if (!scene.dataset.end) return [{ ...start, at: top + height / 2 - screen / 2 }];
      const end = { at: top + stay, minutes: minutesOf(scene.dataset.end) };
      if (scene !== dawn) return [start, { ...end, sky: start.sky }];
      // Full daylight comes early, before the dark text appears on it.
      return [start, { at: mix(start.at, end.at, .55), minutes: mix(start.minutes, end.minutes, .55), sky: "sunrise" }, { ...end, sky: "sunrise" }];
    });
    marks[0].at = 0;
    if (starsWidth !== window.innerWidth) {
      starsWidth = window.innerWidth;
      drawStars(stars);
    }
    ask();
  }

  /** How far a scene that stays on screen has been scrolled, from 0 to 1. */
  function through(scene: HTMLElement, scroll: number) {
    const { top, stay } = boxes.get(scene)!;
    return limit((scroll - top) / Math.max(1, stay));
  }

  const setProgress = (scene: HTMLElement, value: number) => {
    const next = value.toFixed(3);
    if (scene.style.getPropertyValue("--p") !== next) scene.style.setProperty("--p", next);
  };

  function showBuild(minutes: number) {
    const time = clockTime(minutes);
    if (buildClock.textContent !== time) buildClock.textContent = time;
    const now = buildStepTimes.findLastIndex((at) => minutes >= at);
    buildSteps.forEach((step, index) => step.toggleAttribute("data-now", index === now));
  }

  function paint() {
    frame = 0;
    const scroll = window.scrollY;
    const after = marks.findIndex((mark) => mark.at > scroll);
    const next = marks[after < 0 ? marks.length - 1 : after];
    const previous = after < 0 ? next : marks[Math.max(0, after - 1)];
    const t = next === previous ? 1 : limit((scroll - previous.at) / Math.max(1, next.at - previous.at));

    // The next sky fades in over the current one, so at most two are ever drawn.
    for (const [name, layer] of layers) {
      const opacity = name === previous.sky ? 1 : name === next.sky ? t : 0;
      layer.style.opacity = String(opacity);
      layer.style.visibility = opacity ? "visible" : "hidden";
    }
    stars.style.opacity = mix(skies[previous.sky], skies[next.sky], t).toFixed(2);

    const minutes = Math.floor(mix(previous.minutes, next.minutes, t)) % 1440;
    const hour = Math.floor(minutes / 60);
    const time = `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
    if (clock.textContent !== time) clock.textContent = time;

    if (calm.matches) return;
    const middle = scroll + screen / 2;
    const buildBox = boxes.get(build)!;
    clock.toggleAttribute("data-away", middle > buildBox.top && middle < buildBox.top + buildBox.height);

    const progress = through(build, scroll);
    setProgress(build, progress);
    showBuild(buildTime(progress));
    setProgress(dawn, through(dawn, scroll));
    const trailBox = boxes.get(trail)!;
    setProgress(trail, limit((scroll + screen * .75 - trailBox.top) / (trailBox.height * .8)));
    const climbBox = boxes.get(climb)!;
    setProgress(climb, limit((scroll + screen * .68 - climbBox.top) / climbBox.height));

    if (scroll < screen * 1.2) hero.style.setProperty("--drift", `${(scroll * .16).toFixed(1)}px`);
    for (const { frame: box, photo } of drifting) {
      const { top, height } = boxes.get(box)!;
      if (top > scroll + screen || top + height < scroll) continue;
      photo.style.translate = `0 ${(((top + height / 2 - scroll) / screen - .5) * -7).toFixed(2)}%`;
    }
  }

  function ask() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  /** Back to the finished state that the server sent. */
  function finish() {
    for (const scene of [build, trail, climb, dawn]) scene.style.removeProperty("--p");
    hero.style.removeProperty("--drift");
    for (const { photo } of drifting) photo.style.translate = "";
    showBuild(buildEnd);
    lights.removeAttribute("data-lights");
    clock.removeAttribute("data-away");
  }

  // The lights go out while they are off screen, then come on one by one.
  let seen = false;
  const watcher = new IntersectionObserver(([entry]) => {
    if (calm.matches || entry.intersectionRatio >= .4) {
      lights.setAttribute("data-lights", seen ? "on" : "");
      watcher.disconnect();
    } else {
      seen = true;
      lights.setAttribute("data-lights", "off");
    }
  }, { threshold: [0, .4] });

  /** The booking button fades in with the sun, so reaching it with the Tab key brings the daylight too. */
  function wakeUp(event: FocusEvent) {
    const { top, stay } = boxes.get(dawn)!;
    if (!calm.matches && (event.target as Element).matches(":focus-visible") && through(dawn, window.scrollY) < .9) window.scrollTo({ top: top + stay });
  }

  function changeMotion() {
    if (calm.matches) finish();
    measure();
  }

  page.dataset.live = "";
  watcher.observe(lights);
  if (calm.matches) finish();
  measure();

  // Fonts, photos and opened questions all move the scenes below them.
  const resized = new ResizeObserver(measure);
  resized.observe(page);
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", ask, { passive: true });
  calm.addEventListener("change", changeMotion);
  dawn.addEventListener("focusin", wakeUp);
  return () => {
    cancelAnimationFrame(frame);
    watcher.disconnect();
    resized.disconnect();
    window.removeEventListener("resize", measure);
    window.removeEventListener("scroll", ask);
    calm.removeEventListener("change", changeMotion);
    dawn.removeEventListener("focusin", wakeUp);
  };
}
