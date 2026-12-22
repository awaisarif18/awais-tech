export const postsPerPage = 12;

/** Tag pages with fewer posts than this repeat what's elsewhere, so search engines are asked to skip them. */
export const minPostsForIndexedTag = 2;

/** One page of a list. Null when that page doesn't exist; an empty list still has a first page. */
export function pageOf<T>(items: T[], param: string | string[] | undefined) {
  if (param !== undefined && (typeof param !== "string" || !/^[1-9]\d{0,4}$/.test(param))) return null;
  const page = Number(param ?? 1);
  const pages = Math.max(1, Math.ceil(items.length / postsPerPage));
  if (page > pages) return null;
  return { page, pages, items: items.slice((page - 1) * postsPerPage, page * postsPerPage) };
}

export const pagePath = (base: string, page: number) => (page > 1 ? `${base}${base.includes("?") ? "&" : "?"}page=${page}` : base);
export const tagPath = (slug: string) => `/blog/tag/${slug}`;
