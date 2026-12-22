/** The overnight build, in minutes since the evening began: 22:04 is 22 × 60 + 4, and 00:18 is a day later. */
export const buildLog = [
  { at: 1324, text: "Brief received" },
  { at: 1326, text: "Plan ready" },
  { at: 1331, text: "Building" },
  { at: 1421, text: "Built, checkpoint saved" },
  { at: 1455, text: "Checks passed" },
  { at: 1458, text: "Report sent for review" },
];

export const buildEnd = buildLog[buildLog.length - 1].at;

/** 1324 becomes "22:04". */
export const clockTime = (minutes: number) =>
  [Math.floor(minutes / 60) % 24, Math.floor(minutes) % 60].map((part) => String(part).padStart(2, "0")).join(":");
