# Deadline.exe — Development Progress

## Current Phase
**Phase 2 — Core Simulation** (Starting)

## Completed
- **Phase 0 — Planning and Initialization** (committed `75d5ee2`)
- **Phase 1 — Playable Movement Prototype**
  - Built programmatic pixel-art & audio asset generator (`scripts/generate-assets.mjs`) and asset manifest verifier (`scripts/optimize-assets.mjs`), generating 28 local assets (718.1 KB total).
  - Created Tiled-compatible JSON map generator (`scripts/generate-maps.mjs`) and `public/assets/maps/bedroom.json`.
  - Implemented `PreloadScene` with progress bar and error-retry support.
  - Implemented `Player` entity (`src/game/entities/Player.ts`) with 4-directional idle/walk animations, normalized diagonal movement, Shift sprinting, foot-level Arcade Physics hitboxes, Y-depth sorting, and window-blur input clearing.
  - Implemented `InteractableManager` (`src/game/entities/Interactable.ts`) with proximity detection, floating `[E]` world indicator, and `TouchControls` (`src/components/controls/TouchControls.tsx`) with virtual joystick.
  - Verified: `typecheck`, `lint`, `vitest` (3/3 passed), `build` (success), `test:e2e` (2/2 passed in Chromium, 0 console/network errors).

## Remaining Work
- Phase 2: Clock, resources, activity engine, productivity calculation, HUD, bed/desk/laptop activities.
- Phase 3: Task engine, priority queue scheduler, submission flow, 1-day demo campaign.
- Phase 4: Campus, Classroom, Library, Cafeteria scenes & transitions.
- Phase 5: Seeded PRNG, weighted procedural event engine (24+ events), 3-day campaign.
- Phase 6: 5+ named NPCs, schedules, dialogue, pathfinding.
- Phase 7: Enhanced lighting, day-night cycle, rain, audio, UI polish.
- Phase 8: Scoring, 6 endings, replayability, difficulty & demo modes.
- Phase 9: Save/Continue persistence, asset optimization, caching, adaptive quality.
- Phase 10: Comprehensive unit & Playwright E2E tests, playthrough balancing.
- Phase 11–12: GitHub Actions CI, Vercel config, README, submission documentation.

## Test Results
- Unit: `3 passed (3)` (`smoke.test.ts`, `virtualInput.test.ts`)
- E2E: `2 passed (2)` (`smoke.spec.ts`, `phase1-movement.spec.ts`)

## Known Limitations
- Bedroom interactions currently show placeholder status banners until Phase 2 activity engine is connected.
