export const readingKey = "awaisarif-reading-mode";

/** Runs before the page is drawn, so readers who chose light mode never see a dark flash. */
export const readingScript = `try{if(localStorage.getItem("${readingKey}")==="light")document.documentElement.dataset.reading="light"}catch{}`;
