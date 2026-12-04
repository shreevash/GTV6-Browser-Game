# GTV6 — Aurelia Bay

An original, browser-first, third-person 3D coastal open-world driving and exploration game for desktop and Android browsers.

## Creative direction

GTV6 is an original single-player game about arriving in Aurelia Bay, discovering its districts, building a life, driving, racing, completing local jobs and taking part in community activities. It uses broad open-world genre lessons without copying protected characters, maps, missions, logos, UI, audio or assets from existing franchises.

The game is teen-suitable and non-graphic. Gameplay focuses on exploration, driving, delivery work, races, tourism, shops, garages, collectibles and environmental activities.

## World plan

The connected region is planned around seven original districts:

1. **Meridian Core** — civic centre, offices, hotels and central plaza.
2. **Sunline Coast** — beach promenade, pier, marina and coastal road.
3. **Lanternwick** — residential streets, parks and community spaces.
4. **Ironquay** — port, workshops, warehouses and freight routes.
5. **Cedar Rise** — hillside homes, shopping streets and scenic roads.
6. **Willowmere Reserve** — countryside, lake, forest edges and nature trails.
7. **Gullwing Gateway** — airport approaches and ferry connections.

The first playable slice begins with the Meridian Core boulevard and a route to Sunline Pier.

## First playable milestone

The initial foundation includes:
- React 19 + TypeScript + Vite + Three.js + React Three Fiber.
- A procedural coastal-city scene with façade windows rendered as instanced geometry, richer rooflines/tree canopies, curb edges, zebra crossings, street furniture, waterfront and a pier landmark.
- An original starter coupe and third-person chase camera.
- Smooth acceleration, speed-sensitive steering, braking, explicit reverse and automatic gear indication.
- Keyboard driving and a mobile steering/pedal control layout.
- A first-drive objective and responsive HUD.
- Basic vehicle collision against the current building footprints and a shoreline barrier with a pier access opening.
- Unit tests for vehicle handling, car/building collision, shoreline access, on-foot movement, jumping and vehicle interaction, run by GitHub Actions.
- On-foot exploration foundation: a more detailed procedural player blockout with layered jacket/shirt, trousers, shoes, simple facial details and animated arm/leg gait; walk/run/jump, building and shore collision, mobile movement pad, two-axis drag-to-look camera (horizontal and vertical view adjustment) and parked-car enter/exit.
- Versioned local browser save for credits and completed first-drive mission; the first-drive objective awards 250 in-game credits once.
- Four ambient boulevard traffic vehicles with two-way lane flow, same-lane following, proximity slowdowns and stop response on contact; three timed intersections now show opposing red/amber/green signal heads, painted lane-specific stop bars and traffic that stops before red lights.
- A five-activity data-driven city objective chain with destination beacons, distance progress and one-time credit rewards.
- A compact live minimap with your heading, city roads/waterfront and next-objective marker.
- Production vendor chunking uses Vite/Rolldown code-splitting groups. A lightweight start screen delays loading the 3D game module until the player enters Aurelia Bay.
- PC and Phone graphics presets plus manual render-scale, dynamic-shadow and shadow-resolution controls are available and saved locally.

This is an early driving and on-foot exploration slice, not a claim that the full open world is complete. The environment is still a procedural vertical-slice blockout and does not yet use final scanned/CC0 GLB assets. The current player is a temporary procedural blockout rather than final realistic character art or a finished animation rig. Versioned local saves retain credits, completed missions, the last vehicle/player position and the last gameplay mode; the latest active position is checkpointed when the tab is hidden or the page is closed. Browser smoke tests exercise boot, graphics settings, minimap and parked-car enter/exit in Chromium. Garage contents, owned vehicles, passenger missions and the five-chapter original story remain unfinished. Traffic is a lightweight boulevard prototype; signalised stop bars are in place, while full junction routing and pedestrians remain unfinished. Bundle splitting and lazy start-screen loading are verified by the production build, but real Android cold-load and frame-time measurements are still required. Phone preset lowers render scale and disables dynamic shadows/anti-aliasing by default. Collision currently uses simplified rectangular building footprints; it is a gameplay boundary system, not final physics or detailed mesh collision.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Quality checks (including Chromium browser smoke tests):

```bash
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

## Deployment

A GitHub Pages workflow is included. Enable **Settings → Pages → Build and deployment → GitHub Actions** if the repository has not yet been configured for Pages.

## Asset policy

Free assets only. Every external asset must have an individually verified licence and provenance entry in `ASSET_REGISTER.csv`. Approved candidate sources and intake rules are documented in `docs/ASSET_POLICY.md`.

## Project principles

- Keep per-frame simulation out of React state.
- Prefer instancing, LOD, pooling and world-cell streaming for mobile performance.
- Keep asset provenance and licence evidence.
- Never report a build, browser test, deployment or physical-device test as successful unless it actually ran and its result was inspected.

## Licence

Original project source code is MIT-licensed. Third-party packages and future assets retain their own licences; see `THIRD_PARTY_NOTICES.md`.
