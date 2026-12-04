# GTV6 Production Roadmap

Status labels: Planned, In progress, Implemented, Automated checks passed, Device verified, Accepted.

## M0 — Repository foundation
- [x] React/TypeScript/Vite/R3F foundation
- [x] Project licence and third-party notice register
- [x] CI workflow for typecheck, unit tests and production build
- [x] GitHub Pages deployment workflow
- [ ] Confirm first CI run and deployment settings

## M1 — Driving vertical slice
- [x] Procedural starter coastal boulevard, buildings, trees, water and pier landmark
- [x] Starter coupe model and chase camera
- [x] Smooth acceleration, brake, reverse and automatic gear model
- [x] Desktop keyboard and touch steering/pedal HUD
- [x] First-drive objective
- [x] Unit tests for drive logic
- [x] Chromium Playwright smoke tests for boot, graphics, minimap and enter/exit flow
- [ ] Tune handling against repeatable test route

## M2 — Player exploration
- [x] On-foot controller, third-person follow camera and jump
- [x] Independent on-foot touch movement pad and drag-to-look zone
- [x] Enter/exit parked vehicle with safe-side placement and proximity check
- [x] Temporary procedural player blockout with basic walk-cycle limb motion
- [ ] Final licensed realistic character model and production animation rig
- [x] Versioned local save for credits and completed first-drive mission
- [x] Persist vehicle/player world position and whether the last session ended driving or on foot
- [x] Checkpoint the latest active position on browser pagehide and when the tab becomes hidden
- [ ] Persist garage contents, owned vehicles and unlock progression

## M3 — Vehicle and world foundation
- [ ] Rapier collision integration and suspension approach
- [ ] Vehicle test route: straight, corners, slope, rough patch, bridge and parking
- [ ] Reusable vehicle classes and garage
- [ ] Road graph and district connection map
- [ ] World-cell streaming and LOD

## M4 — Living city
- [x] Basic two-way boulevard traffic with same-lane following and player proximity slowdown
- [x] Three timed boulevard intersections with visible opposing traffic signals, red-light stopping and painted stop bars aligned to the stop line
- [ ] Full road graph, junctions and pedestrian signal behaviour
- [ ] Pedestrian route graph and bounded activity radius
- [ ] Shops, garages and selected interiors
- [ ] Day/night, weather and ambient audio

## M5 — Missions and progression
- [x] Data-driven five-activity destination chain with reward and progress marker
- [x] Live minimap with player heading and objective marker
- [ ] Delivery route variations, passenger missions and mission-specific interactions
- [ ] Five-chapter original story
- [ ] Credits, collectibles, vehicle unlocks and home-base upgrades
- [ ] Map, objective tracking and save/load

## M6 — Content, performance and release
- [x] Reduce city facade draw calls with instanced window geometry and add road/crosswalk/tree detail
- [ ] Licensed, optimised character/vehicle/environment GLB assets
- [x] Initial vendor bundle split to reduce single oversized engine chunk
- [x] Lazy-load the 3D game after the lightweight boot screen
- [x] PC and Phone graphics presets plus manual render-scale/shadow quality settings
- [ ] Firefox/WebKit cross-engine tests and full mobile emulation coverage
- [ ] Performance profiling and memory budget
- [ ] Android real-device acceptance pass
- [ ] Production deployment and release notes

A milestone is not complete merely because files exist. Record the checks that actually ran and keep physical-device results separate from emulator/browser-emulation results.
