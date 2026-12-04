import { describe, expect, it } from "vitest";
import {
  completeMission, createDefaultSave, GAME_SAVE_KEY, loadGameSave, parseGameSave,
  saveActiveLocation, saveWorldSnapshot, writeGameSave
} from "./save";
import type { SaveStorage } from "./save";
function memoryStorage(initial: string | null = null): SaveStorage {
  let value = initial;
  return {
    getItem: (key) => key === GAME_SAVE_KEY ? value : null,
    setItem: (key, next) => { if (key === GAME_SAVE_KEY) value = next; }
  };
}
describe("local game save", () => {
  it("creates a safe default for missing or malformed data", () => {
    expect(parseGameSave(null)).toEqual(createDefaultSave());
    expect(parseGameSave("{bad json")).toEqual(createDefaultSave());
  });
  it("rejects unknown save versions", () => {
    expect(parseGameSave(JSON.stringify({ version: 9, credits: 900, completedMissions: ["first-drive"] })))
      .toEqual(createDefaultSave());
  });
  it("migrates version 1 saves without losing mission progress", () => {
    expect(parseGameSave(JSON.stringify({ version: 1, credits: 250, completedMissions: ["first-drive"] })))
      .toEqual({
        version: 2, credits: 250, completedMissions: ["first-drive"],
        vehicle: { x: 0, z: 0, heading: 0 }, player: { x: 0, z: 0, heading: 0 }, mode: "driving"
      });
  });
  it("sanitizes saved progress and location values", () => {
    expect(parseGameSave(JSON.stringify({
      version: 2, credits: -50, completedMissions: ["first-drive", "first-drive", 12, ""],
      vehicle: { x: 999, z: 999, heading: 999 }, mode: "broken"
    }))).toEqual({
      version: 2, credits: 0, completedMissions: ["first-drive"],
      vehicle: { x: 60, z: 118, heading: Math.PI * 2 },
      player: { x: 0, z: 0, heading: 0 }, mode: "driving"
    });
  });
  it("writes and loads progress and world positions", () => {
    const storage = memoryStorage();
    const save = saveWorldSnapshot(
      { ...createDefaultSave(), credits: 250, completedMissions: ["first-drive"] },
      { x: 12, z: 34, heading: 0.5 },
      { x: 10, z: 32, heading: 0.5 },
      "onFoot"
    );
    expect(writeGameSave(save, storage)).toBe(true);
    expect(loadGameSave(storage)).toEqual(save);
  });
  it("checkpoints the active vehicle location without overwriting the parked player", () => {
    const base = saveWorldSnapshot(createDefaultSave(),
      { x: 12, z: 34, heading: 0.5 }, { x: 9, z: 30, heading: 0.4 }, "driving");
    expect(saveActiveLocation(base, { x: 20, z: 40, heading: 1 }, "driving")).toEqual({
      ...base, vehicle: { x: 20, z: 40, heading: 1 }, mode: "driving"
    });
  });
  it("checkpoints the on-foot location without overwriting the parked vehicle", () => {
    const base = saveWorldSnapshot(createDefaultSave(),
      { x: 12, z: 34, heading: 0.5 }, { x: 9, z: 30, heading: 0.4 }, "onFoot");
    expect(saveActiveLocation(base, { x: 15, z: 31, heading: 0.8 }, "onFoot")).toEqual({
      ...base, player: { x: 15, z: 31, heading: 0.8 }, mode: "onFoot"
    });
  });
  it("awards a mission reward only once", () => {
    const save = completeMission(createDefaultSave(), "first-drive", 250);
    expect(save.credits).toBe(250);
    expect(completeMission(save, "first-drive", 250)).toBe(save);
  });
});
