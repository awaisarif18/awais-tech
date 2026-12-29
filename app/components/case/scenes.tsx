import type { ComponentType, ReactNode } from "react";
import type { projects, ProjectKind } from "../../content/projects";
import { FiveZaps } from "./clinic/five-zaps";
import { WaitingRoom } from "./clinic/waiting-room";
import { Terminal } from "./metro/terminal";
import { Underground } from "./metro/underground";
import { CuttingRoom } from "./paper/cutting-room";
import { PaperStory } from "./paper/paper-story";
import { ContainerPort } from "./port/container-port";
import { RoadTrip } from "./road/road-trip";
import { FrontStage } from "./theatre/front-stage";
import { TheatreStory } from "./theatre/theatre-story";

type Scene = {
  /** A first screen of its own, in place of the picture. */
  stage?: ComponentType<{ children: ReactNode }>;
  /** A story of its own. Without one, the steps stand left and right of a line of light. */
  story?: ComponentType<{ steps: (typeof projects)[number]["steps"] }>;
  /** A walkthrough in the story. The first screen gets a button that leads to it. */
  demo?: { id: string; label: string };
};

export const scenes: Record<ProjectKind, Scene> = {
  survey: { stage: CuttingRoom, story: PaperStory, demo: { id: "survey-demo", label: "Try the Walkthrough" } },
  clinic: { stage: WaitingRoom, story: FiveZaps, demo: { id: "clinic-demo", label: "Run the Walkthrough" } },
  travel: { story: RoadTrip },
  build: { story: ContainerPort },
  trade: { stage: Terminal, story: Underground },
  undo: { stage: FrontStage, story: TheatreStory, demo: { id: "undo-demo", label: "Direct a Rehearsal" } },
};
