import { describe, expect, it } from "vitest";
import { completeMission, createDefaultSave, GAME_SAVE_KEY, loadGameSave, parseGameSave, writeGameSave } from "./save";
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
  it("sanitizes saved progress before using it", () => {
    expect(parseGameSave(JSON.stringify({
      version: 1, credits: -50, completedMissions: ["first-drive", "first-drive", 12, ""]
    }))).toEqual({ version: 1, credits: 0, completedMissions: ["first-drive"] });
  });
  it("writes and loads progress from storage", () => {
    const storage = memoryStorage();
    const save = { version: 1 as const, credits: 250, completedMissions: ["first-drive"] };
    expect(writeGameSave(save, storage)).toBe(true);
    expect(loadGameSave(storage)).toEqual(save);
  });
  it("awards a mission reward only once", () => {
    const save = completeMission(createDefaultSave(), "first-drive", 250);
    expect(save.credits).toBe(250);
    expect(completeMission(save, "first-drive", 250)).toBe(save);
  });
});
