import { appointmentUrl } from "../../content/profile";

/** What the page itself asks at some point: to book a call, or the newsletter form under a post. Barfi never competes with it. */
export const asks = `a[href="${appointmentUrl}"], .newsletter-form`;

/** Fields for words. A slider that was moved keeps the focus too, but nobody is typing in it. */
export const wordFields = 'textarea, input:not([type="range"])';
