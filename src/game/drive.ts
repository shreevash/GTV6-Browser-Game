export interface DriveInput {
  throttle: number;
  brake: number;
  reverse: boolean;
  steer: number;
  handbrake: boolean;
}

export interface DriveState {
  x: number;
  z: number;
  heading: number;
  speed: number;
  gear: number;
  rpm: number;
}

export interface VehicleTuning {
  maxForwardSpeed: number;
  maxReverseSpeed: number;
  acceleration: number;
  reverseAcceleration: number;
  braking: number;
  rollingDrag: number;
  steeringRate: number;
  gears: number[];
}

export const STANDARD_COUPE: VehicleTuning = {
  maxForwardSpeed: 44,
  maxReverseSpeed: 9,
  acceleration: 8.8,
  reverseAcceleration: 4.2,
  braking: 23,
  rollingDrag: 0.42,
  steeringRate: 1.55,
  gears: [0, 8, 15, 23, 32, 41]
};

export const createDriveState = (): DriveState => ({
  x: 0,
  z: 0,
  heading: 0,
  speed: 0,
  gear: 0,
  rpm: 850
});

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const approachZero = (value: number, amount: number) => {
  if (Math.abs(value) <= amount) return 0;
  return value - Math.sign(value) * amount;
};

export function stepDrive(
  previous: DriveState,
  rawInput: DriveInput,
  rawDelta: number,
  tuning: VehicleTuning = STANDARD_COUPE
): DriveState {
  const dt = clamp(Number.isFinite(rawDelta) ? rawDelta : 0, 0, 0.05);
  const input: DriveInput = {
    throttle: clamp(rawInput.throttle || 0, 0, 1),
    brake: clamp(rawInput.brake || 0, 0, 1),
    reverse: Boolean(rawInput.reverse),
    steer: clamp(rawInput.steer || 0, -1, 1),
    handbrake: Boolean(rawInput.handbrake)
  };

  let speed = previous.speed;

  if (input.brake > 0) {
    speed = approachZero(speed, tuning.braking * input.brake * dt);
  } else if (input.reverse) {
    if (speed > 0.15) {
      speed = approachZero(speed, tuning.braking * dt);
    } else {
      speed = Math.max(-tuning.maxReverseSpeed, speed - tuning.reverseAcceleration * dt);
    }
  } else if (input.throttle > 0) {
    if (speed < -0.15) {
      speed = approachZero(speed, tuning.braking * dt);
    } else {
      const speedRatio = clamp(Math.max(0, speed) / tuning.maxForwardSpeed, 0, 1);
      const acceleration = tuning.acceleration * (1 - 0.38 * speedRatio);
      speed = Math.min(tuning.maxForwardSpeed, speed + acceleration * input.throttle * dt);
    }
  }

  const drag = input.handbrake ? tuning.rollingDrag * 2.8 : tuning.rollingDrag;
  if (speed !== 0 && input.brake === 0 && !input.reverse && input.throttle === 0) {
    speed = approachZero(speed, Math.abs(speed) * drag * dt + 0.015 * dt);
  }

  const direction = speed < -0.05 ? -1 : speed > 0.05 ? 1 : 0;
  const steeringAuthority = clamp(Math.abs(speed) / 5, 0, 1);
  const heading = previous.heading +
    input.steer * tuning.steeringRate * steeringAuthority * direction * dt;

  const gear = speed < -0.2
    ? -1
    : speed < 0.8
      ? 0
      : tuning.gears.reduce((selected, threshold, index) =>
          speed >= threshold ? index + 1 : selected, 1);

  const gearStart = gear > 0 ? (tuning.gears[gear - 1] ?? 0) : 0;
  const gearEnd = gear > 0
    ? (tuning.gears[gear] ?? tuning.maxForwardSpeed)
    : tuning.maxForwardSpeed;
  const gearProgress = gear > 0
    ? clamp((speed - gearStart) / Math.max(1, gearEnd - gearStart), 0, 1)
    : 0;
  const rpm = gear === -1
    ? 1100 + Math.abs(speed) / tuning.maxReverseSpeed * 2200
    : gear === 0
      ? 850 + Math.abs(speed) * 80
      : 1600 + gearProgress * 4300;

  return {
    x: previous.x + Math.sin(heading) * speed * dt,
    z: previous.z + Math.cos(heading) * speed * dt,
    heading,
    speed,
    gear,
    rpm: clamp(rpm, 800, 6200)
  };
}

export function formatGear(gear: number): string {
  if (gear < 0) return "R";
  if (gear === 0) return "N";
  return String(gear);
}