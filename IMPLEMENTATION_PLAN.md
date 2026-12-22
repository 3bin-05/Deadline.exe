# Deadline.exe — Implementation Plan

**Tagline:** Everything is due. Time isn't unlimited.

## 1. Architecture Overview

Deadline.exe separates deterministic simulation from rendering and presentation:

1. **Simulation & Store Layer (`src/simulation/`, `src/game/systems/`, `src/game/algorithms/`, `src/store/`)**
   - Single authoritative state stored in a Zustand vanilla store (`useGameStore` / `gameStore`) validated by Zod schemas (`src/schemas/`).
   - Pure, deterministic functions for productivity calculation, time advancement, resource clamping, task urgency scoring, seeded PRNG (Mulberry32), weighted event selection, min-heap priority queue scheduler, A* pathfinding, and ending evaluation.
   - Zero dependency on React components or Phaser rendering objects.
   - Emits typed events across an event bridge (`src/game/bridge/eventBus.ts`) so Phaser scenes and React UI stay synchronized without per-frame React re-renders.

2. **Phaser 3 Game Layer (`src/game/`)**
   - Logical resolution: `960x540` with `Phaser.Scale.FIT` (`AUTO` renderer: WebGL with Canvas fallback), `pixelArt: true`, `roundPixels: true`.
   - Arcade Physics with zero gravity, foot-level collision hitboxes, normalized diagonal movement, and Y-sorted depth rendering.
   - Interconnected scenes:
     - `BootScene` -> `PreloadScene` (lazy/chunked asset loading + retry UI)
     - `BedroomScene` (starting location, bed, desk, laptop, bookshelf, door, phone)
     - `CampusScene` (outdoor Kerala-inspired Indian college campus hub, noticeboard, trees, walkways, rain, NPCs, building entrances)
     - `ClassroomScene` (lectures, note-taking, assignment submission, final exam, Prof. Nair)
     - `LibraryScene` (deep study, research, borrow notes, quiet focus, librarian)
     - `CafeteriaScene` (meals, hunger/energy recovery, socializing, Rahul/Cafeteria Manager)
   - Scene shutdown hooks clean up all listeners, timers, and pooled particles.

3. **React UI Overlay Layer (`src/components/`, `src/app/`)**
   - Compact game-native HUD (subscribes selectively to Zustand primitives: day, clock, energy, focus, stress, hunger, money, next deadline, location).
   - Animated pixel-art main menu, pause menu, task journal (`Tab`), smartphone interface (`F`), dialogue & event choice modal with typewriter text, settings & accessibility panel, end-game scorecard, and mobile touch controls (virtual joystick + action buttons).
   - React Error Boundary + Phaser initialization recovery screen.

4. **Asset & Build Pipeline (`scripts/`, `public/assets/`)**
   - Programmatic build-time pixel-art & audio generator (`scripts/generate-assets.mjs`) using `sharp` and raw PNG/WAV encoding so every sprite, tileset, portrait, and sound effect is original, local, crisp pixel-art with zero placeholder rectangles and zero external runtime URLs.
   - Build-time asset verification & manifest generation (`scripts/optimize-assets.mjs`).

## 2. File Structure

```text
d:\Deadline\
├── public/
│   ├── assets/
│   │   ├── characters/
│   │   ├── tilesets/
│   │   ├── maps/
│   │   ├── portraits/
│   │   ├── audio/
│   │   └── ui/
│   └── favicon.svg
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── GameContainer.tsx
│   ├── game/
│   │   ├── config/
│   │   ├── scenes/
│   │   ├── entities/
│   │   ├── systems/
│   │   ├── algorithms/
│   │   └── bridge/
│   ├── simulation/
│   ├── data/
│   ├── store/
│   ├── persistence/
│   ├── schemas/
│   ├── components/
│   ├── hooks/
│   ├── types/
│   ├── utils/
│   └── styles/
├── scripts/
├── tests/
│   ├── unit/
│   └── e2e/
├── .github/workflows/
├── GAME_DESIGN.md
├── IMPLEMENTATION_PLAN.md
├── PROGRESS.md
├── ASSET_CREDITS.md
├── README.md
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vercel.json
```

## 3. Minimum Playable Game Scope (P0)

Before adding optional polish or P2 extras, the P0 milestone guarantees:

- Browser-playable game with crisp pixel art, keyboard + touch movement, and foot-level collision.
- Interconnected Bedroom and Campus/Classroom/Library/Cafeteria environments with entrances/exits.
- Deterministic game clock (1 real sec = 1 in-game min exploration; activities skip time cleanly).
- Authoritative resources: Energy, Focus, Stress, Hunger, Money, Attendance, Academic Prep, Project Progress, Assignment Progress.
- Data-driven tasks with explicit submission mechanics and overdue resolution.
- Context-aware seeded procedural event engine with >= 20 multi-choice events and delayed consequences.
- 3-day campaign (plus 1-day demo mode) with balanced endings and deterministic scoring.
- Static Vercel-compatible build with zero backend dependencies.

## 4. Phased Delivery & Acceptance Criteria

- **Phase 0:** Docs, Vite+React+TS+Tailwind+Phaser+Zustand+Zod+Vitest+Playwright+ESLint+Prettier setup, Phaser canvas renders cleanly, tests pass.
- **Phase 1:** Bedroom scene, 4-dir player sprites, WASD/Arrows/Sprint/Touch joystick, collision, camera follow, interactable prompts.
- **Phase 2:** Clock, resources, activity engine, productivity formula, HUD, bed/desk/laptop activities.
- **Phase 3:** Task engine, priority-queue scheduler, submission flow, task journal, 1-day playable campaign.
- **Phase 4:** Campus, Classroom, Library, Cafeteria scenes, transitions, attendance, food, library study.
- **Phase 5:** Seeded PRNG, weighted event selection, 24+ events, branching chains, 3-day campaign.
- **Phase 6:** 5+ named NPCs, FSM schedules, dialogue system, waypoint/A* navigation, teammate help.
- **Phase 7:** Cohesive generated pixel-art tilesets, portraits, day-night lighting, rain particles, WebAudio/SFX/BGM, polished UI.
- **Phase 8:** Scoring weights, 6 endings, decision summary, best score, difficulty/1-day demo mode, restart.
- **Phase 9:** Versioned localStorage save/continue/recovery, asset caching, lazy loading, adaptive quality presets, memory cleanup.
- **Phase 10:** Comprehensive Vitest unit suite + Playwright E2E suite + multi-strategy balance verification.
- **Phase 11 & 12:** GitHub Actions CI, `vercel.json`, README, asset credits, submission materials.
