import type { DriveState } from "./drive";
import { isWorldPositionWalkable } from "./world";
export interface PlayerState {
  x: number; z: number; heading: number; height: number; verticalVelocity: number; grounded: boolean;
}
export interface PlayerInput {
  moveX: number; moveY: number; sprint: boolean; jump: boolean; cameraHeading: number;
}
const WALK_SPEED = 4.6;
const RUN_SPEED = 7.2;
const GRAVITY = 15;
const JUMP_SPEED = 5.3;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
export function createPlayerState(x = 0, z = 0, heading = 0): PlayerState {
  return { x, z, heading, height: 0, verticalVelocity: 0, grounded: true };
}
export function stepPlayer(previous: PlayerState, rawInput: PlayerInput, rawDelta: number): PlayerState {
  const dt = clamp(Number.isFinite(rawDelta) ? rawDelta : 0, 0, 0.05);
  let moveX = clamp(rawInput.moveX || 0, -1, 1);
  let moveY = clamp(rawInput.moveY || 0, -1, 1);
  const magnitude = Math.hypot(moveX, moveY);
  if (magnitude > 1) { moveX /= magnitude; moveY /= magnitude; }
  let x = previous.x;
  let z = previous.z;
  let heading = previous.heading;
  if (magnitude > 0.08) {
    heading = rawInput.cameraHeading + Math.atan2(moveX, moveY);
    const distance = (rawInput.sprint ? RUN_SPEED : WALK_SPEED) * Math.min(1, magnitude) * dt;
    const dx = Math.sin(heading) * distance;
    const dz = Math.cos(heading) * distance;
    if (isWorldPositionWalkable(x + dx, z)) x += dx;
    if (isWorldPositionWalkable(x, z + dz)) z += dz;
  }
  let height = previous.height;
  let verticalVelocity = previous.verticalVelocity;
  let grounded = previous.grounded;
  if (rawInput.jump && grounded) { verticalVelocity = JUMP_SPEED; grounded = false; }
  if (!grounded) {
    verticalVelocity -= GRAVITY * dt;
    height = Math.max(0, height + verticalVelocity * dt);
    if (height === 0) { verticalVelocity = 0; grounded = true; }
  }
  return { x, z, heading, height, verticalVelocity, grounded };
}
export function isNearVehicle(
  player: Pick<PlayerState, "x" | "z">, vehicle: Pick<DriveState, "x" | "z">, radius = 4.2
): boolean {
  return Math.hypot(player.x - vehicle.x, player.z - vehicle.z) <= radius;
}
export function canEnterVehicle(
  player: Pick<PlayerState, "x" | "z">, vehicle: Pick<DriveState, "x" | "z" | "speed">
): boolean {
  return Math.abs(vehicle.speed) < 0.8 && isNearVehicle(player, vehicle);
}
export function getSafeVehicleExitPosition(
  vehicle: Pick<DriveState, "x" | "z" | "heading">
): { x: number; z: number } | null {
  const rightX = Math.cos(vehicle.heading);
  const rightZ = -Math.sin(vehicle.heading);
  for (const side of [1, -1]) {
    const x = vehicle.x + rightX * side * 2.25;
    const z = vehicle.z + rightZ * side * 2.25;
    if (isWorldPositionWalkable(x, z)) return { x, z };
  }
  return null;
}
