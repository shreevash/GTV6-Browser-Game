import type { DriveState } from "./drive";
type BuildingFootprint = { x: number; z: number; halfWidth: number; halfDepth: number };
const rows = [-42, -27, -12, 10, 26, 42];
const BUILDINGS: BuildingFootprint[] = rows.flatMap((z, row) =>
  [-24, -13, 13, 24].map((x, col) => ({
    x, z: z + (col % 2 ? 3 : 0),
    halfWidth: (8 + ((row + col) % 3) * 1.8) / 2,
    halfDepth: (8 + ((row * 2 + col) % 3) * 1.2) / 2
  }))
);
const CAR_CLEARANCE = 1.35;
export function isWorldPositionWalkable(x: number, z: number, clearance = 0.45): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (x < -114 || x > 64 || z < -122 || z > 122) return false;
  for (const building of BUILDINGS) {
    if (x > building.x - building.halfWidth - clearance &&
      x < building.x + building.halfWidth + clearance &&
      z > building.z - building.halfDepth - clearance &&
      z < building.z + building.halfDepth + clearance) return false;
  }
  if (x > 33 && !(z >= 73 && z <= 87)) return false;
  return true;
}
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
    if (pushX < pushZ) x = x - minX < maxX - x ? minX : maxX;
    else z = z - minZ < maxZ - z ? minZ : maxZ;
  }
  if (x > 33 && !(z >= 73 && z <= 87)) {
    x = 33;
    if (next.x > previous.x) speed = 0;
  }
  return { ...next, x, z, speed };
}
