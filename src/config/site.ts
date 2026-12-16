/** Site-wide configuration and copy shared across sections. */

export const site = {
  name: "Xpansly",
  url: "https://xpansly.ai",
  privacyUrl: "https://radialpath.com/privacy-policy",
  title: "Xpansly | The GTM Operating System for B2B Growth",
  description:
    "Xpansly is the GTM Operating System for B2B growth. See every account and everyone in the buying committee in one system.",
} as const;

/** In-page anchors used by the nav. Section components use these ids. */
export const sectionIds = {
  hero: "top",
  problem: "the-problem",
  howItWorks: "how-it-works",
  seeItInAction: "see-it-in-action",
  mira: "meet-mira",
  outcome: "the-outcome",
  whoItsFor: "who-its-for",
  cta: "early-access",
} as const;

/**
 * CTA form fields.
 * "full"  = Name, Work email, Company, Role (as designed in Figma).
 * "email" = single work-email field (product principle for sign-up).
 * RP’s Xpansly form accepts work email only.
 */
export const ctaFormMode: "full" | "email" = "email";
