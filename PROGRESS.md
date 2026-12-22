# Deadline.exe — Development Progress

## Current Phase
**Phase 5 — Procedural Events and Storyline** (Starting)

## Completed
- **Phase 0 — Planning and Initialization** (committed `75d5ee2`)
- **Phase 1 — Playable Movement Prototype** (committed `49a3384`)
- **Phase 2 — Core Simulation** (committed `0bac7c4`)
- **Phase 3 — Tasks and Deadlines** (committed `b950304`)
- **Phase 4 — World Expansion**
  - Expanded `scripts/generate-maps.mjs` with Tiled JSON maps for `campus.json`, `classroom.json`, `library.json`, and `cafeteria.json` (total 32 local assets, 756.7 KB).
  - Implemented `BaseRoomScene` (`src/game/scenes/BaseRoomScene.ts`) with shared spawn points, collisions, camera transitions, day/night ambient lighting overlays, and clean `SHUTDOWN` disposal.
  - Built interconnected `CampusScene`, `ClassroomScene`, `LibraryScene`, and `CafeteriaScene` with building entrances/exits, 20m hostel-campus commute, lectures, exam/assignment podium, deep study, meals (including free water/biscuit fallback), and noticeboard.
  - Verified: `typecheck`, `lint`, `vitest` (11/11 passed), `build` (success), `test:e2e` (5/5 passed in Chromium in 13.4s, 0 errors/0 failed requests).

## Remaining Work
- Phase 5: Seeded PRNG (Mulberry32), weighted procedural event engine (24+ events), preconditions, cooldowns, branching chains, delayed consequences, Smartphone UI (`F`), 3-day storyline.
- Phase 6: 5+ named NPCs, schedules, dialogue, pathfinding.
- Phase 7: Enhanced lighting, weather/rain particles, audio BGM/SFX cues, main menu & dialogue polish.
- Phase 8: Scoring polish, 6 endings, replayability, difficulty & demo modes.
- Phase 9: Save/Continue persistence, asset optimization, caching, adaptive quality.
- Phase 10: Comprehensive unit & Playwright E2E tests, playthrough balancing.
- Phase 11–12: GitHub Actions CI, Vercel config, README, submission documentation.

## Test Results
- Unit: `11 passed (11)` (`smoke.test.ts`, `virtualInput.test.ts`, `simulationCore.test.ts`, `tasksAndScheduler.test.ts`)
- E2E: `5 passed (5)` (`smoke.spec.ts`, `phase1-movement.spec.ts`, `phase2-simulation.spec.ts`, `phase3-tasks.spec.ts`, `phase4-world.spec.ts`)

## Known Limitations
- NPCs and procedural story events are added in Phases 5–6.
