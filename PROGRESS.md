# Deadline.exe — Development Progress

## Current Phase
**Phase 11 & 12 — Deployment & Hackathon Submission Preparation** (Starting)

## Completed
- **Phase 0–9** (committed through `fcb381d`)
- **Phase 10 — Testing and Balancing**
  - Fixed early-arrival lecture attendance overlap in `gameStore.ts` so arriving slightly before scheduled class start still marks attendance cleanly.
  - Added `tests/unit/playthroughBalance.test.ts` validating balanced 3-day strategy (`score >= 75`), sleep-deprived efficiency collapse, zero-money soft-lock immunity via free cafeteria recovery, and rest-heavy deadline misses.
  - Added `tests/e2e/phase10-mobile-and-full-run.spec.ts` verifying mobile landscape viewport (`844x390`), on-screen touch controls, full 1-Day Demo completion through EndGame scorecard, and Play Again reset.
  - Verified: `typecheck`, `lint`, `vitest` (26/26 passed), `build` (success), `test:e2e` (10/10 passed in Chromium in 36.9s, 0 console/network errors).

## Remaining Work
- Phase 11 & 12: Add `vercel.json` (static Vite SPA + smart caching headers), `.github/workflows/ci.yml`, `README.md`, and `SUBMISSION.md` (demo script + Devpost description + verified build checks).

## Test Results
- Unit: `26 passed (26)` across 9 test files
- E2E: `10 passed (10)` across 10 browser test specs

## Known Limitations
- Public GitHub repository push & Vercel URL verification require user's GitHub/Vercel credentials outside local workspace.
