/** Search over the live posts. Plain functions over text, fast enough for hundreds of posts. */

export type Searchable = { title: string; tags: string[]; summary: string; body: string };
export type SnippetPart = { text: string; hit: boolean };

const small = new Set("a an and are as at be by can do does for from how i in is it my of on or our that the this to was what when where which why with you your".split(" "));

/** Lower case without accents, one character for one, so positions still match the original text. */
const fold = (text: string) => text.replace(/[^\x00-\x7f]/g, (char) => char.normalize("NFKD")[0]).toLowerCase();

/** The words worth looking for. "chatbots" also finds "chatbot". */
export function searchTerms(query: string) {
  const words = [...new Set(fold(query.slice(0, 100)).match(/[\p{L}\p{N}]+/gu) ?? [])];
  const useful = words.filter((word) => word.length > 1 && !small.has(word));
  return [...new Set((useful.length ? useful : words).map((word) => (word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word)))].slice(0, 8);
}

/** Matches the start of a word, so "automat" finds "automation" but "rag" doesn't find "average". */
const pattern = (terms: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(${[...terms].sort((a, b) => b.length - a.length).join("|")})[\\p{L}\\p{N}]*`, "gu");

const weights = { title: 10, tags: 6, summary: 3, body: 1 } as const;

/** How well an item fits: the words it has, and a score where the title counts most. */
function rate(item: Searchable, terms: string[]) {
  const fields = { title: fold(item.title), tags: fold(item.tags.join(" ")), summary: fold(item.summary), body: fold(item.body) };
  let score = 0;
  let found = 0;
  for (const term of terms) {
    let points = 0;
    for (const field of ["title", "tags", "summary", "body"] as const) {
      const times = [...fields[field].matchAll(pattern([term]))].length;
      if (times) points += weights[field] + (field === "body" ? Math.min(times, 10) * 0.2 : 0);
    }
    if (points) found += 1;
    score += points;
  }
  return { score, found };
}

/**
 * The items that have every word, best first. If none does, the ones that have the most words,
 * with `partial` set. Equally good items keep the order they came in.
 */
export function search<T>(items: T[], describe: (item: T) => Searchable, terms: string[]) {
  if (!terms.length) return { items: [] as T[], partial: false };
  const rated = items.map((item) => ({ item, ...rate(describe(item), terms) })).filter((entry) => entry.found > 0);
  const most = Math.max(0, ...rated.map((entry) => entry.found));
  return { items: rated.filter((entry) => entry.found === most).sort((a, b) => b.score - a.score).map((entry) => entry.item), partial: most > 0 && most < terms.length };
}

function mark(text: string, terms: string[]): SnippetPart[] {
  const parts: SnippetPart[] = [];
  let end = 0;
  for (const match of fold(text).matchAll(pattern(terms))) {
    if (match.index > end) parts.push({ text: text.slice(end, match.index), hit: false });
    end = match.index + match[0].length;
    parts.push({ text: text.slice(match.index, end), hit: true });
  }
  if (end < text.length) parts.push({ text: text.slice(end), hit: false });
  return parts;
}

const snippetLength = 190;

/** The part of the post with the most of the words in it, or the summary when only that or the title matched. */
export function snippet(item: Searchable, terms: string[]): SnippetPart[] {
  const body = item.body.replace(/\s/g, " ");
  const hits = [...fold(body).matchAll(pattern(terms))].map((match) => ({ at: match.index, term: match[1] }));
  if (!hits.length) return mark(item.summary, terms);
  let best = { at: hits[0].at, terms: 0 };
  hits.forEach((hit, index) => {
    const near = new Set<string>();
    for (let next = index; next < hits.length && hits[next].at < hit.at + snippetLength - 60; next += 1) near.add(hits[next].term);
    if (near.size > best.terms) best = { at: hit.at, terms: near.size };
  });
  let from = Math.max(0, best.at - 50);
  if (from) from = body.indexOf(" ", from) + 1;
  let to = Math.min(body.length, from + snippetLength);
  if (to < body.length) to = Math.max(best.at + 1, body.lastIndexOf(" ", to));
  return mark(`${from ? "…" : ""}${body.slice(from, to).trim()}${to < body.length ? "…" : ""}`, terms);
}
