/** The days a month view shows, in the viewer's time zone: whole weeks from Monday to Sunday. */
export function monthDays(year: number, month: number) {
  const before = (new Date(year, month, 1).getDay() + 6) % 7;
  const inMonth = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: Math.ceil((before + inMonth) / 7) * 7 }, (_, index) => new Date(year, month, index + 1 - before));
}

export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** The same time of day on another day. */
export const onDay = (day: Date, time: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes());
