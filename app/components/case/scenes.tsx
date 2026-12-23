import type { ComponentType, ReactNode } from "react";
import { surveyLiveAppUrl, type projects, type ProjectKind } from "../../content/projects";
import { ClinicDemo } from "../clinic-demo";
import { SurveyDemo } from "../survey-demo";
import { FiveZaps } from "./clinic/five-zaps";
import { WaitingRoom } from "./clinic/waiting-room";
import { GatewayTest } from "./gateway-test";
import { InvoiceCheck } from "./invoice-check";
import { RoadTrip } from "./road/road-trip";

type Scene = {
  /** A first screen of its own, in place of the picture. */
  stage?: ComponentType<{ children: ReactNode }>;
  /** A story of its own, in place of the thread. */
  story?: ComponentType<{ steps: (typeof projects)[number]["steps"] }>;
  /** Travels down the thread as you scroll. An empty one is a point of light. */
  token?: string;
  /** From this step on, the thread runs in two. */
  splitsAt?: number;
  /** A drawing that belongs to one step, by its number in app/content/projects.ts, counted from 0. */
  scene?: { step: number; node: ReactNode };
  /** A walkthrough that stands between two steps. */
  demo?: { id: string; label: string; after: number; node: ReactNode };
};

export const scenes: Record<ProjectKind, Scene> = {
  survey: {
    splitsAt: 4,
    demo: { id: "survey-demo", label: "Try the Walkthrough", after: 1, node: <SurveyDemo liveUrl={surveyLiveAppUrl} /> },
  },
  clinic: {
    stage: WaitingRoom,
    story: FiveZaps,
    demo: { id: "clinic-demo", label: "Run the Walkthrough", after: 0, node: <ClinicDemo /> },
  },
  travel: { story: RoadTrip },
  build: { token: "", scene: { step: 5, node: <InvoiceCheck /> } },
  trade: { token: "", scene: { step: 5, node: <GatewayTest /> } },
};
