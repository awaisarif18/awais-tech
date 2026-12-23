import type { ComponentType, ReactNode } from "react";
import type { projects, ProjectKind } from "../../content/projects";
import { FiveZaps } from "./clinic/five-zaps";
import { WaitingRoom } from "./clinic/waiting-room";
import { GatewayTest } from "./gateway-test";
import { InvoiceCheck } from "./invoice-check";
import { CuttingRoom } from "./paper/cutting-room";
import { PaperStory } from "./paper/paper-story";
import { RoadTrip } from "./road/road-trip";

type Scene = {
  /** A first screen of its own, in place of the picture. */
  stage?: ComponentType<{ children: ReactNode }>;
  /** A story of its own, in place of the thread. */
  story?: ComponentType<{ steps: (typeof projects)[number]["steps"] }>;
  /** A point of light travels down the thread as you scroll. */
  light?: boolean;
  /** A drawing that belongs to one step, by its number in app/content/projects.ts, counted from 0. */
  scene?: { step: number; node: ReactNode };
  /** A walkthrough in the story. The first screen gets a button that leads to it. */
  demo?: { id: string; label: string };
};

export const scenes: Record<ProjectKind, Scene> = {
  survey: { stage: CuttingRoom, story: PaperStory, demo: { id: "survey-demo", label: "Try the Walkthrough" } },
  clinic: { stage: WaitingRoom, story: FiveZaps, demo: { id: "clinic-demo", label: "Run the Walkthrough" } },
  travel: { story: RoadTrip },
  build: { light: true, scene: { step: 5, node: <InvoiceCheck /> } },
  trade: { light: true, scene: { step: 5, node: <GatewayTest /> } },
};
