import { describe, expect, it } from "vitest";
import {
  getActiveMission, getMissionById, getMissionIndex, getMissionProgress, isMissionReached, MISSIONS
} from "./missions";
describe("city mission chain", () => {
  it("offers five ordered objectives with unique IDs and positive rewards", () => {
    expect(MISSIONS).toHaveLength(5);
    expect(new Set(MISSIONS.map((mission) => mission.id)).size).toBe(5);
    expect(MISSIONS.every((mission) => mission.reward > 0 && mission.radius > 0)).toBe(true);
  });
  it("starts at the first drive and advances after completion", () => {
    expect(getActiveMission([])?.id).toBe("first-drive");
    expect(getActiveMission(["first-drive"])?.id).toBe("civic-return");
  });
  it("does not offer completed work and returns null when all objectives are done", () => {
    expect(getActiveMission(MISSIONS.map((mission) => mission.id))).toBeNull();
  });
  it("finds mission details and ordering", () => {
    expect(getMissionById("lanternwick-delivery")?.reward).toBe(400);
    expect(getMissionIndex("cedar-rise-tour")).toBe(3);
    expect(getMissionById("unknown")).toBeNull();
  });
  it("checks destination radius and calculates a distance-based progress bar", () => {
    const mission = MISSIONS[0];
    expect(isMissionReached(mission.target, mission)).toBe(true);
    expect(isMissionReached({ x: mission.target.x + 20, z: mission.target.z }, mission)).toBe(false);
    expect(getMissionProgress(mission.target, mission)).toBe(100);
    expect(getMissionProgress({ x: mission.target.x + 180, z: mission.target.z }, mission)).toBe(0);
  });
});
