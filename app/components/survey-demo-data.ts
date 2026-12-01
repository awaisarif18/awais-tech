export const themes = {
  flavour: "Flavour",
  sweetness: "Sweetness",
  aftertaste: "Aftertaste",
  packaging: "Packaging",
  carbonation: "Carbonation",
};

export const sentiments = ["Positive", "Neutral", "Negative"] as const;
export type Theme = keyof typeof themes;
export type Sentiment = (typeof sentiments)[number];
export type ReviewLabel = Sentiment | "Remove Tag";
export type Reviews = Record<string, ReviewLabel>;

export type SampleTag = { theme: Theme; sentiment: Sentiment; evidence: string };
type Response = { id: number; text: string; tags: SampleTag[] };

export const responses: Response[] = [
  { id: 1, text: "The lemon flavour was bright, but the can was hard to open.", tags: [
    { theme: "flavour", sentiment: "Positive", evidence: "The lemon flavour was bright" },
    { theme: "packaging", sentiment: "Negative", evidence: "the can was hard to open" },
  ] },
  { id: 2, text: "It tasted of fresh lemon, with just enough sweetness for me.", tags: [
    { theme: "flavour", sentiment: "Positive", evidence: "It tasted of fresh lemon" },
    { theme: "sweetness", sentiment: "Positive", evidence: "just enough sweetness for me" },
  ] },
  { id: 3, text: "The sweetness was fine, but it left a bitter aftertaste.", tags: [
    { theme: "sweetness", sentiment: "Positive", evidence: "The sweetness was fine" },
    { theme: "aftertaste", sentiment: "Negative", evidence: "it left a bitter aftertaste" },
  ] },
  { id: 4, text: "It went flat within a few minutes, even though I liked the citrus flavour.", tags: [
    { theme: "carbonation", sentiment: "Negative", evidence: "It went flat within a few minutes" },
    { theme: "flavour", sentiment: "Positive", evidence: "I liked the citrus flavour" },
  ] },
  { id: 5, text: "I liked the narrow can. The drink itself tasted too sweet.", tags: [
    { theme: "packaging", sentiment: "Positive", evidence: "I liked the narrow can" },
    { theme: "sweetness", sentiment: "Negative", evidence: "The drink itself tasted too sweet" },
  ] },
  { id: 6, text: "The bubbles stayed lively and there was no bitter taste afterwards.", tags: [
    { theme: "carbonation", sentiment: "Positive", evidence: "The bubbles stayed lively" },
    { theme: "aftertaste", sentiment: "Positive", evidence: "there was no bitter taste afterwards" },
  ] },
  { id: 7, text: "The lemon flavour reminded me of cough syrup.", tags: [
    { theme: "flavour", sentiment: "Negative", evidence: "The lemon flavour reminded me of cough syrup" },
  ] },
  { id: 8, text: "It came in a can with a matte label. The flavour was pleasantly tart.", tags: [
    { theme: "packaging", sentiment: "Neutral", evidence: "It came in a can with a matte label" },
    { theme: "flavour", sentiment: "Positive", evidence: "The flavour was pleasantly tart" },
  ] },
  { id: 9, text: "It needed more lemon and less sugar.", tags: [
    { theme: "flavour", sentiment: "Negative", evidence: "It needed more lemon" },
    { theme: "sweetness", sentiment: "Negative", evidence: "less sugar" },
  ] },
  { id: 10, text: "The fizzy texture was refreshing, but a metallic aftertaste lingered.", tags: [
    { theme: "carbonation", sentiment: "Positive", evidence: "The fizzy texture was refreshing" },
    { theme: "aftertaste", sentiment: "Negative", evidence: "a metallic aftertaste lingered" },
  ] },
  { id: 11, text: "The citrus was subtle and the can resealed easily.", tags: [
    { theme: "flavour", sentiment: "Neutral", evidence: "The citrus was subtle" },
    { theme: "packaging", sentiment: "Positive", evidence: "the can resealed easily" },
  ] },
  { id: 12, text: "I tried it at lunch.", tags: [] },
];

export function tagKey(responseId: number, theme: Theme) {
  return `${responseId}-${theme}`;
}

export function reviewLabel(responseId: number, tag: SampleTag, reviews: Reviews) {
  return reviews[tagKey(responseId, tag.theme)] ?? tag.sentiment;
}

export function summarizeThemes(reviews: Reviews) {
  return (Object.keys(themes) as Theme[]).map((theme) => {
    const counts: Record<Sentiment, number> = { Positive: 0, Neutral: 0, Negative: 0 };
    for (const row of responses) {
      for (const tag of row.tags) {
        if (tag.theme !== theme) continue;
        const label = reviewLabel(row.id, tag, reviews);
        if (label !== "Remove Tag") counts[label] += 1;
      }
    }
    const total = counts.Positive + counts.Neutral + counts.Negative;
    return { theme, counts, total, share: Math.round(100 * total / responses.length) };
  }).sort((a, b) => b.total - a.total);
}
