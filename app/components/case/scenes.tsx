import type { ReactNode } from "react";
import { surveyLiveAppUrl, type ProjectKind } from "../../content/projects";
import { ClinicDemo } from "../clinic-demo";
import { TestLights } from "../night/test-lights";
import { SurveyDemo } from "../survey-demo";
import { GatewayTest } from "./gateway-test";
import { InvoiceCheck } from "./invoice-check";

type Scene = {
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
    token: "2:30",
    demo: { id: "clinic-demo", label: "Run the Walkthrough", after: 0, node: <ClinicDemo /> },
  },
  travel: { scene: { step: 9, node: <TestLights /> } },
  build: { token: "", scene: { step: 5, node: <InvoiceCheck /> } },
  trade: { token: "", scene: { step: 5, node: <GatewayTest /> } },
};
