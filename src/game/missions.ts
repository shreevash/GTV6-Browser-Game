export interface MissionDefinition {
  id: string;
  title: string;
  description: string;
  target: { x: number; z: number };
  radius: number;
  reward: number;
}
export const MISSIONS: MissionDefinition[] = [
  {
    id: "first-drive",
    title: "A New Horizon",
    description: "Take a relaxed drive to Sunline Pier and discover the coast.",
    target: { x: 50, z: 76 },
    radius: 8,
    reward: 250
  },
  {
    id: "civic-return",
    title: "Civic Plaza Drop",
    description: "Bring the pier's parcel back to the central plaza.",
    target: { x: 0, z: 0 },
    radius: 8,
    reward: 300
  },
  {
    id: "lanternwick-delivery",
    title: "Lanternwick Courier",
    description: "Deliver a community package to the west neighbourhood crossing.",
    target: { x: -44, z: -52 },
    radius: 8,
    reward: 400
  },
  {
    id: "cedar-rise-tour",
    title: "Cedar Rise Viewpoint",
    description: "Visit the northern boulevard crossing and take in the hillside view.",
    target: { x: 0, z: 52 },
    radius: 8,
    reward: 350
  },
  {
    id: "west-market-pickup",
    title: "West Market Pickup",
    description: "Finish the city loop at the west market junction.",
    target: { x: -46, z: 0 },
    radius: 8,
    reward: 300
  }
];
export function getActiveMission(completedMissionIds: string[]): MissionDefinition | null {
  return MISSIONS.find((mission) => !completedMissionIds.includes(mission.id)) ?? null;
}
export function getMissionIndex(missionId: string): number {
  return MISSIONS.findIndex((mission) => mission.id === missionId);
}
export function getMissionById(missionId: string): MissionDefinition | null {
  return MISSIONS.find((mission) => mission.id === missionId) ?? null;
}
export function isMissionReached(
  position: { x: number; z: number },
  mission: MissionDefinition
): boolean {
  return Math.hypot(position.x - mission.target.x, position.z - mission.target.z) <= mission.radius;
}
export function getMissionProgress(
  position: { x: number; z: number },
  mission: MissionDefinition,
  visibleRange = 180
): number {
  const distance = Math.hypot(position.x - mission.target.x, position.z - mission.target.z);
  return Math.max(0, Math.min(100, (1 - distance / visibleRange) * 100));
}
