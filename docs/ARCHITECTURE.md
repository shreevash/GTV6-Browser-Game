# Technical Architecture

## Runtime stack
- React + TypeScript + Vite for application and build.
- Three.js + React Three Fiber for rendering.
- Rapier is the selected physics candidate for dynamic collisions and character/vehicle interaction; introduce it behind focused systems and validate bundle/runtime cost before expanding.
- Zustand is reserved for low-frequency UI/game state. Per-frame movement and simulation stay in mutable systems/refs.
- Vitest covers pure logic. Playwright covers browser flows and responsive input surfaces.

## Runtime boundaries
- `src/game/input`: keyboard, pointer and touch adapters that write a single input state.
- `src/game/player`: movement, jump, rotation and interaction.
- `src/game/vehicles`: vehicle tuning, transmission, driving dynamics and vehicle state.
- `src/game/world`: district data, roads, streaming and world interaction.
- `src/game/traffic`: lane-following traffic and pedestrian state machines.
- `src/ui`: menus, HUD, touch controls and settings.
- `src/assets`: optimised GLB, textures, audio and provenance records.

## Performance rules
- Clamp frame delta and avoid unbounded per-frame work.
- Use instancing for repeated vegetation, street furniture and facade elements.
- Use distance-based simulation tiers and entity pooling.
- Keep mobile pixel ratio and shadow quality bounded.
- Use LODs and compressed textures for final GLB assets.
- Stream world cells around the player; do not instantiate the whole region at full detail.
- Measure CPU, GPU, memory, draw calls and frame time separately.

## Vehicle model
Vehicle parameters are data-driven. The starter coupe uses a custom arcade model with signed longitudinal speed, explicit braking and reverse, automatic gear selection, speed-sensitive steering and drag. It is a tuning prototype; Rapier wheel/suspension integration and repeatable route validation remain later tasks.

## Build and QA gates
Every change must pass TypeScript, unit tests and production build. Browser smoke tests are added as the first stable interaction flow lands. Mobile browser emulation is useful for viewport/touch regression but does not replace real Android hardware testing.
