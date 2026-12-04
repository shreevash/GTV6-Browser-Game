import { describe, expect, it } from "vitest";
import { headingToMapDegrees, projectWorldPoint, WORLD_MAP_BOUNDS } from "./minimap";
describe("minimap projection", () => {
  it("projects world corners to map corners", () => {
    expect(projectWorldPoint({ x: WORLD_MAP_BOUNDS.minX, z: WORLD_MAP_BOUNDS.maxZ })).toEqual({ x: 0, y: 0 });
    expect(projectWorldPoint({ x: WORLD_MAP_BOUNDS.maxX, z: WORLD_MAP_BOUNDS.minZ })).toEqual({ x: 160, y: 160 });
  });
  it("projects the main boulevard centre near the horizontal centre of the map", () => {
    const centre = projectWorldPoint({ x: 0, z: 0 });
    expect(centre.x).toBeCloseTo(160 * 120 / 220);
    expect(centre.y).toBe(80);
  });
  it("keeps points outside the world bounds on the visible map edge", () => {
    expect(projectWorldPoint({ x: 999, z: -999 })).toEqual({ x: 160, y: 160 });
  });
  it("converts heading angles to degrees", () => {
    expect(headingToMapDegrees(0)).toBe(0);
    expect(headingToMapDegrees(Math.PI / 2)).toBe(90);
    expect(headingToMapDegrees(Number.NaN)).toBe(0);
  });
});
