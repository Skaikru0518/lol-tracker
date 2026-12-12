// Off while Riot reviews the production key: both read like an unofficial rank, which Riot policy rules out
export const SHOW_SKILL_ESTIMATES = false;

// Climb readiness shows only a 0–100 score and divisions against your own rank, never a tier
export const SHOW_CLIMB_READINESS = true;

// Off in production until OP.GG allows a nightly run and a server-side cache of its MCP data.
// Turning it on also needs a new POLICY_UPDATED date, and a new date on the 2026-12-11 changelog entry, which then shows its builds part
export const SHOW_BUILDS = true || process.env.NODE_ENV !== "production";
