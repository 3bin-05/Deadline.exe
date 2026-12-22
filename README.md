# Deadline.exe

**Everything is due. Time isn't unlimited.**

Built for **LARPATHON 2026**, **Deadline.exe** is a browser-playable 2D top-down pixel-art student survival RPG that turns the lived pressure of college deadlines, exams, group projects, attendance, money, and well-being into tangible spatial and temporal gameplay.

## Core Gameplay & Systems

- **5 Interconnected Pixel-Art Locations:** Student Bedroom, Kerala-inspired Campus Courtyard, Classroom Hall, Central Library, and Cafeteria (built with Tiled-compatible JSON maps and Phaser 3 Arcade Physics).
- **Deterministic Simulation & Productivity:** Integer-minute game clock (`1 real sec = 1 in-game min` exploration + activity time skips), atomic resource clamping (Energy, Focus, Stress, Hunger, Money ₹, Attendance), and efficiency scaling that penalizes sleep deprivation.
- **Tasks, Scheduler & Submissions:** Min-heap priority queue scheduler managing class schedules, approaching deadline warnings, overdue resolution, and explicit location-gated task submissions.
- **24 Seeded Procedural Events:** Mulberry32 PRNG + weighted selection driving context-aware academic, project, monsoon, and personal events with delayed follow-up chains.
- **5 Scheduled NPCs with A\* Pathfinding:** Arjun, Maya, Prof. Nair, Rahul, and the Cafeteria Manager follow hourly schedules and offer meaningful gameplay assistance.
- **6 Deterministic Endings & Modes:** 3-Day Story Campaign and 1-Day Demo Mode across Relaxed, Balanced, and Crunch difficulties.
- **Local Save & Accessibility:** Zod-validated `localStorage` Save/Continue with backup recovery, reduced motion/particles, high-contrast HUD, typewriter skip, volume/mute controls, and mobile touch joystick.

## Controls

| Key / Input            | Action                                                          |
| ---------------------- | --------------------------------------------------------------- |
| `W A S D` / Arrow Keys | Move (hold `Shift` to sprint)                                   |
| `E`                    | Interact with furniture, doors, noticeboard, and NPCs           |
| `F`                    | Open Smartphone (Alerts, Schedule, Team Delegation, Focus Mode) |
| `Tab`                  | Open Task Journal & Deadlines                                   |
| `Esc`                  | Pause / Resume / Back                                           |
| Mobile Touch           | Toggle on-screen virtual joystick and quick buttons             |

## Local Development

```bash
npm ci
npm run dev
```

### Scripts

- `npm run typecheck` — TypeScript strict mode check
- `npm run lint` — ESLint checks
- `npm run test` — Vitest unit test suite
- `npm run build` — Production build (`dist/`)
- `npm run test:e2e` — Playwright Chromium end-to-end gameplay tests
- `npm run assets:generate` — Regenerate local pixel-art PNGs & WAV audio
- `npm run assets:optimize` — Verify & update `public/assets/manifest.json`

## Static Deployment (Vercel)

Configured via `vercel.json`:

- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- Zero backend, API keys, or external runtime URLs required.

## Credits & License

All code and programmatically generated local pixel-art/audio assets are documented in [ASSET_CREDITS.md](ASSET_CREDITS.md).
