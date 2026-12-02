// Screenshot scenes behind ?shot=start|play|final|end. Each plays the real race
// forward in fixed steps with the AI brain driving the player's kart, so the frame
// is genuine gameplay and the same seed always gives the same frame.
import { STEP } from './config.js';
import { autopilotInput } from './ai.js';
import { PHASE_FINISHED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const PILOT = { skill: 0.97, lateral: 0, wobblePhase: 0.6, aggression: 1 };

function driveSteps(world, seconds, stopWhen) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { input } = autopilotInput(world.state.player, PILOT, world.state.track, world.state.time);
    world.step(STEP, input);
    if (stopWhen && stopWhen(world.state)) return;
  }
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'start') {
    driveSteps(world, 1.1, null);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'play') {
    driveSteps(world, 33.5, null);
    return { screen: SCREEN_PLAY, best: world.state.player.bestLap };
  }
  if (name === 'final') {
    driveSteps(world, 420, (s) => s.player.lap >= 3 && s.player.lapTime > 6);
    return { screen: SCREEN_PLAY, best: world.state.player.bestLap };
  }
  if (name === 'end') {
    driveSteps(world, 900, (s) => s.cars.every((c) => c.finished));
    return { screen: SCREEN_OVER, best: world.state.player.bestLap };
  }
  driveSteps(world, 1.1, null);
  return { screen: SCREEN_PLAY, best: 0 };
}
