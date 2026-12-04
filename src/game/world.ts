import type { DriveState } from "./drive";

type BuildingFootprint = { x: number; z: number; halfWidth: number; halfDepth: number };

const rows = [-42, -27, -12, 10, 26, 42];
const BUILDINGS: BuildingFootprint[] = rows.flatMap((z, row) =>
  [-24, -13, 13, 24].map((x, col) => ({
    x,
    z: z + (col % 2 ? 3 : 0),
    halfWidth: (8 + ((row + col) % 3) * 1.8) / 2,
    halfDepth: (8 + ((row * 2 + col) % 3) * 1.2) / 2
  }))
);

const CAR_CLEARANCE = 1.35;

export function resolveWorldCollision(previous: DriveState, next: DriveState): DriveState {
  let x = next.x;
  let z = next.z;
  let speed = next.speed;

  for (const building of BUILDINGS) {
    const minX = building.x - building.halfWidth - CAR_CLEARANCE;
    const maxX = building.x + building.halfWidth + CAR_CLEARANCE;
    const minZ = building.z - building.halfDepth - CAR_CLEARANCE;
    const maxZ = building.z + building.halfDepth + CAR_CLEARANCE;

    if (x <= minX || x >= maxX || z <= minZ || z >= maxZ) continue;

    speed = 0;
    const pushX = Math.min(x - minX, maxX - x);
    const pushZ = Math.min(z - minZ, maxZ - z);

    if (pushX < pushZ) {
      x = x - minX < maxX - x ? minX : maxX;
      if ((next.x - previous.x) * (x - previous.x) < 0) speed = 0;
    } else {
      z = z - minZ < maxZ - z ? minZ : maxZ;
      if ((next.z - previous.z) * (z - previous.z) < 0) speed = 0;
    }
  }

  // Keep the car on the land side of the waterfront. The pier access road
  // is an intentional opening in the shoreline barrier.
  if (x > 33 && !(z >= 73 && z <= 87)) {
    x = 33;
    if (next.x > previous.x) speed = 0;
  }

  return { ...next, x, z, speed };
}
