export interface GameSave {
  version: 1;
  credits: number;
  completedMissions: string[];
}
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export const GAME_SAVE_KEY = "gtv6.aurelia-bay.save.v1";
export function createDefaultSave(): GameSave {
  return { version: 1, credits: 0, completedMissions: [] };
}
function resolveStorage(storage?: SaveStorage): SaveStorage | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try { return window.localStorage; } catch { return null; }
}
export function parseGameSave(raw: string | null): GameSave {
  if (!raw) return createDefaultSave();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createDefaultSave();
    const value = parsed as Record<string, unknown>;
    if (value.version !== 1) return createDefaultSave();
    const credits = typeof value.credits === "number" && Number.isFinite(value.credits)
      ? Math.max(0, Math.floor(value.credits)) : 0;
    const completedMissions = Array.isArray(value.completedMissions)
      ? [...new Set(value.completedMissions.filter((id): id is string =>
          typeof id === "string" && id.length > 0 && id.length <= 80))]
      : [];
    return { version: 1, credits, completedMissions };
  } catch {
    return createDefaultSave();
  }
}
export function loadGameSave(storage?: SaveStorage): GameSave {
  const target = resolveStorage(storage);
  if (!target) return createDefaultSave();
  try { return parseGameSave(target.getItem(GAME_SAVE_KEY)); } catch { return createDefaultSave(); }
}
export function writeGameSave(save: GameSave, storage?: SaveStorage): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    target.setItem(GAME_SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
export function completeMission(save: GameSave, missionId: string, reward: number): GameSave {
  if (save.completedMissions.includes(missionId)) return save;
  const safeReward = Number.isFinite(reward) ? Math.max(0, Math.floor(reward)) : 0;
  return {
    version: 1,
    credits: save.credits + safeReward,
    completedMissions: [...save.completedMissions, missionId]
  };
}
