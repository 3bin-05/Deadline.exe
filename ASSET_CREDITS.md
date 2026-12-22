# Deadline.exe — Asset Credits & Licenses

All runtime assets in **Deadline.exe** are locally bundled inside `public/assets/` with zero external runtime network dependencies.

## Original Programmatically Generated Assets (CC0 / MIT Project License)

All sprites, tilesets, portraits, UI icons, and synthesized sound effects/music loops are original works generated deterministically at build time by `scripts/generate-assets.mjs` for Deadline.exe:

- **Characters (`public/assets/characters/`):**
  - `player.png` — 4-directional idle and walk sprite sheet (32×32 frames), original pixel art.
  - `npc_arjun.png`, `npc_maya.png`, `npc_nair.png`, `npc_rahul.png`, `npc_manager.png` — 4-directional NPC sprite sheets, original pixel art.
- **Tilesets & Environments (`public/assets/tilesets/`):**
  - `interior_tiles.png` — 32×32 pixel-art tileset for Bedroom, Classroom, Library, and Cafeteria (wood floors, tiled floors, walls, beds, desks, laptops, bookshelves, blackboards, dining tables, food counters, windows).
  - `campus_tiles.png` — 32×32 pixel-art tileset for Kerala-inspired college courtyard (laterite walls, walkways, grass, coconut palms, gulmohar trees, benches, noticeboards, buildings).
- **Portraits (`public/assets/portraits/`):**
  - `portrait_player.png`, `portrait_arjun.png`, `portrait_maya.png`, `portrait_nair.png`, `portrait_rahul.png`, `portrait_manager.png` — 64×64 pixel-art dialogue portraits.
- **UI & Particles (`public/assets/ui/`):**
  - `rain_drop.png`, `sparkle.png`, `prompt_e.png`, `favicon.svg` — Original pixel-art UI and particle sprites.
- **Audio (`public/assets/audio/`):**
  - Synthesized WAV/WebAudio cues and ambient loops (`menu_bgm.wav`, `bedroom_ambience.wav`, `campus_ambience.wav`, `rain_ambience.wav`, `footstep.wav`, `interact.wav`, `notify.wav`, `bell.wav`, `warning.wav`, `complete.wav`, `transition.wav`) — Original procedural synthesis, zero third-party copyright encumbrances.

## Typography

- System monospace / geometric fallback stack and locally bundled pixel/monospace CSS styling (no external font CDN requests required at runtime).

## License

Original assets created for Deadline.exe are released under the **MIT License** alongside the repository source code.
