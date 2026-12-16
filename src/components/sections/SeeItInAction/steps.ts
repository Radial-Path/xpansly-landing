/**
 * See it in action (Figma 967:4698, "Landing page/See it in action", Step x Phase variants).
 * Screens are 1200 x 750 design px (sources 2400 x 1500). `focus` is the area Mira's ring
 * frames, [x, y, w, h] in screen px; `zoom` is the scale the screen settles at.
 */

export type WalkthroughStep = {
  n: string;
  title: string;
  body: string;
  alt: string;
  focus: readonly [x: number, y: number, w: number, h: number];
  zoom: number;
};

export const SCREEN_W = 1200;
export const SCREEN_H = 750;
/** Ring padding around the scaled focus area (Figma: ring is 12px outside the focus box). */
export const RING_PAD = 12;
/** Step length in ms. The active tab's bar fills over this time. */
export const STEP_MS = 6000;

export const steps: readonly WalkthroughStep[] = [
  {
    n: "01",
    title: "See what needs you",
    body: "Mira sorts the morning: bounced emails, accounts showing intent and Paths waiting for approval.",
    alt: "Xpansly Command screen for Sam: a Needs you list with a bounced email to Lumen Freight, a signal that Carrow Analytics read the security pages, and a Path waiting for approval",
    focus: [410, 385, 545, 185],
    zoom: 1.38,
  },
  {
    n: "02",
    title: "Every account, every committee",
    body: "See who is engaged in each buying committee, who is missing, and Mira's read on fit and timing.",
    alt: "Xpansly Accounts table with committee coverage for each account, and a Halcyon Ports panel where Mira reads it as a fit but too early, with 1 of 3 committee roles held",
    focus: [946, 193, 244, 107],
    zoom: 1.6,
  },
  {
    n: "03",
    title: "Move the whole committee",
    body: "One Path runs a sequence for each role, so the Champion, Economic Buyer and Security Evaluator each hear the right thing at the right time.",
    alt: "Xpansly Path canvas splitting into Champion, Economic Buyer and Security Evaluator branches, each with its own sequence",
    focus: [66, 198, 686, 168],
    zoom: 1.47,
  },
  {
    n: "04",
    title: "Every channel, timed",
    body: "LinkedIn invitations, messages and email in one sequence, sent in each person's working hours and stopped by any reply.",
    alt: "Xpansly sequence editor with a LinkedIn invitation, a wait for accept, a LinkedIn message and an email, each timed in the recipient's working hours",
    focus: [205, 170, 614, 227],
    zoom: 1.32,
  },
  {
    n: "05",
    title: "Nothing sends until you approve",
    body: "Every Path, Brain change and LinkedIn sender is approved by an Admin, version by version.",
    alt: "Xpansly Approvals queue with ICP and committee roles v1 open for an Admin to approve, request changes or reject",
    focus: [596, 146, 590, 590],
    zoom: 1.2,
  },
  {
    n: "06",
    title: "See your market reach",
    body: "Horizon tracks your reach across the market, sector by sector, against the target you set.",
    alt: "Xpansly Horizon market view showing how much of the serviceable market has been reached, from accounts in Xpansly to deals moved after a Path",
    focus: [700, 169, 462, 209],
    zoom: 1.6,
  },
];

/**
 * Zoom geometry for one step, as fractions of the screen, so it scales with the frame.
 * With scale k and focus centre (cx, cy): translate = (600 - cx*k, 375 - cy*k) design px.
 */
export function stepGeometry({ focus: [x, y, w, h], zoom: k }: WalkthroughStep) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(4)}%`;
  return {
    /** translate() percentages resolve against the layer, which is the screen's size. */
    tx: pct(SCREEN_W / 2 - cx * k, SCREEN_W),
    ty: pct(SCREEN_H / 2 - cy * k, SCREEN_H),
    k: String(k),
    /** Ring once zoomed: centred, focus size times k plus padding. */
    ringW: pct(w * k + 2 * RING_PAD, SCREEN_W),
    ringH: pct(h * k + 2 * RING_PAD, SCREEN_H),
    /** Ring without zoom (reduced motion): over the focus area itself. */
    staticL: pct(x - RING_PAD, SCREEN_W),
    staticT: pct(y - RING_PAD, SCREEN_H),
    staticW: pct(w + 2 * RING_PAD, SCREEN_W),
    staticH: pct(h + 2 * RING_PAD, SCREEN_H),
  };
}
