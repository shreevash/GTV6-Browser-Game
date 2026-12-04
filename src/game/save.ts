import type { DriveState } from "./drive";
import type { PlayerState } from "./player";

export type SaveMode = "driving" | "onFoot";
export interface SavedLocation { x: number; z: number; heading: number; }
export interface GameSave {
  version: 2;
  credits: number;
  completedMissions: string[];
  vehicle: SavedLocation;
  player: SavedLocation;
  mode: SaveMode;
}
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export const GAME_SAVE_KEY = "gtv6.aurelia-bay.save.v1";
const DEFAULT_LOCATION: SavedLocation = { x: 0, z: 0, heading: 0 };
function cleanLocation(value: unknown): SavedLocation {
  if (!value || typeof value !== "object") return { ...DEFAULT_LOCATION };
  const location = value as Record<string, unknown>;
  const numberOr = (candidate: unknown, fallback: number) =>
    typeof candidate === "number" && Number.isFinite(candidate) ? candidate : fallback;
  return {
    x: Math.max(-110, Math.min(60, numberOr(location.x, 0))),
    z: Math.max(-118, Math.min(118, numberOr(location.z, 0))),
    heading: Math.max(-Math.PI * 2, Math.min(Math.PI * 2, numberOr(location.heading, 0)))
  };
}
export function createDefaultSave(): GameSave {
  return {
    version: 2,
    credits: 0,
    completedMissions: [],
    vehicle: { ...DEFAULT_LOCATION },
    player: { ...DEFAULT_LOCATION },
    mode: "driving"
  };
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
    if (value.version !== 1 && value.version !== 2) return createDefaultSave();
    const credits = typeof value.credits === "number" && Number.isFinite(value.credits)
      ? Math.max(0, Math.floor(value.credits)) : 0;
    const completedMissions = Array.isArray(value.completedMissions)
      ? [...new Set(value.completedMissions.filter((id): id is string =>
          typeof id === "string" && id.length > 0 && id.length <= 80))]
      : [];
    return {
      version: 2,
      credits,
      completedMissions,
      vehicle: cleanLocation(value.vehicle),
      player: cleanLocation(value.player),
      mode: value.mode === "onFoot" ? "onFoot" : "driving"
    };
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
export function saveActiveLocation(
  save: GameSave,
  activeLocation: SavedLocation,
  mode: SaveMode
): GameSave {
  const location = cleanLocation(activeLocation);
  return mode === "driving"
    ? { ...save, vehicle: location, mode }
    : { ...save, player: location, mode };
}
export function completeMission(save: GameSave, missionId: string, reward: number): GameSave {
  if (save.completedMissions.includes(missionId)) return save;
  const safeReward = Number.isFinite(reward) ? Math.max(0, Math.floor(reward)) : 0;
  return { ...save, credits: save.credits + safeReward, completedMissions: [...save.completedMissions, missionId] };
}
export function saveWorldSnapshot(
  save: GameSave,
  vehicle: Pick<DriveState, "x" | "z" | "heading">,
  player: Pick<PlayerState, "x" | "z" | "heading">,
  mode: SaveMode
): GameSave {
  return {
    ...save,
    vehicle: cleanLocation(vehicle),
    player: cleanLocation(player),
    mode
  };
}
