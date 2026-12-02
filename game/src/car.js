// Kart physics: velocity is kept separate from heading so the kart can drift.
// Lateral grip pulls velocity toward the heading; the handbrake cuts grip for a slide.
import { CAR } from './config.js';

export function createCar(x, y, heading, colorIndex, name) {
  return {
    x, y, heading,
    vx: 0, vy: 0,
    steer: 0, throttle: 0, brake: 0, handbrake: false,
    speed: 0, offRoad: false, drifting: false,
    sampleIndex: 0, progress: 0, lap: 1, crossedHalf: false,
    lapTime: 0, bestLap: 0, totalTime: 0, finished: false, finishTime: 0,
    colorIndex, name, smokeTimer: 0,
  };
}

export function resetCar(car, x, y, heading) {
  car.x = x; car.y = y; car.heading = heading;
  car.vx = 0; car.vy = 0; car.speed = 0;
  car.steer = 0; car.throttle = 0; car.brake = 0; car.handbrake = false;
  car.sampleIndex = 0; car.progress = 0; car.lap = 1; car.crossedHalf = false;
  car.lapTime = 0; car.bestLap = 0; car.totalTime = 0;
  car.finished = false; car.finishTime = 0;
}

/** Advance one kart by dt. input: {steer -1..1, throttle 0..1, brake 0..1, handbrake}. */
export function stepCar(car, input, dt, maxSpeed) {
  const fx = Math.cos(car.heading);
  const fy = Math.sin(car.heading);
  const forwardSpeed = car.vx * fx + car.vy * fy;
  const cap = car.offRoad ? Math.min(maxSpeed, CAR.offRoadMax) : maxSpeed;

  if (input.throttle > 0 && forwardSpeed < cap) {
    car.vx += fx * CAR.accel * input.throttle * dt;
    car.vy += fy * CAR.accel * input.throttle * dt;
  }
  if (input.brake > 0) {
    if (forwardSpeed > 8) {
      car.vx -= fx * CAR.brake * input.brake * dt;
      car.vy -= fy * CAR.brake * input.brake * dt;
    } else if (forwardSpeed > -CAR.reverseMax) {
      car.vx -= fx * CAR.accel * 0.6 * input.brake * dt;
      car.vy -= fy * CAR.accel * 0.6 * input.brake * dt;
    }
  }

  const speedAbs = Math.hypot(car.vx, car.vy);
  const steerAuthority = Math.min(1, speedAbs / 90) * (forwardSpeed < -4 ? -1 : 1);
  car.heading += input.steer * CAR.steerRate * steerAuthority * dt;

  const nfx = Math.cos(car.heading);
  const nfy = Math.sin(car.heading);
  const fwd = car.vx * nfx + car.vy * nfy;
  const latX = car.vx - nfx * fwd;
  const latY = car.vy - nfy * fwd;
  const grip = input.handbrake ? CAR.driftGrip : CAR.grip;
  const keep = Math.max(0, 1 - grip * dt);
  car.vx = nfx * fwd + latX * keep;
  car.vy = nfy * fwd + latY * keep;
  car.drifting = Math.hypot(latX, latY) > 55 && speedAbs > 90;

  const dragK = Math.max(0, 1 - CAR.drag * dt * (car.offRoad ? 2.6 : 1));
  car.vx *= dragK;
  car.vy *= dragK;
  const capped = Math.hypot(car.vx, car.vy);
  if (capped > cap + 60) {
    car.vx *= (cap + 60) / capped;
    car.vy *= (cap + 60) / capped;
  }

  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);
  car.steer = input.steer;
  car.throttle = input.throttle;
  car.brake = input.brake;
  car.handbrake = input.handbrake;
}

/** Gentle kart-to-kart bounce: separate overlapping karts and trade a little speed. */
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = CAR.radius * 2;
  if (dist === 0 || dist >= minDist) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const push = (minDist - dist) / 2;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rel < 0) {
    const impulse = -rel * 0.55;
    a.vx -= nx * impulse; a.vy -= ny * impulse;
    b.vx += nx * impulse; b.vy += ny * impulse;
  }
}

export function speedKmh(car) {
  return Math.round(car.speed * CAR.kmhPerPx);
}
