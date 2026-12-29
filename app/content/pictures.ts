import type { ProjectKind } from "./projects";

type Picture = { src: string; alt: string; width: number; height: number };

/** One picture for each project. `share` is a different file for link previews on other sites, where there is one. */
export const pictures: Record<ProjectKind, Picture & { share?: string }> = {
  survey: { src: "/images/survey-theme-analysis-cover.webp", alt: "A torn review that says “Good flavour. Hard to open.” Its slips branch into one pile marked with checks and one with crosses.", width: 1586, height: 992 },
  clinic: { src: "/images/clinic-waitlist-calendar.webp", alt: "Sample weekly clinic calendar with Wednesday’s 2:30 p.m. appointment rebooked.", width: 1055, height: 993 },
  travel: { src: "/images/home/river.webp", alt: "A turquoise river running through a rocky mountain valley", width: 1440, height: 960, share: "/images/journey-02-follow-the-water.webp" },
  build: { src: "/images/overnight-ai-build-lab-cover.webp", alt: "An amber line passes through checkpoints and a server to a build report on a desk at night.", width: 1586, height: 992 },
  trade: { src: "/images/mint-trades-cover.webp", alt: "One trading screen wired through Mint Trades to two account screens, each with its own position size.", width: 1586, height: 992 },
  undo: { src: "/images/undo-cover.webp", alt: "A theatre stage where two cut ropes have dropped their painted scenery and coins on the floor, in front of empty seats.", width: 1586, height: 992 },
};

export const sharePicture = (kind: ProjectKind) => pictures[kind].share ?? pictures[kind].src;
