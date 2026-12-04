import { describe, expect, it } from "vitest";
import { createDriveState } from "./drive";
import { resolveWorldCollision } from "./world";

describe("world collision", () => {
  it("keeps the car outside building footprints", () => {
    const previous = { ...createDriveState(), x: 0, z: 0 };
    const next = { ...previous, x: 24, z: -42, speed: 18 };
    const resolved = resolveWorldCollision(previous, next);
    const overlapsBuilding = resolved.x > 24 - 4 - 1.35 &&
      resolved.x < 24 + 4 + 1.35 &&
      resolved.z > -42 - 4 - 1.35 &&
      resolved.z < -42 + 4 + 1.35;
    expect(overlapsBuilding).toBe(false);
    expect(resolved.speed).toBe(0);
  });

  it("blocks entry into the water outside the pier access opening", () => {
    const previous = { ...createDriveState(), x: 32, z: 20 };
    const next = { ...previous, x: 35, z: 20, speed: 12 };
    const resolved = resolveWorldCollision(previous, next);
    expect(resolved.x).toBe(33);
    expect(resolved.speed).toBe(0);
  });

  it("allows the car through the pier access opening", () => {
    const previous = { ...createDriveState(), x: 32, z: 80 };
    const next = { ...previous, x: 35, z: 80, speed: 12 };
    const resolved = resolveWorldCollision(previous, next);
    expect(resolved.x).toBe(35);
    expect(resolved.speed).toBe(12);
  });
});
