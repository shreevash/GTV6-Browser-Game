import { describe, expect, it } from "vitest";
import {
  createGraphicsPreset, getDefaultGraphicsSettings, GRAPHICS_SAVE_KEY,
  loadGraphicsSettings, parseGraphicsSettings, saveGraphicsSettings
} from "./graphics";
import type { GraphicsStorage } from "./graphics";
function memoryStorage(initial: string | null = null): GraphicsStorage {
  let value = initial;
  return {
    getItem: (key) => key === GRAPHICS_SAVE_KEY ? value : null,
    setItem: (key, next) => { if (key === GRAPHICS_SAVE_KEY) value = next; }
  };
}
describe("graphics settings", () => {
  it("selects a phone preset for narrow screens and PC for desktop", () => {
    expect(getDefaultGraphicsSettings(390).preset).toBe("phone");
    expect(getDefaultGraphicsSettings(1440).preset).toBe("pc");
  });
  it("uses lower rendering cost in the phone preset", () => {
    const phone = createGraphicsPreset("phone");
    const pc = createGraphicsPreset("pc");
    expect(phone.pixelRatio).toBeLessThan(pc.pixelRatio);
    expect(phone.shadows).toBe(false);
    expect(pc.shadows).toBe(true);
  });
  it("recovers from invalid settings", () => {
    const fallback = createGraphicsPreset("phone");
    expect(parseGraphicsSettings("{bad json", fallback)).toEqual(fallback);
    expect(parseGraphicsSettings(JSON.stringify({ preset: "broken" }), fallback).preset).toBe("phone");
  });
  it("clamps unsafe render ratios and validates options", () => {
    const parsed = parseGraphicsSettings(JSON.stringify({
      preset: "custom", pixelRatio: 9, shadows: true, antialias: false, shadowResolution: 2048
    }), createGraphicsPreset("phone"));
    expect(parsed.pixelRatio).toBe(1.5);
    expect(parsed.shadowResolution).toBe(512);
  });
  it("persists selected graphics settings", () => {
    const storage = memoryStorage();
    const custom = { ...createGraphicsPreset("phone"), preset: "custom" as const, pixelRatio: 1.1, shadows: true };
    expect(saveGraphicsSettings(custom, storage)).toBe(true);
    expect(loadGraphicsSettings(storage)).toEqual(custom);
  });
});
