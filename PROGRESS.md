# Deadline.exe — Development Progress

## Current Phase
**Phase 3 — Tasks and Deadlines** (Starting)

## Completed
- **Phase 0 — Planning and Initialization** (committed `75d5ee2`)
- **Phase 1 — Playable Movement Prototype** (committed `49a3384`)
- **Phase 2 — Core Simulation**
  - Implemented deterministic `TimeSystem` (`src/game/systems/TimeSystem.ts`) storing integer campaign minutes with weekday/12h clock/period derivations and `ClockTicker` (`src/game/systems/ClockTicker.ts`) clamping deltas and pausing on hidden tab/menus.
  - Implemented `productivity.ts` (`src/simulation/productivity.ts`) with energy, focus, stress, and hunger multipliers clamped to `[0.2, 1.0]`.
  - Implemented atomic `ResourceSystem` (`src/game/systems/ResourceSystem.ts`) with strict bounds clamping, insufficient-funds prevention, and passive hunger/focus drains.
  - Implemented data-driven `ActivitySystem` (`src/game/systems/ActivitySystem.ts`) & `src/data/activities.json` with preview, efficiency scaling, cooldowns, and single-step time advancement.
  - Built `GameplayHud`, `ActivityModal`, and `PauseMenu` connected to Bed, Study Desk, Laptop, and Bookshelf in `BedroomScene`.
  - Verified: `typecheck`, `lint`, `vitest` (7/7 passed), `build`, and `test:e2e` (3/3 passed in Chromium with 0 errors).

## Remaining Work
- Phase 3: Min-heap scheduler, task engine, explicit submissions, Task Journal (`Tab`), 1-day playable campaign.
- Phase 4: Campus, Classroom, Library, Cafeteria scenes & transitions.
- Phase 5: Seeded PRNG, weighted procedural event engine (24+ events), 3-day campaign.
- Phase 6: 5+ named NPCs, schedules, dialogue, pathfinding.
- Phase 7: Enhanced lighting, day-night cycle, rain, audio, UI polish.
- Phase 8: Scoring, 6 endings, replayability, difficulty & demo modes.
- Phase 9: Save/Continue persistence, asset optimization, caching, adaptive quality.
- Phase 10: Comprehensive unit & Playwright E2E tests, playthrough balancing.
- Phase 11–12: GitHub Actions CI, Vercel config, README, submission documentation.

## Test Results
- Unit: `7 passed (7)` (`smoke.test.ts`, `virtualInput.test.ts`, `simulationCore.test.ts`)
- E2E: `3 passed (3)` (`smoke.spec.ts`, `phase1-movement.spec.ts`, `phase2-simulation.spec.ts`)

## Known Limitations
- Campus/Classroom/Library/Cafeteria scenes and task submissions open in Phases 3–4.
