// Race state: countdown lights, laps, positions, timers and the finish.
// Progress is lap * trackLength + arc-length of the nearest centerline sample.
import { CAR_COLORS, COUNTDOWN_SECONDS, FIELD_SIZE, SMOKE_POOL, TOTAL_LAPS } from './config.js';
import { createCar, resetCar, stepCar, collideCars } from './car.js';
import { createDriver, driveAi } from './ai.js';
import { buildTrack, gridSlot, nearestSample } from './track.js';

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

export const EVENT_GO = 1;
export const EVENT_LAP = 2;
export const EVENT_FINISH = 4;
export const EVENT_COUNT = 8;

export function createWorld(rng) {
  const track = buildTrack();
  const order = rng.shuffle([1, 2, 3, 4, 5, 6, 7]);
  const cars = [];
  const drivers = [];
  const playerSlot = 3;
  for (let slot = 0; slot < FIELD_SIZE; slot += 1) {
    const isPlayer = slot === playerSlot;
    const colorIndex = isPlayer ? 0 : order[slot < playerSlot ? slot : slot - 1];
    const g = gridSlot(track, slot);
    const car = createCar(g.x, g.y, g.heading, colorIndex, CAR_COLORS[colorIndex].name);
    car.sampleIndex = g.sampleIndex;
    cars.push(car);
    drivers.push(isPlayer ? null : createDriver(rng, 0.93 + rng.next() * 0.09));
  }
  const player = cars[playerSlot];
  const smoke = [];
  for (let i = 0; i < SMOKE_POOL; i += 1) smoke.push({ x: 0, y: 0, life: 0, size: 0 });

  const state = {
    track, cars, drivers, player, playerSlot, smoke,
    phase: PHASE_COUNTDOWN,
    countdown: COUNTDOWN_SECONDS,
    lastCount: 4,
    time: 0,
    raceTime: 0,
    standings: cars.slice(),
    playerPosition: FIELD_SIZE,
    events: 0,
  };

  function reset() {
    for (let slot = 0; slot < FIELD_SIZE; slot += 1) {
      const g = gridSlot(track, slot);
      resetCar(cars[slot], g.x, g.y, g.heading);
      cars[slot].sampleIndex = g.sampleIndex;
    }
    for (const p of smoke) p.life = 0;
    state.phase = PHASE_COUNTDOWN;
    state.countdown = COUNTDOWN_SECONDS;
    state.lastCount = 4;
    state.time = 0;
    state.raceTime = 0;
    state.standings = cars.slice();
    state.playerPosition = FIELD_SIZE;
    state.events = 0;
  }

  function updateProgress(car) {
    const near = nearestSample(track, car.x, car.y, car.sampleIndex);
    const prevS = track.samples[car.sampleIndex].s;
    car.sampleIndex = near.index;
    car.offRoad = near.dist > track.halfWidth;
    const s = near.sample.s;
    if (s > track.length * 0.45 && s < track.length * 0.6) car.crossedHalf = true;
    if (car.crossedHalf && prevS > track.length * 0.9 && s < track.length * 0.1 && car.speed > 10) {
      car.crossedHalf = false;
      if (car.lapTime > 5) {
        if (car.bestLap === 0 || car.lapTime < car.bestLap) car.bestLap = car.lapTime;
        if (car === player) state.events |= EVENT_LAP;
      }
      car.lapTime = 0;
      if (car.lap >= TOTAL_LAPS) {
        car.finished = true;
        car.finishTime = state.raceTime;
        if (car === player) { state.phase = PHASE_FINISHED; state.events |= EVENT_FINISH; }
      } else {
        car.lap += 1;
      }
    }
    car.progress = (car.lap - 1) * track.length + s + (car.finished ? track.length : 0);
  }

  function emitSmoke(car) {
    car.smokeTimer -= 1;
    if (!car.drifting || car.smokeTimer > 0) return;
    car.smokeTimer = 3;
    for (const p of smoke) {
      if (p.life <= 0) {
        p.x = car.x - Math.cos(car.heading) * 14;
        p.y = car.y - Math.sin(car.heading) * 14;
        p.life = 0.7;
        p.size = 7;
        return;
      }
    }
  }

  function step(dt, playerInput) {
    state.events = 0;
    state.time += dt;
    if (state.phase === PHASE_COUNTDOWN) {
      state.countdown -= dt;
      const count = Math.ceil(state.countdown - 0.4);
      if (count !== state.lastCount && count >= 1 && count <= 3) {
        state.lastCount = count;
        state.events |= EVENT_COUNT;
      }
      if (state.countdown <= 0.4) {
        state.phase = PHASE_RACING;
        state.events |= EVENT_GO;
      }
      return state.events;
    }
    if (state.phase === PHASE_FINISHED) {
      // The player is home; rivals keep racing so the standings fill in with
      // real finish times instead of freezing mid-lap.
      state.raceTime += dt;
      for (let i = 0; i < cars.length; i += 1) {
        const car = cars[i];
        if (car.finished || i === playerSlot) continue;
        car.lapTime += dt;
        car.totalTime += dt;
        const { input, maxSpeed } = driveAi(car, drivers[i], track, player.progress, state.time);
        stepCar(car, input, dt, maxSpeed);
        updateProgress(car);
      }
      for (const p of smoke) if (p.life > 0) p.life -= dt;
      state.standings = cars.slice().sort((a, b) => (b.progress - a.progress) || (a.finishTime - b.finishTime));
      state.playerPosition = state.standings.indexOf(player) + 1;
      return state.events;
    }

    state.raceTime += dt;
    for (let i = 0; i < cars.length; i += 1) {
      const car = cars[i];
      if (car.finished) continue;
      car.lapTime += dt;
      car.totalTime += dt;
      if (i === playerSlot) {
        stepCar(car, playerInput, dt, 335);
      } else {
        const { input, maxSpeed } = driveAi(car, drivers[i], track, player.progress, state.time);
        stepCar(car, input, dt, maxSpeed);
      }
      updateProgress(car);
      emitSmoke(car);
    }
    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) collideCars(cars[i], cars[j]);
    }
    for (const p of smoke) {
      if (p.life > 0) { p.life -= dt; p.size += dt * 16; }
    }
    state.standings = cars.slice().sort((a, b) => (b.progress - a.progress) || (a.finishTime - b.finishTime));
    state.playerPosition = state.standings.indexOf(player) + 1;
    if (cars.every((c) => c.finished)) state.phase = PHASE_FINISHED;
    return state.events;
  }

  return { state, reset, step };
}

export function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
