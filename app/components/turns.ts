import { useSyncExternalStore } from "react";

/**
 * Barfi and the question about analytics stand in the same place, so they take turns.
 * "barfi" means that he is here, or comes with the first scroll. barfi-visit.tsx decides it, and the question waits.
 */
type Turn = "barfi" | "question";

let turn: Turn | undefined;
const listeners = new Set<() => void>();

export function giveTurn(next: Turn) {
  if (turn === next) return;
  turn = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Undefined while the page starts. */
export const useTurn = () => useSyncExternalStore(subscribe, () => turn, () => undefined);
