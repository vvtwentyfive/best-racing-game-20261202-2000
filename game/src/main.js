// Boot and the one loop: input is read every frame, the race advances in fixed
// 1/60 s steps, and the renderer paints what is there. Screens: title, play,
// paused and the final standings. ?seed=N fixes the grid and AI personalities.
// ?shot=start|play|final|end stages a screenshot scene and sets window.__shotReady.
import { BEST_KEY, CAR, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COUNT, EVENT_FINISH, EVENT_GO, EVENT_LAP, PHASE_FINISHED, PHASE_RACING } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best lap then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = null;

  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Countdown started. 3 laps against 7 rivals.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) announce(audio.toggleMute() ? 'Muted.' : 'Sound on.');
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) startRace();
    else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startRace();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Racing.');
    }
  }

  function step() {
    const player = world.state.player;
    const events = world.step(STEP, input.driving(player.heading));
    if (events & EVENT_COUNT) audio.countdownBeep(false);
    if (events & EVENT_GO) { audio.countdownBeep(true); announce('Go!'); }
    if (events & EVENT_LAP) {
      audio.lapChime();
      announce(`Lap ${player.lap} of 3. Position ${world.state.playerPosition} of 8.`);
    }
    if (events & EVENT_FINISH) {
      audio.finishFanfare();
      screen = SCREEN_OVER;
      if (player.bestLap > 0 && (best === 0 || player.bestLap < best)) {
        best = player.bestLap;
        saveBest(best);
      }
      announce(`Finished ${world.state.playerPosition} of 8.`);
    }
    audio.setEngine(player.speed / CAR.maxSpeed, world.state.phase === PHASE_RACING && screen === SCREEN_PLAY);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (last === null) last = now;
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Harbor Kart Rush. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
