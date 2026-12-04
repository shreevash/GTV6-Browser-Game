import { describe, expect, it } from "vitest";
import {
  createDriveState,
  formatGear,
  STANDARD_COUPE,
  stepDrive
} from "./drive";

const neutral = { throttle: 0, brake: 0, reverse: false, steer: 0, handbrake: false };

describe("vehicle drive model", () => {
  it("accelerates smoothly instead of jumping instantly to top speed", () => {
    let state = createDriveState();
    state = stepDrive(state, { ...neutral, throttle: 1 }, 1 / 60);
    expect(state.speed).toBeGreaterThan(0);
    expect(state.speed).toBeLessThan(1);
    expect(state.speed).toBeLessThan(STANDARD_COUPE.maxForwardSpeed);
  });

  it("automatically advances gears as speed rises", () => {
    let state = createDriveState();
    for (let i = 0; i < 1800; i++) {
      state = stepDrive(state, { ...neutral, throttle: 1 }, 1 / 60);
    }
    expect(state.gear).toBeGreaterThan(1);
    expect(state.speed).toBeGreaterThan(15);
  });

  it("brakes to a stop without automatically reversing", () => {
    let state = { ...createDriveState(), speed: 12 };
    for (let i = 0; i < 90; i++) {
      state = stepDrive(state, { ...neutral, brake: 1 }, 1 / 60);
    }
    expect(state.speed).toBe(0);
    expect(state.gear).toBe(0);
  });

  it("only enters reverse after reverse is explicitly requested", () => {
    let state = createDriveState();
    for (let i = 0; i < 120; i++) {
      state = stepDrive(state, { ...neutral, reverse: true }, 1 / 60);
    }
    expect(state.speed).toBeLessThan(0);
    expect(state.gear).toBe(-1);
    expect(formatGear(state.gear)).toBe("R");
  });

  it("clamps long frame deltas to prevent large movement spikes", () => {
    const state = stepDrive(createDriveState(), { ...neutral, throttle: 1 }, 2);
    expect(state.speed).toBeLessThan(1);
  });

  it("does not turn a stationary vehicle", () => {
    const state = stepDrive(createDriveState(), { ...neutral, steer: 1 }, 1 / 60);
    expect(state.heading).toBe(0);
  });
});