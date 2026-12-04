export type GraphicsPreset = "phone" | "pc" | "custom";
export interface GraphicsSettings {
  preset: GraphicsPreset;
  pixelRatio: number;
  shadows: boolean;
  antialias: boolean;
  shadowResolution: 512 | 1024;
}
export interface GraphicsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export const GRAPHICS_SAVE_KEY = "gtv6.aurelia-bay.graphics.v1";

export function createGraphicsPreset(preset: Exclude<GraphicsPreset, "custom">): GraphicsSettings {
  if (preset === "phone") {
    return { preset, pixelRatio: 0.85, shadows: false, antialias: false, shadowResolution: 512 };
  }
  return { preset, pixelRatio: 1.25, shadows: true, antialias: true, shadowResolution: 1024 };
}
export function getDefaultGraphicsSettings(viewportWidth = 1280): GraphicsSettings {
  return createGraphicsPreset(viewportWidth <= 760 ? "phone" : "pc");
}
export function parseGraphicsSettings(raw: string | null, fallback = getDefaultGraphicsSettings()): GraphicsSettings {
  if (!raw) return fallback;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return fallback;
    const value = data as Record<string, unknown>;
    const preset: GraphicsPreset =
      value.preset === "phone" || value.preset === "pc" || value.preset === "custom"
        ? value.preset : fallback.preset;
    const ratio = typeof value.pixelRatio === "number" && Number.isFinite(value.pixelRatio)
      ? Math.max(0.65, Math.min(1.5, value.pixelRatio)) : fallback.pixelRatio;
    const shadowResolution = value.shadowResolution === 512 || value.shadowResolution === 1024
      ? value.shadowResolution : fallback.shadowResolution;
    return {
      preset,
      pixelRatio: ratio,
      shadows: typeof value.shadows === "boolean" ? value.shadows : fallback.shadows,
      antialias: typeof value.antialias === "boolean" ? value.antialias : fallback.antialias,
      shadowResolution
    };
  } catch {
    return fallback;
  }
}
function resolveStorage(storage?: GraphicsStorage): GraphicsStorage | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try { return window.localStorage; } catch { return null; }
}
export function loadGraphicsSettings(storage?: GraphicsStorage, viewportWidth?: number): GraphicsSettings {
  const fallback = getDefaultGraphicsSettings(
    viewportWidth ?? (typeof window === "undefined" ? 1280 : window.innerWidth)
  );
  const target = resolveStorage(storage);
  if (!target) return fallback;
  try { return parseGraphicsSettings(target.getItem(GRAPHICS_SAVE_KEY), fallback); }
  catch { return fallback; }
}
export function saveGraphicsSettings(settings: GraphicsSettings, storage?: GraphicsStorage): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    target.setItem(GRAPHICS_SAVE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
