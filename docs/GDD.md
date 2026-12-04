# GTV6 Game Design Document

## Vision
GTV6 is an original, offline-first, single-player third-person 3D coastal open-world driving and exploration game. The player arrives in Aurelia Bay, discovers its connected districts, builds local connections, drives a varied vehicle collection, completes local jobs and helps deliver a major community project.

## Platforms
- Primary: desktop browser and Android browser.
- PC: keyboard/mouse with optional controller support later.
- Android: landscape-first touch interface, safe-area aware controls.
- Console portability is a future architecture consideration, not a current delivery promise.

## Creative and content boundaries
The game is teen-suitable and non-graphic. Core play is exploration, driving, racing, deliveries, sightseeing, community tasks, collecting, shops, garages and environmental activities. Do not add weapons, combat, graphic injury or real-world crime/evasion instruction. All names, maps, vehicles, characters, dialogue, missions, UI, audio and art must be original or correctly licensed.

## World
The full region is planned as seven connected districts:
1. Meridian Core — civic centre, offices, hotels, plazas and transit.
2. Sunline Coast — beach, promenade, pier, marina and scenic road.
3. Lanternwick — homes, parks, schools and community spaces.
4. Ironquay — port, freight yards, workshops and warehouses.
5. Cedar Rise — hillside homes, shopping streets and viewpoints.
6. Willowmere Reserve — countryside, lake, trails and forest edges.
7. Gullwing Gateway — airport approaches, hangars and ferry connections.

The first playable slice is the Meridian Core boulevard and a route to Sunline Pier. It is a vertical slice, not a claim that all seven districts are already built.

## Story arc
Five original chapters:
1. Arrival — find a home base and learn the city.
2. Connections — meet local residents and take introductory jobs.
3. Opportunities — unlock more districts, vehicles and activities.
4. Citywide Project — help coordinate a positive project linking the region.
5. New Horizon — resolve the story and continue in free roam.

## Core gameplay loops
- Free exploration on foot and in vehicles.
- Point-to-point drives, circuit races, time trials and driving challenges.
- Taxi/passenger transfer, courier and delivery work, sightseeing and service jobs.
- Vehicle discovery, collection, customisation and garage management.
- Shops, clothing, cafes, properties and social hubs.
- Photography, beach clean-up, boating tours, nature trails and collectibles.
- Main story chapters and optional side activities with clear objectives.

## Vehicle classes
Compact, sedan, sports coupe, utility van, motorcycle and small boat. Each class must have a distinct handling profile. Cars need enter/exit, acceleration, braking, explicit reverse, steering, speed-sensitive stability, collision response, camera follow, speed/gear HUD, garage storage and persistence.

## Driving controls
The mobile car layout uses dedicated steering controls and separate accelerator, brake and reverse pedals; do not use a joystick for car steering. Automatic transmission must shift according to speed and engine load, with smooth acceleration rather than sudden speed jumps. Reverse must be explicit and braking must not accidentally engage reverse. On-foot touch controls are a separate system and may use a virtual movement stick.

## Traffic and pedestrians
Use a road graph or lane representation. Near traffic can use fuller simulation; distant traffic must use simplified movement. Pedestrians use bounded paths and a limited active radius. Spawn/despawn must avoid popping directly beside the player. Density scales down in phone performance mode.

## Shops and interiors
Reusable categories include convenience stores, clothing/customisation, showroom/garage, cafe, workshop, activity kiosk and home base. Build a few meaningful enterable interiors first; do not promise every building is enterable.

## Progression
Use credits earned through activities, vehicle unlocks/customisation, garage slots, property/home-base improvements, collectibles and story chapter access. No paid purchase is required to access the game.

## Quality bar
A few cubes on a plane are not an acceptable region blockout. Use varied building silhouettes, road hierarchy, sidewalks, facade detail, trees with canopy volume, waterfront landmarks and strong district identity. Replace procedural placeholders with optimised, properly licensed GLB assets as they are approved.
