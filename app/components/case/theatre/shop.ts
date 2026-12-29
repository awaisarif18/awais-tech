/** The demo shop from the Undo repository (demo/shop.sql). Every fourth user is inactive, but many of those still have orders. */
export const shopSql = `
CREATE TABLE users (
    id int PRIMARY KEY,
    email text NOT NULL UNIQUE,
    phone text,
    active boolean NOT NULL
);
CREATE TABLE products (
    id int PRIMARY KEY,
    name text NOT NULL,
    price numeric(10, 2) NOT NULL
);
CREATE TABLE orders (
    id int PRIMARY KEY,
    user_id int NOT NULL REFERENCES users ON DELETE CASCADE,
    product_id int NOT NULL REFERENCES products,
    created_at timestamptz NOT NULL
);
CREATE TABLE payments (
    id int PRIMARY KEY,
    order_id int NOT NULL REFERENCES orders ON DELETE CASCADE,
    amount numeric(10, 2) NOT NULL
);
CREATE INDEX ON orders (user_id);
CREATE INDEX ON payments (order_id);

INSERT INTO users SELECT i, 'user' || i || '@example.com', '555-' || i, i % 4 <> 0 FROM generate_series(1, 1000) i;
INSERT INTO products SELECT i, 'Product ' || i, i * 5 FROM generate_series(1, 50) i;
INSERT INTO orders SELECT i, i % 1000 + 1, i % 50 + 1, now() - i * interval '1 hour' FROM generate_series(1, 3000) i;
INSERT INTO payments SELECT i, i, (i % 50 + 1) * 5 FROM generate_series(1, 3000) i;`;

export const tables = ["users", "products", "orders", "payments"] as const;
export type Counts = Record<(typeof tables)[number], number | null>;

/**
 * What hangs on a stage. There are eight ropes for the 1,000 users (user 1, 9, 17… on the first one), so a rope is 125 users.
 * Each user has three orders, so each rope holds three pieces of scenery, and every order has a payment, the coin.
 */
export type StageSet = {
  counts: Counts;
  ropes: boolean[];
  pieces: boolean[][];
  coins: boolean[][];
  /** The phone numbers, one label for each rope. */
  phones: boolean[];
  /** The first two products, as the database writes them. Empty when they are gone. */
  prices: string[];
  /** The rope of somebody who orders while the director decides. */
  late?: number;
  /** How many ropes hang so far, while the stage is being built. */
  hung?: number;
};

export type Rehearsal = { ok: true; report: string; after: StageSet } | { ok: false; report: string };
export type Night = { saved: boolean; report: string; live: StageSet };
/** What the page asks the Postgres in the worker, and what it says back. */
export type Ask = { act: "rehearse"; sql: string } | { act: "restore" } | { act: "apply"; late: boolean };
/** How much of Postgres is downloaded, in bytes. */
export type Progress = { loaded: number; total: number };
export type Answer = { progress: Progress } | { ready: true } | { failed: string } | { rehearsal: Rehearsal } | { night: Night };

export const number = (value: number) => value.toLocaleString("en-US");
