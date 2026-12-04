export interface WorldMapPoint { x: number; z: number; }
export interface ScreenMapPoint { x: number; y: number; }
export const WORLD_MAP_BOUNDS = {
  minX: -120, maxX: 100, minZ: -130, maxZ: 130
};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
export function projectWorldPoint(point: WorldMapPoint, size = 160): ScreenMapPoint {
  const xRatio = (point.x - WORLD_MAP_BOUNDS.minX) /
    (WORLD_MAP_BOUNDS.maxX - WORLD_MAP_BOUNDS.minX);
  const zRatio = (WORLD_MAP_BOUNDS.maxZ - point.z) /
    (WORLD_MAP_BOUNDS.maxZ - WORLD_MAP_BOUNDS.minZ);
  return {
    x: clamp(xRatio * size, 0, size),
    y: clamp(zRatio * size, 0, size)
  };
}
export function headingToMapDegrees(heading: number): number {
  return Number.isFinite(heading) ? heading * 180 / Math.PI : 0;
}
