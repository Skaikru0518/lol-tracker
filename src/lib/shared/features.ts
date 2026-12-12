// Off while Riot reviews the production key: both read like an unofficial rank, which Riot policy rules out
export const SHOW_SKILL_ESTIMATES = false;

// Climb readiness shows only a 0–100 score and divisions against your own rank, never a tier
export const SHOW_CLIMB_READINESS = true;

// On in production by the owner's call, before OP.GG has answered about the nightly run and server-side cache
export const SHOW_BUILDS = true || process.env.NODE_ENV !== "production";
