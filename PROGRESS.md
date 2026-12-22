# Deadline.exe — Development Progress

## Current Phase
**Phase 6 — NPC Behavior** (Starting)

## Completed
- **Phase 0 — Planning and Initialization** (committed `75d5ee2`)
- **Phase 1 — Playable Movement Prototype** (committed `49a3384`)
- **Phase 2 — Core Simulation** (committed `0bac7c4`)
- **Phase 3 — Tasks and Deadlines** (committed `b950304`)
- **Phase 4 — World Expansion** (committed `a021289`)
- **Phase 5 — Procedural Events and Storyline**
  - Implemented `SeededRandom` (`src/game/algorithms/seededRandom.ts`, Mulberry32) and `selectWeightedItem` (`src/game/algorithms/weightedSelection.ts`) with serializable RNG state.
  - Created 24 data-driven procedural events in `src/data/events.json` across Academic, Project, Personal/Monsoon, and Positive categories plus branching delayed chains (`evt_critical_bug` -> `evt_arjun_fix` / `evt_deploy_fail`).
  - Implemented `EventSystem` (`src/game/systems/EventSystem.ts`) enforcing preconditions, cooldowns, max occurrences, minimum spacing, Focus Mode filtering, and single-blocking-event invariants.
  - Built `EventModal` with speaker portraits, typewriter animation + click-to-skip, and `SmartphoneModal` (`F`) with Alerts, Schedule, Team delegation, and Focus Mode / Social feed.
  - Verified: `typecheck`, `lint`, `vitest` (15/15 passed), `build` (success), `test:e2e` (6/6 passed in Chromium in 15.7s, 0 errors).

## Remaining Work
- Phase 6: 5+ named NPCs, daily schedules, FSM, A* pathfinding with bounded cache, NPC dialogue & assistance.
- Phase 7: Enhanced lighting, rain particles, audio BGM/SFX cues, main menu & UI polish.
- Phase 8: Scoring polish, 6 endings, replayability, main menu difficulty & demo mode selector.
- Phase 9: Save/Continue persistence with Zod validation, asset optimization, caching, adaptive quality.
- Phase 10: Comprehensive unit & Playwright E2E tests, playthrough balancing.
- Phase 11–12: GitHub Actions CI, Vercel config, README, submission documentation.

## Test Results
- Unit: `15 passed (15)` (`smoke.test.ts`, `virtualInput.test.ts`, `simulationCore.test.ts`, `tasksAndScheduler.test.ts`, `eventEngine.test.ts`)
- E2E: `6 passed (6)` (`smoke.spec.ts`, `phase1-movement.spec.ts`, `phase2-simulation.spec.ts`, `phase3-tasks.spec.ts`, `phase4-world.spec.ts`, `phase5-events-phone.spec.ts`)

## Known Limitations
- NPCs currently appear in Campus/Interior scenes starting in Phase 6.
