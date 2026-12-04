import { describe, expect, it } from "vitest";
import { createDriveState } from "./drive";
import { createTrafficFleet, resolveTrafficVehicleContact, stepTraffic } from "./traffic";

describe("ambient traffic", () => {
  it("creates traffic in both directions of the boulevard", () => {
    const fleet = createTrafficFleet();
    expect(fleet).toHaveLength(4);
    expect(fleet.some((car) => car.direction === 1)).toBe(true);
    expect(fleet.some((car) => car.direction === -1)).toBe(true);
  });
  it("slows a car when a same-lane vehicle is close ahead", () => {
    const follower = { id: "f", x: -3, z: 0, direction: 1 as const, baseSpeed: 10, speed: 10, color: "#fff" };
    const leader = { ...follower, id: "l", z: 8, speed: 4 };
    const [nextFollower] = stepTraffic([follower, leader], 0.05, { x: 0, z: -40, onFoot: false });
    expect(nextFollower.speed).toBeLessThan(follower.speed);
  });
  it("slows traffic near an on-foot player at the roadside", () => {
    const [car] = stepTraffic([createTrafficFleet()[0]], 0.05, { x: -3, z: -68, onFoot: true });
    expect(car.speed).toBeLessThan(9.8);
  });
  it("stops the player car on contact with an ambient vehicle", () => {
    const actor = { ...createDriveState(), x: -3.1, z: 0, speed: 16, gear: 2, rpm: 3100 };
    const vehicle = { ...createTrafficFleet()[0], x: -3.1, z: 3 };
    const result = resolveTrafficVehicleContact(actor, [vehicle]);
    expect(result.collided).toBe(true);
    expect(result.state.speed).toBe(0);
    expect(result.state.gear).toBe(0);
  });
  it("does not collide with traffic in a neighbouring lane", () => {
    const actor = { ...createDriveState(), x: 0, z: 0, speed: 12 };
    const vehicle = { ...createTrafficFleet()[0], x: -3.1, z: 0 };
    const result = resolveTrafficVehicleContact(actor, [vehicle]);
    expect(result.collided).toBe(false);
    expect(result.state.speed).toBe(12);
  });
  it("wraps traffic at the end of the active boulevard", () => {
    const car = { ...createTrafficFleet()[0], z: 111.9 };
    const [next] = stepTraffic([car], 0.05, { x: 80, z: 0, onFoot: false });
    expect(next.z).toBeLessThan(-111);
  });
});
