// Keyboard (WASD / arrows / Space handbrake) and mouse (hold = gas, move = steer
// toward the pointer) driving input, plus one-shot actions for pause/mute/restart.

export const ACTION_PAUSE = 1;
export const ACTION_MUTE = 2;
export const ACTION_RESTART = 4;
export const ACTION_CONFIRM = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseDown = false;
  let mouseX = 0;
  let mouseY = 0;
  let mouseSeen = false;

  function onKey(down) {
    return (event) => {
      const code = event.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
      if (down) {
        keys.add(code);
        if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
        if (code === 'KeyM') actions |= ACTION_MUTE;
        if (code === 'KeyR') actions |= ACTION_RESTART;
        if (code === 'Enter' || code === 'Space') actions |= ACTION_CONFIRM;
      } else {
        keys.delete(code);
      }
    };
  }
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));

  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    mouseSeen = true;
    mouseX = event.clientX;
    mouseY = event.clientY;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });
  window.addEventListener('pointermove', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    mouseSeen = true;
  });

  /** Current driving input. `carScreenAngle` steers the mouse toward the pointer. */
  function driving(carScreenAngle) {
    let steer = 0;
    let throttle = 0;
    let brake = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) steer -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) steer += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) throttle = 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) brake = 1;
    const handbrake = keys.has('Space');
    if (mouseDown && mouseSeen) {
      throttle = 1;
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const want = Math.atan2(mouseY - cy, mouseX - cx);
      let delta = want - carScreenAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, delta * 2.2));
    }
    return { steer, throttle, brake, handbrake };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { driving, takeActions };
}
