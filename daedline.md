Deadline.exe — Game development master plan
Tagline: Everything is due. Time isn't unlimited.

Deadline.exe should be a browser-based, single-player, 2D student survival RPG that combines time management, resource management, exploration, procedural events and meaningful decision-making.

The player experiences the life of a college student who must balance academics, personal projects, attendance, examinations, friendships, finances and physical well-being. Every decision affects the player's future, and unexpected events constantly disrupt their plans.

I would take inspiration from the environmental interaction of Stardew Valley, the resource management of The Sims and the consequence-driven gameplay of Papers, Please, while giving Deadline.exe its own identity.

The important distinction is that this should feel like an actual indie game, not a productivity dashboard disguised as a game.

1. Visual direction

16

Visual inspiration for environment design, lighting and graphical quality. These are references, not generated Deadline.exe assets.The visual direction should include:

- Detailed 2D top-down pixel-art environments.
- Animated player character with directional movement.
- Dynamic morning, afternoon, evening and nighttime lighting.
- Rain, environmental particles and weather effects.
- Interactive furniture, computers, beds and other objects.
- NPCs with dialogue and individual schedules.
- Smooth camera movement and scene transitions.
- Ambient background music and contextual sound effects.
- A minimal, game-native HUD rather than conventional website components.
  The player should be able to physically walk around their bedroom, college, library, cafeteria and other accessible locations.

2. Game world
   Explorable world Time-based activities NPC interactions

Proposed world layout. Each building leads to a separate interactive interior scene.Location Activities
Bedroom Sleep, study, coding, assignments, check phone
College Attend classes, take examinations, submit assignments
Library Study efficiently, borrow notes, group study
Cafeteria Eat, recover energy, interact with friends
Campus courtyard Relax, socialize, participate in events
Computer lab Complete practicals, debug projects
Bus stop Commute, encounter transport delays
Shop Purchase food and other essentials
For the first playable release, prioritize the bedroom, college, library and cafeteria. Additional locations can be added without redesigning the core game engine. 3. Complete technology stack
The entire game should run on the client side. This eliminates server cold starts, API latency, database expenses and authentication issues.
Category Technology Purpose
Game engine Phaser 3.x Core 2D game engine
Rendering WebGL / Canvas Hardware-accelerated graphics and fallback
Frontend React Main menu, settings and overlays
Build tool Vite Development and production bundling
Language TypeScript Type-safe game logic
Styling Tailwind CSS Responsive interface
Physics Phaser Arcade Physics Movement and collision detection
Map editor Tiled Tile-based environment design
Pixel art editor LibreSprite / Aseprite Sprites and environmental assets
Animation Phaser Animation Manager Character and object animations
State management Zustand Shared game state
Audio Phaser Sound Manager Music and sound effects
Data validation Zod Save-file and game-data validation
Random generation Seeded PRNG Reproducible procedural events
Pathfinding A* algorithm NPC movement
Event scheduling Priority queue Time-based events
Asset optimization Sharp Build-time image optimization
Runtime caching Phaser Cache Manager Reusing loaded assets
Browser storage localStorage Settings and saved progress
Advanced storage IndexedDB via Dexie.js Optional replay history
Offline support Workbox / Vite PWA Optional offline gameplay
Unit testing Vitest Game logic verification
Browser testing Playwright End-to-end gameplay testing
Code quality ESLint + Prettier Consistent and maintainable code
CI/CD GitHub Actions Automated build and testing
Hosting Vercel Public browser-playable deployment
I'm deliberately recommending a pinned Phaser 3.x release instead of automatically adopting the newest major version, to reduce compatibility risks during the hackathon.

Phaser provides built-in texture sharing, sprite animations, tilemaps, collision detection and asset caching, so you do not need separate libraries for each of those features.
Phaser+2

Vite also supports generating a static production build that can be directly deployed to Vercel.
Vercel+1

4. Game architecture
5. Gameplay simulation and algorithms
   These are the systems that will make Deadline.exe more than a basic movement game.
   Algorithm Implementation
   Seeded random generation Mulberry32 or equivalent
   Weighted random selection Context-aware story events
   A* pathfinding NPC navigation through maps
   Manhattan distance A* heuristic for four-directional grids
   Finite state machines Player and NPC behavior
   Min-heap priority queue Scheduled classes and deadlines
   Spatial hashing Nearby interactable detection when needed
   Fixed timestep Consistent simulation updates
   Object pooling Reuse particles and temporary objects
   Camera frustum culling Render only visible map regions
   Texture atlas batching Reduce rendering overhead
   Dirty-state tracking Update HUD only when values change
   Debounced persistence Prevent excessive storage writes
   Adaptive quality scaling Maintain performance on weaker devices
   Deadline urgency scoring Prioritize upcoming responsibilities
   Dynamic difficulty adjustment Balance future event intensity
   Proposed game clock
   Game duration calculator
   Adjust the time compression to determine how long a complete playthrough lasts.Real seconds per in-game hour2 seconds — Fast arcade mode
   5 seconds — Hackathon demo mode
   10 seconds — Standard mode
   20 seconds — Extended mode

Story duration1 day3 days7 days

Continuous clock duration2m 24s

In-game hours72h

Actual gameplay duration varies because activities advance time directly and dialogue pauses the clock.
For the actual implementation, I recommend a slower exploration clock combined with activity-based time skipping. This gives players enough time to explore without punishing them simply for walking around.
