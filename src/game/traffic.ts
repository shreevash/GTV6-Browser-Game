export interface TrafficVehicle {
  id: string;
  x: number;
  z: number;
  direction: -1 | 1;
  baseSpeed: number;
  speed: number;
  color: string;
}
export interface TrafficActor { x: number; z: number; onFoot: boolean; }
export interface TrafficContactResult { state: import("./drive").DriveState; collided: boolean; }
export type TrafficSignalPhase = "green" | "amber" | "red";
const SIGNAL_CYCLE_SECONDS = 20;
const SIGNAL_GREEN_SECONDS = 8;
const SIGNAL_AMBER_SECONDS = 2;
const SIGNAL_INTERSECTIONS = [-52, 0, 52];

export function getTrafficSignalPhase(elapsedTime: number, direction: -1 | 1): TrafficSignalPhase {
  const safeTime = Number.isFinite(elapsedTime) ? Math.max(0, elapsedTime) : 0;
  const phaseTime = ((safeTime + (direction < 0 ? 10 : 0)) % SIGNAL_CYCLE_SECONDS);
  if (phaseTime < SIGNAL_GREEN_SECONDS) return "green";
  if (phaseTime < SIGNAL_GREEN_SECONDS + SIGNAL_AMBER_SECONDS) return "amber";
  return "red";
}

export function createTrafficFleet(): TrafficVehicle[] {
  return [
    { id: "west-1", x: -3.1, z: -72, direction: 1, baseSpeed: 9.8, speed: 9.8, color: "#d7a45b" },
    { id: "west-2", x: -3.1, z: -18, direction: 1, baseSpeed: 8.9, speed: 8.9, color: "#527d91" },
    { id: "east-1", x: 3.1, z: 72, direction: -1, baseSpeed: 10.1, speed: 10.1, color: "#71846d" },
    { id: "east-2", x: 3.1, z: 18, direction: -1, baseSpeed: 9.1, speed: 9.1, color: "#a85f50" }
  ];
}

export function resolveTrafficVehicleContact(
  actor: import("./drive").DriveState,
  vehicles: TrafficVehicle[],
  actorWidth = 1.9,
  actorLength = 4.1
): TrafficContactResult {
  for (const vehicle of vehicles) {
    const dx = vehicle.x - actor.x;
    const dz = vehicle.z - actor.z;
    const cosine = Math.cos(actor.heading);
    const sine = Math.sin(actor.heading);
    const localRight = dx * cosine - dz * sine;
    const localForward = dx * sine + dz * cosine;
    const combinedHalfWidth = actorWidth / 2 + 0.91;
    const combinedHalfLength = actorLength / 2 + 1.85;
    if (Math.abs(localRight) < combinedHalfWidth && Math.abs(localForward) < combinedHalfLength) {
      return {
        state: { ...actor, speed: 0, gear: 0, rpm: 850 },
        collided: true
      };
    }
  }
  return { state: actor, collided: false };
}

export function stepTraffic(
  vehicles: TrafficVehicle[],
  rawDelta: number,
  actor: TrafficActor,
  elapsedTime = 0
): TrafficVehicle[] {
  const dt = Math.max(0, Math.min(Number.isFinite(rawDelta) ? rawDelta : 0, 0.05));
  return vehicles.map((vehicle, index) => {
    let targetSpeed = vehicle.baseSpeed;
    for (let otherIndex = 0; otherIndex < vehicles.length; otherIndex++) {
      if (otherIndex === index) continue;
      const other = vehicles[otherIndex];
      if (other.direction !== vehicle.direction || Math.abs(other.x - vehicle.x) > 0.2) continue;
      const gap = (other.z - vehicle.z) * vehicle.direction;
      if (gap > 0 && gap < 12) targetSpeed = Math.min(targetSpeed, Math.max(0, (gap - 4) * 1.2));
    }

    const upcomingIntersection = SIGNAL_INTERSECTIONS
      .map((intersectionZ) => ({ distance: (intersectionZ - vehicle.z) * vehicle.direction }))
      .filter((intersection) => intersection.distance > 0)
      .sort((a, b) => a.distance - b.distance)[0];
    if (upcomingIntersection && upcomingIntersection.distance <= 12) {
      const signal = getTrafficSignalPhase(elapsedTime, vehicle.direction);
      const shouldStop = signal === "red" || (signal === "amber" && upcomingIntersection.distance > 5);
      if (shouldStop) {
        const distanceToStopLine = Math.max(0, upcomingIntersection.distance - 4);
        const signalApproachSpeed = Math.max(0, (distanceToStopLine - 0.5) * 1.8);
        targetSpeed = Math.min(targetSpeed, signalApproachSpeed);
      }
    }

    const actorGap = (actor.z - vehicle.z) * vehicle.direction;
    const actorLaneDistance = Math.abs(actor.x - vehicle.x);
    const actorClearance = actor.onFoot ? 4.5 : 2.15;
    if (actorLaneDistance < actorClearance && actorGap > -3 && actorGap < 9) targetSpeed = 0;

    const speedChange = 12 * dt;
    const speed = vehicle.speed < targetSpeed
      ? Math.min(targetSpeed, vehicle.speed + speedChange)
      : Math.max(targetSpeed, vehicle.speed - speedChange);
    let z = vehicle.z + vehicle.direction * speed * dt;
    if (z > 112) z = -112;
    else if (z < -112) z = 112;
    return { ...vehicle, z, speed };
  });
}
