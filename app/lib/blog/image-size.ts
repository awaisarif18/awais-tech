/** How wide an image is on the blog. Null is the normal width: the text column. */
export type ImageSize = "wide" | "full";

export const imageSize = (value: unknown): ImageSize | null => (value === "wide" || value === "full" ? value : null);

/** Space each width takes on the page, for the browser to pick a file. The article is 1020px wide at most. */
export const imageSizes = {
  normal: "(max-width: 800px) 92vw, 726px",
  wide: "(max-width: 1080px) 92vw, 1020px",
  full: "100vw",
};

/** The file a phone or an ordinary desktop screen downloads at each width. Must be one of Next's image widths. */
export const downloadWidth = { normal: 1080, wide: 1080, full: 1920 };
