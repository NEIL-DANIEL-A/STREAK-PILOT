import { BADGE_CHECKED_AT, BADGE_SOURCE_URL, BADGE_TEMPLATE_ID, badgeRules } from "./badges";
import type { ChallengeRule } from "./types";

export interface ChallengeTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  sourceUrl: string;
  version: string;
  verificationStatus: "verified" | "requires_user_verification";
  lastVerifiedAt: string;
  defaultTimezone: string;
  /** The programme dictates the reset clock, so the user's timezone must not replace it. */
  fixedTimezone?: boolean;
  rules: Omit<ChallengeRule, "id" | "challengeId" | "startDate">[];
}

/** Data-driven challenge templates. */
export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  {
    id: BADGE_TEMPLATE_ID,
    name: "AWS Builder Center Student Rewards",
    description:
      "All 21 Builder Center badges with the 7, 14 and 21 badge rewards. One check-in counts toward every badge it applies to. Some requirements are unconfirmed and marked as such.",
    category: "Community & Cloud",
    sourceUrl: BADGE_SOURCE_URL,
    version: "2026.12",
    verificationStatus: "requires_user_verification",
    lastVerifiedAt: BADGE_CHECKED_AT,
    defaultTimezone: "UTC",
    fixedTimezone: true,
    rules: badgeRules(),
  },
];
