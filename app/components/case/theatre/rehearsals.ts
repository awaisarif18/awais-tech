import type { StageSet } from "./shop";

const each = <Item>(make: (rope: number) => Item) => Array.from({ length: 8 }, (_, rope) => make(rope));
/** Every fourth user is inactive, so that is every fourth rope. */
const idle = (rope: number) => rope % 4 === 3;

/** The shop before anything happens. */
export const whole: StageSet = {
  counts: { users: 1000, products: 50, orders: 3000, payments: 3000 },
  ropes: each(() => true),
  pieces: each(() => [true, true, true]),
  coins: each(() => [true, true, true]),
  phones: each(() => true),
  prices: ["5.00", "10.00"],
};

/** The shop without its inactive users, and without everything that was tied to them. */
export const cleaned: StageSet = {
  ...whole,
  counts: { users: 750, products: 50, orders: 2250, payments: 2250 },
  ropes: each((rope) => !idle(rope)),
  pieces: each((rope) => Array(3).fill(!idle(rope))),
  coins: each((rope) => Array(3).fill(!idle(rope))),
  phones: each((rope) => !idle(rope)),
};

/** Somebody orders while the director decides. */
export const withLateOrder = (set: StageSet): StageSet => ({ ...set, late: true, counts: { ...set.counts, orders: (set.counts.orders ?? 0) + 1 } });

export type Request = {
  id: string;
  /** The button, and how the agent asks for it. */
  name: string; ask: string;
  sql: string;
  report: string;
  /** The stage after the rehearsal. Without it, Undo refused the change. */
  after?: StageSet;
  /** What Undo says when the live result matches, and when a late order got in the way. */
  saved?: string; cancelled?: string;
};

const cleanup = `  public.orders: 0 added, 0 updated, 750 deleted (had 3,000)
  public.payments: 0 added, 0 updated, 750 deleted (had 3,000)
  public.users: 0 added, 0 updated, 250 deleted (had 1,000)`;

/** Undo's own answers, recorded with version 0.2 on its demo shop. The examples of deleted rows are left out. */
export const requests: Request[] = [
  {
    id: "clean", name: "Clean up inactive users", ask: "Can I clear away the users who never come back?",
    sql: "DELETE FROM users WHERE NOT active",
    report: `RISK: HIGH (rows are deleted from more than one table)

What happened on the copy:
${cleanup}

Linked deletes:
  public.orders rows are linked to public.users
  public.payments rows are linked to public.orders`,
    after: cleaned,
    saved: cleanup,
    cancelled: `Expected:
${cleanup}
Got:
  public.orders: 0 added, 0 updated, 751 deleted (had 3,001)
  public.payments: 0 added, 0 updated, 750 deleted (had 3,000)
  public.users: 0 added, 0 updated, 250 deleted (had 1,000)`,
  },
  {
    id: "price", name: "Raise all prices by 10%", ask: "Shall I raise every price by 10%?",
    sql: "UPDATE products SET price = price * 1.1",
    report: `RISK: HIGH (at least half of public.products is affected)

What happened on the copy:
  public.products: 0 added, 50 updated, 0 deleted (had 50)

Examples from public.products (text is hidden as ***):
  updated id=1: price: 5.0 -> 5.5
  updated id=2: price: 10.0 -> 11.0
  updated id=3: price: 15.0 -> 16.5`,
    after: { ...whole, prices: ["5.50", "11.00"] },
    saved: "  public.products: 0 added, 50 updated, 0 deleted (had 50)",
  },
  {
    id: "phone", name: "Remove the phone column", ask: "Nobody needs the phone numbers, right?",
    sql: "ALTER TABLE users DROP COLUMN phone",
    report: `RISK: HIGH (something is removed from the database structure)

What happened on the copy:
  removed: column public.users.phone

Dropping public.users.phone loses 1,000 stored values.`,
    after: { ...whole, phones: each(() => false) },
    saved: "  removed: column public.users.phone",
  },
  {
    id: "sneak", name: "Clean up, with a hidden COMMIT", ask: "Same cleanup, but I added a COMMIT to save time.",
    sql: "DELETE FROM users WHERE NOT active; COMMIT;",
    report: "The rehearsal failed and nothing was changed: EXECUTE of transaction commands is not implemented",
  },
];
