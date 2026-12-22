/** The word matching behind the survey scene's demo. It is not the model from the case study. */
const themes: [string, RegExp][] = [
  ["Service", /staff|service|checkout|deliver|wait/i],
  ["Price", /price|cheap|expensive|cost|value/i],
  ["Packaging", /open|\bcan\b|\blid|pack|bottle|label|box/i],
  ["Aftertaste", /aftertaste|lingered/i],
  ["Sweetness", /sweet|sugar/i],
  ["Flavour", /flavou?r|tast|lemon|citrus|bland|delicious|yummy|spic/i],
];
const negative = /hard|bad|bitter|hate|slow|worst|\btoo\b|awful|metallic|flat|difficult|broke|leak|expensive|bland|\bnot\b|n[’']t\b|poor/i;
const positive = /good|great|love|liked|bright|fresh|nice|eas(y|ily)|fine|perfect|refreshing|best|enjoy|amazing|delicious|cheap|quick|fast/i;

export type Mood = "positive" | "negative" | "neutral";

/** Splits a review into its separate points, each with a theme and a mood. */
export function splitReview(review: string) {
  return review
    .split(/[.!?;,\n]+|\b(?:but|although|however|yet)\b/i)
    .map((part) => part.trim())
    .filter((part) => part.length > 2)
    .slice(0, 6)
    .map((text) => ({
      text,
      theme: themes.find(([, words]) => words.test(text))?.[0] ?? "Other",
      mood: (negative.test(text) ? "negative" : positive.test(text) ? "positive" : "neutral") as Mood,
    }));
}
