# Deadline.exe — Development Progress

## Current Phase
**Phase 7 — Visual and Audio Polish** (Starting)

## Completed
- **Phase 0 — Planning and Initialization** (committed `75d5ee2`)
- **Phase 1 — Playable Movement Prototype** (committed `49a3384`)
- **Phase 2 — Core Simulation** (committed `0bac7c4`)
- **Phase 3 — Tasks and Deadlines** (committed `b950304`)
- **Phase 4 — World Expansion** (committed `a021289`)
- **Phase 5 — Procedural Events and Storyline** (committed `b2f375f`)
- **Phase 6 — NPC Behavior**
  - Implemented 4-directional A* pathfinding (`src/game/algorithms/pathfinding.ts`) with Manhattan distance heuristic, bounded 128-entry LRU cache, and map-version invalidation.
  - Added 5 named NPCs (`arjun`, `maya`, `nair`, `rahul`, `manager`) with hourly schedules and FSM states in `src/data/npcSchedules.json` and `src/game/systems/NPCSystem.ts`.
  - Built `NPC` Phaser sprite entity (`src/game/entities/NPC.ts`) with 4-dir animations, name tags, collision bodies, and dynamic position tracking in `InteractableManager`.
  - Built `DialogueModal` (`src/components/modals/DialogueModal.tsx`) with character portraits, rapport tracking, and meaningful gameplay assistance options.
  - Verified: `typecheck`, `lint`, `vitest` (18/18 passed), `build` (success), `test:e2e` (7/7 passed in Chromium in 22.8s, 0 errors).

## Remaining Work
- Phase 7: Rain/monsoon particle pool, audio BGM/SFX manager (no duplicate overlapping tracks), environmental storytelling (deadline papers/laptop glow), Main Menu, Settings/Accessibility modal.
- Phase 8: Endings & replayability polish (difficulty scaling, 1-day demo vs 3-day campaign from Main Menu, Credits & How to Play).
- Phase 9: Save/Continue localStorage persistence with Zod schema validation + backup recovery, adaptive quality scaling.
- Phase 10: Comprehensive multi-strategy playthrough balancing & full unit/E2E verification.
- Phase 11–12: GitHub Actions CI, Vercel config, README, submission documentation.

## Test Results
- Unit: `18 passed (18)` across 6 test files
- E2E: `7 passed (7)` across 7 browser test specs

## Known Limitations
- Main Menu & Save/Continue screen are added in Phases 7–9 (game currently boots directly into Day 1 gameplay).
