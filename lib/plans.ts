export const PRO_SALES_OPEN = true;

/** The release promise, shown on the pricing page, the home page and the unlock dialog. */
export const PRO_RELEASES = "New components every day";

export const TEAM = {
  defaultSeats: 10,
  maxSeats: 25,
  minSeats: 2,
  seatEnv: "DODO_PRODUCT_PRO_TEAM_SEAT",
  seatPrice: 30,
} as const;

export const isTeamSeatCount = (value: unknown): value is number =>
  Number.isInteger(value) &&
  (value as number) >= TEAM.minSeats &&
  (value as number) <= TEAM.maxSeats;

export const teamPrice = (seats: number) => TEAM.seatPrice * seats;

export const formatUsd = (dollars: number) =>
  `$${dollars.toLocaleString("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2,
  })}`;
const TEAM_DEFAULT_PRICE = formatUsd(teamPrice(TEAM.defaultSeats));

export const PLANS = [
  {
    env: "DODO_PRODUCT_PRO_ANNUAL",
    interval: "/ year",
    kind: "subscription",
    name: "Pro",
    note: "Per year. Cancel anytime.",
    price: "$30",
    slug: "annual",
  },
  {
    env: "DODO_PRODUCT_PRO_LIFETIME",
    interval: "once",
    kind: "one_time",
    name: "Lifetime",
    note: "One-time payment. No renewal.",
    price: "$40",
    slug: "lifetime",
  },
  {
    env: TEAM.seatEnv,
    interval: "once",
    kind: "one_time",
    name: "Team",
    note: "One-time payment. No renewal.",
    price: TEAM_DEFAULT_PRICE,
    slug: "team",
  },
] as const;
export type Plan = (typeof PLANS)[number];
export type PlanSlug = Plan["slug"];

export const findPlan = (slug: unknown) =>
  PLANS.find((plan) => plan.slug === slug);
