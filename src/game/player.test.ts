import { describe, expect, it } from "vitest";
import { createDriveState } from "./drive";
import { canEnterVehicle, createPlayerState, getSafeVehicleExitPosition, isNearVehicle, stepPlayer } from "./player";
import { isWorldPositionWalkable } from "./world";
describe("on-foot exploration", () => {
  it("moves forward relative to camera", () => {
    const next = stepPlayer(createPlayerState(), { moveX: 0, moveY: 1, sprint: false, jump: false, cameraHeading: 0 }, 0.05);
    expect(next.z).toBeGreaterThan(0);
    expect(next.x).toBeCloseTo(0);
  });
  it("runs faster than walking", () => {
    const start = createPlayerState();
    const input = { moveX: 0, moveY: 1, jump: false, cameraHeading: 0 };
    expect(stepPlayer(start, { ...input, sprint: true }, 0.05).z).toBeGreaterThan(
      stepPlayer(start, { ...input, sprint: false }, 0.05).z
    );
  });
  it("jumps and lands again", () => {
    let state = stepPlayer(createPlayerState(), { moveX: 0, moveY: 0, sprint: false, jump: true, cameraHeading: 0 }, 0.05);
    expect(state.height).toBeGreaterThan(0);
    for (let i = 0; i < 80; i++) state = stepPlayer(state, {
      moveX: 0, moveY: 0, sprint: false, jump: false, cameraHeading: 0
    }, 0.05);
    expect(state.height).toBe(0);
    expect(state.grounded).toBe(true);
  });
  it("blocks buildings and shoreline but permits pier access", () => {
    expect(isWorldPositionWalkable(-24, -42)).toBe(false);
    expect(isWorldPositionWalkable(35, 20)).toBe(false);
    expect(isWorldPositionWalkable(35, 80)).toBe(true);
  });
  it("keeps walking steps outside building footprints", () => {
    let state = createPlayerState(-18.7, -42);
    for (let i = 0; i < 20; i++) state = stepPlayer(state, {
      moveX: -1, moveY: 1, sprint: false, jump: false, cameraHeading: 0
    }, 0.05);
    expect(isWorldPositionWalkable(state.x, state.z)).toBe(true);
  });
  it("finds a safe exit and permits re-entry near a parked car", () => {
    const car = createDriveState();
    const exit = getSafeVehicleExitPosition(car);
    expect(exit).not.toBeNull();
    expect(isNearVehicle(exit!, car)).toBe(true);
    expect(canEnterVehicle(createPlayerState(exit!.x, exit!.z), car)).toBe(true);
  });
  it("blocks entry while the car is moving", () => {
    expect(canEnterVehicle(createPlayerState(2, 0), { ...createDriveState(), speed: 4 })).toBe(false);
  });
});
