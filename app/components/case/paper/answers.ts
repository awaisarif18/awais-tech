import { useSyncExternalStore } from "react";

export type Clause = { text: string; theme: string; mood: "positive" | "negative" };

/** What visitors can feed the scissors. The first is on the project's picture, the others are from the walkthrough's sample answers. */
export const answers: [Clause, Clause][] = [
  [{ text: "Good flavour.", theme: "Flavour", mood: "positive" }, { text: "Hard to open.", theme: "Packaging", mood: "negative" }],
  [{ text: "The sweetness was fine,", theme: "Sweetness", mood: "positive" }, { text: "but it left a bitter aftertaste.", theme: "Aftertaste", mood: "negative" }],
  [{ text: "I liked the narrow can.", theme: "Packaging", mood: "positive" }, { text: "The drink itself tasted too sweet.", theme: "Sweetness", mood: "negative" }],
];

// The first screen and the machine below it are separate parts of the page, so the choice is kept here for both.
let chosen = 0;
const listeners = new Set<() => void>();

export function feed(index: number) {
  chosen = index;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The answer in the machine right now. */
export function useAnswer() {
  const index = useSyncExternalStore(subscribe, () => chosen, () => 0);
  return { index, clauses: answers[index] };
}
