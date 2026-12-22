# Deadline.exe — Development Progress

## Current Phase
**Phase 8 — Endings and Replayability** (Starting)

## Completed
- **Phase 0–6** (committed through `acca905`)
- **Phase 7 — Visual and Audio Polish**
  - Implemented `WeatherEffectController` (`src/game/systems/WeatherSystem.ts`) with pooled monsoon rain particles and evening ambient sparkles respecting `reducedParticles` and `graphicsQuality`.
  - Implemented `audioManager` (`src/game/systems/AudioSystem.ts`) with non-overlapping scene BGM switching, SFX hooks for interactions/tasks/warnings/footsteps, and mute/volume persistence.
  - Added environmental storytelling in `BedroomScene` (pulsing laptop glow + task-dependent study desk paper clutter).
  - Built cinematic `MainMenu` (`src/components/menus/MainMenu.tsx`) with 3-Day/1-Day Demo & Difficulty selectors, Controls, and Credits, plus `SettingsModal` (`src/components/modals/SettingsModal.tsx`) for Audio, Graphics Quality, and Accessibility toggles.
  - Verified: `typecheck`, `lint`, `vitest` (18/18 passed), `build` (success), `test:e2e` (8/8 passed in Chromium in 27.5s, 0 errors).

## Remaining Work
- Phase 8: Difficulty-adjusted resource drains, comprehensive 6-ending unit coverage, deterministic ending replayability checks.
- Phase 9: Zod-validated versioned `localStorage` Save/Continue/Backup/Recovery (`saveSchema.ts`, `saveManager.ts`), settings persistence, adaptive quality hysteresis monitor.
- Phase 10: Full multi-strategy playthrough simulation tests & balancing, mobile viewport E2E test, rapid interaction/focus-loss checks.
- Phase 11–12: GitHub Actions CI, `vercel.json`, `README.md`, submission materials.

## Test Results
- Unit: `18 passed (18)` across 6 test files
- E2E: `8 passed (8)` across 8 browser test specs

## Known Limitations
- `Continue Saved Run` in MainMenu will connect to `localStorage` persistence in Phase 9.
