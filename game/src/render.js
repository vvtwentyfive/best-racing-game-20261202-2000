// All drawing: the harbor circuit (sand runoff, asphalt, red-white kerbs, checkered
// start line), eight distinct karts, drift smoke, the HUD (lap, speed, position,
// lap times, minimap), countdown lights, title, pause and final standings.
import { CAR, CAR_COLORS, FONT, PALETTE, TOTAL_LAPS, VIEW } from './config.js';
import { speedKmh } from './car.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED, formatTime } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function trackPath(ctx, track, offset) {
  ctx.beginPath();
  const s = track.samples;
  ctx.moveTo(s[0].x + s[0].nx * offset, s[0].y + s[0].ny * offset);
  for (let i = 1; i < s.length; i += 1) ctx.lineTo(s[i].x + s[i].nx * offset, s[i].y + s[i].ny * offset);
  ctx.closePath();
}

function drawStartLine(ctx, track) {
  const s0 = track.samples[0];
  const hw = track.halfWidth;
  const cols = 8;
  const rows = 3;
  const cellW = (hw * 2) / cols;
  const cellH = 9;
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(Math.atan2(s0.ty, s0.tx));
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
      ctx.fillRect(-cellH * rows / 2 + r * cellH, -hw + c * cellW, cellH, cellW);
    }
  }
  ctx.fillStyle = '#fff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('START', 46, 10);
  ctx.restore();
}

function drawKart(ctx, car, isPlayer) {
  const colors = CAR_COLORS[car.colorIndex];
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  roundedRect(ctx, -CAR.length / 2 + 2, -CAR.width / 2 + 3, CAR.length, CAR.width, 6);
  ctx.fill();
  ctx.fillStyle = '#15181d';
  const wheelY = CAR.width / 2 - 2;
  ctx.fillRect(-13, -wheelY - 3, 9, 5);
  ctx.fillRect(-13, wheelY - 2, 9, 5);
  ctx.fillRect(6, -wheelY - 3, 9, 5);
  ctx.fillRect(6, wheelY - 2, 9, 5);
  ctx.fillStyle = colors.body;
  roundedRect(ctx, -CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 7);
  ctx.fill();
  const variant = car.colorIndex % 3;
  if (variant === 0) {
    ctx.fillStyle = colors.trim;
    ctx.fillRect(-CAR.length / 2 - 3, -CAR.width / 2 - 2, 6, CAR.width + 4);
  } else if (variant === 1) {
    ctx.strokeStyle = colors.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-4, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = colors.trim;
    ctx.beginPath();
    ctx.moveTo(CAR.length / 2, 0);
    ctx.lineTo(4, -6);
    ctx.lineTo(4, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#1d2733';
  roundedRect(ctx, -6, -6, 13, 12, 4);
  ctx.fill();
  ctx.fillStyle = colors.trim;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (isPlayer) {
    ctx.save();
    ctx.translate(car.x, car.y - 30);
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(-6, -2);
    ctx.lineTo(6, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawMinimap(ctx, state, x, y, w, h) {
  const b = state.track.bounds;
  const sx = w / (b.maxX - b.minX + 120);
  const sy = h / (b.maxY - b.minY + 120);
  const scale = Math.min(sx, sy);
  const ox = x + (w - (b.maxX - b.minX) * scale) / 2 - b.minX * scale;
  const oy = y + (h - (b.maxY - b.minY) * scale) / 2 - b.minY * scale;
  ctx.fillStyle = PALETTE.hudPanel;
  roundedRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#dfe6ee';
  ctx.lineWidth = 5;
  ctx.beginPath();
  const s = state.track.samples;
  ctx.moveTo(s[0].x * scale + ox, s[0].y * scale + oy);
  for (let i = 4; i < s.length; i += 4) ctx.lineTo(s[i].x * scale + ox, s[i].y * scale + oy);
  ctx.closePath();
  ctx.stroke();
  for (const car of state.cars) {
    ctx.fillStyle = CAR_COLORS[car.colorIndex].body;
    ctx.beginPath();
    ctx.arc(car.x * scale + ox, car.y * scale + oy, car === state.player ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (car === state.player) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
}

function drawHud(ctx, state, bestStored) {
  const player = state.player;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudPanel;
  roundedRect(ctx, 16, 14, 252, 104, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`Lap ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 32, 52);
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.fillText(`Pos ${state.playerPosition}/8`, 32, 84);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText(`Time ${formatTime(state.raceTime)}   Lap ${formatTime(player.lapTime)}`, 32, 106);

  ctx.fillStyle = PALETTE.hudPanel;
  roundedRect(ctx, VIEW.width - 268, 14, 252, 104, 12);
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(`${speedKmh(player)}`, VIEW.width - 92, 72);
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('km/h', VIEW.width - 32, 72);
  ctx.font = `15px ${FONT}`;
  const best = player.bestLap > 0 ? player.bestLap : bestStored;
  ctx.fillText(`Best lap ${formatTime(best)}`, VIEW.width - 32, 102);
  ctx.textAlign = 'left';

  drawMinimap(ctx, state, VIEW.width - 268, 130, 252, 196);

  ctx.fillStyle = PALETTE.hudPanel;
  roundedRect(ctx, 16, 130, 252, 196, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('STANDINGS', 32, 156);
  ctx.font = `15px ${FONT}`;
  state.standings.forEach((car, i) => {
    const y = 182 + i * 18;
    ctx.fillStyle = CAR_COLORS[car.colorIndex].body;
    ctx.fillRect(32, y - 11, 12, 12);
    ctx.fillStyle = car === player ? PALETTE.hudAccent : PALETTE.hudText;
    const gap = i === 0 ? 'leader' : `+${Math.max(0, (state.standings[0].progress - car.progress) / 30).toFixed(1)}s`;
    ctx.fillText(`${i + 1}. ${car.name}  ${car.finished ? 'FIN' : gap}`, 52, y);
  });

  ctx.fillStyle = 'rgba(12,16,22,0.55)';
  roundedRect(ctx, 16, VIEW.height - 44, 560, 30, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('WASD / arrows drive · Space handbrake · hold mouse = gas, move = steer · P pause · M mute · R restart', 28, VIEW.height - 24);
}

function drawCountdown(ctx, state) {
  const count = Math.ceil(state.countdown - 0.4);
  ctx.fillStyle = PALETTE.hudPanel;
  roundedRect(ctx, VIEW.width / 2 - 110, 96, 220, 64, 14);
  ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    const lit = count <= 3 - i && state.countdown > 0.4;
    ctx.fillStyle = state.countdown <= 0.4 ? '#37b24d' : lit ? '#e63b2e' : '#3a414d';
    ctx.beginPath();
    ctx.arc(VIEW.width / 2 - 56 + i * 56, 128, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 92px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(state.countdown <= 0.4 ? 'GO!' : `${Math.max(1, count)}`, VIEW.width / 2, 300);
  ctx.textAlign = 'left';
}

function drawStandingsScreen(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,18,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.hudPanel;
  roundedRect(ctx, VIEW.width / 2 - 320, 110, 640, 460, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText('FINISH — FINAL STANDINGS', VIEW.width / 2, 168);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = PALETTE.hudText;
  state.standings.forEach((car, i) => {
    const y = 216 + i * 36;
    ctx.fillStyle = CAR_COLORS[car.colorIndex].body;
    ctx.fillRect(VIEW.width / 2 - 230, y - 16, 20, 20);
    ctx.fillStyle = car === state.player ? PALETTE.hudAccent : PALETTE.hudText;
    ctx.textAlign = 'left';
    const time = car.finished ? formatTime(car.finishTime) : `Lap ${car.lap} · ${formatTime(car.totalTime)}`;
    ctx.fillText(`${i + 1}.  ${car.name}`, VIEW.width / 2 - 196, y);
    ctx.textAlign = 'right';
    ctx.fillText(time, VIEW.width / 2 + 230, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `17px ${FONT}`;
  ctx.fillText(`Your best lap ${formatTime(state.player.bestLap)} · press R or click to race again`, VIEW.width / 2, 540);
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(state, screen, bestStored) {
    const scaleX = canvas.width / VIEW.width;
    const scaleY = canvas.height / VIEW.height;
    const scale = Math.min(scaleX, scaleY);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
    ctx.fillStyle = PALETTE.grassDark;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    const player = state.player;
    const camX = player.x + player.vx * 0.22 - VIEW.width / 2;
    const camY = player.y + player.vy * 0.22 - VIEW.height / 2;
    ctx.save();
    ctx.translate(-camX, -camY);

    const track = state.track;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = PALETTE.sand;
    ctx.lineWidth = track.halfWidth * 2 + 34;
    trackPath(ctx, track, 0);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.asphalt;
    ctx.lineWidth = track.halfWidth * 2;
    trackPath(ctx, track, 0);
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.strokeStyle = PALETTE.kerbRed;
      ctx.lineWidth = 9;
      ctx.setLineDash([26, 26]);
      trackPath(ctx, track, side * (track.halfWidth - 4));
      ctx.stroke();
      ctx.strokeStyle = PALETTE.kerbWhite;
      ctx.lineDashOffset = 26;
      trackPath(ctx, track, side * (track.halfWidth - 4));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }
    ctx.strokeStyle = 'rgba(232,232,232,0.5)';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 22]);
    trackPath(ctx, track, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    drawStartLine(ctx, track);

    for (const p of state.smoke) {
      if (p.life <= 0) continue;
      ctx.fillStyle = `rgba(235,238,240,${Math.min(0.5, p.life * 0.6)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const car of state.cars) drawKart(ctx, car, car === player);

    if (player.speed > 220) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      const back = Math.atan2(player.vy, player.vx);
      for (let i = -2; i <= 2; i += 1) {
        const ox = Math.cos(back + Math.PI / 2) * i * 22;
        const oy = Math.sin(back + Math.PI / 2) * i * 22;
        ctx.beginPath();
        ctx.moveTo(player.x + ox - Math.cos(back) * 30, player.y + oy - Math.sin(back) * 30);
        ctx.lineTo(player.x + ox - Math.cos(back) * 85, player.y + oy - Math.sin(back) * 85);
        ctx.stroke();
      }
    }
    ctx.restore();

    drawHud(ctx, state, bestStored);

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(8,12,18,0.55)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.hudAccent;
      ctx.font = `bold 76px ${FONT}`;
      ctx.fillText('HARBOR KART RUSH', VIEW.width / 2, 280);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `24px ${FONT}`;
      ctx.fillText('3 laps · 8 karts · hairpin + S-curve harbor circuit', VIEW.width / 2, 330);
      ctx.font = `20px ${FONT}`;
      ctx.fillText('Press Enter or click to start the countdown', VIEW.width / 2, 390);
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = `17px ${FONT}`;
      ctx.fillText('Brake early for the hairpin, drift the S-curve with Space, stay off the grass.', VIEW.width / 2, 428);
      ctx.textAlign = 'left';
    }
    if (state.phase === PHASE_COUNTDOWN && screen === SCREEN_PLAY) drawCountdown(ctx, state);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(8,12,18,0.6)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `bold 56px ${FONT}`;
      ctx.fillText('PAUSED', VIEW.width / 2, 340);
      ctx.font = `20px ${FONT}`;
      ctx.fillText('P or Enter to resume', VIEW.width / 2, 384);
      ctx.textAlign = 'left';
    }
    if (screen === SCREEN_OVER || state.phase === PHASE_FINISHED) drawStandingsScreen(ctx, state);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw };
}
