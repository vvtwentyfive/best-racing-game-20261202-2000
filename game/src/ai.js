// AI rivals: each follows the racing line toward a lookahead point with its own
// lateral offset and skill, brakes early for curvature, and rubber-bands gently
// so the field stays close for the whole race.
import { AI, CAR } from './config.js';
import { curvatureAhead, pointAhead } from './track.js';

export function createDriver(rng, skill) {
  return {
    skill,
    lateral: rng.range(-42, 42),
    wobblePhase: rng.range(0, Math.PI * 2),
    aggression: rng.range(0.85, 1.1),
  };
}

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Steering + pedals for one AI kart this step. Returns {input, maxSpeed}. */
export function driveAi(car, driver, track, playerProgress, time) {
  const wobble = Math.sin(time * 0.35 + driver.wobblePhase) * 14;
  const target = pointAhead(track, car.sampleIndex, AI.lookahead + car.speed * 0.35, driver.lateral + wobble);
  const want = Math.atan2(target.y - car.y, target.x - car.x);
  const err = angleDelta(want, car.heading);
  const steer = Math.max(-1, Math.min(1, err * 2.4));

  const curve = curvatureAhead(track, car.sampleIndex, AI.brakeLookahead);
  const cornerSpeed = CAR.maxSpeed * Math.max(0.32, 1 - curve * 1.15) * driver.skill;
  const gap = playerProgress - car.progress;
  const band = Math.max(-AI.rubberBand, Math.min(AI.rubberBand, gap / 1500));
  const maxSpeed = CAR.maxSpeed * driver.skill * (1 + band);

  let throttle = 1;
  let brake = 0;
  if (car.speed > cornerSpeed + 12) { throttle = 0; brake = 0.85; }
  else if (car.speed > cornerSpeed) throttle = 0.25;
  if (Math.abs(err) > 1.15) { throttle = 0.3; brake = 0.4; }

  return { input: { steer, throttle, brake, handbrake: Math.abs(err) > 0.85 && car.speed > 190 }, maxSpeed };
}

/** The same driver brain, used to autopilot the player's kart in screenshot scenes. */
export function autopilotInput(car, driver, track, time) {
  return driveAi(car, driver, track, car.progress, time);
}
