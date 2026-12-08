// Canvas 2D renderer for Dusk Derby — Stick-Figure Soccer 5v5.
// Draws animated themed environments, stick-figure players with state-driven poses,
// rippling goal nets, spinning ball, themed scoreboards, goal bursts, and match overlays.
import { BALL_PHYSICS, FIELD, PITCH, TEAM_HOME, TEAMS } from './config.js';
import { createRandom } from './random.js';
import {
  DEFAULT_THEME, THEME_ORDER, THEMES,
  drawThemeBackground, drawThemeGoalBurst, drawThemePitch, resolveTheme,
} from './themes.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_HALFTIME, PHASE_KICKOFF } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_HALFTIME = 'halftime';
export const SCREEN_FULLTIME = 'fulltime';

const PICKER_PILL_W = 196;
const PICKER_PILL_H = 28;
const PICKER_GAP = 14;
const PICKER_Y = 512;

function getPickerPillRects() {
  const totalW = THEME_ORDER.length * PICKER_PILL_W + (THEME_ORDER.length - 1) * PICKER_GAP;
  const startX = (FIELD.width - totalW) / 2;
  return THEME_ORDER.map((id, idx) => ({
    id, x: startX + idx * (PICKER_PILL_W + PICKER_GAP), y: PICKER_Y, w: PICKER_PILL_W, h: PICKER_PILL_H,
  }));
}

function formatClock(seconds) {
  const clamped = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
}

function drawRoundedRect(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTicketPath(ctx, x, y, w, h, notchR = 7) {
  const cy = y + h * 0.5;
  ctx.beginPath();
  ctx.moveTo(x + 8, y); ctx.lineTo(x + w - 8, y); ctx.quadraticCurveTo(x + w, y, x + w, y + 8);
  ctx.lineTo(x + w, cy - notchR); ctx.arc(x + w, cy, notchR, -Math.PI * 0.5, Math.PI * 0.5, true);
  ctx.lineTo(x + w, y + h - 8); ctx.quadraticCurveTo(x + w, y + h, x + w - 8, y + h);
  ctx.lineTo(x + 8, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - 8);
  ctx.lineTo(x, cy + notchR); ctx.arc(x, cy, notchR, Math.PI * 0.5, -Math.PI * 0.5, true);
  ctx.lineTo(x, y + 8); ctx.quadraticCurveTo(x, y, x + 8, y);
  ctx.closePath();
}

function drawBrushBox(ctx, x, y, w, h, fillColor, strokeColor) {
  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6, y); ctx.lineTo(x + w + 6, y);
  ctx.moveTo(x - 5, y + h); ctx.lineTo(x + w + 5, y + h);
  ctx.moveTo(x, y - 5); ctx.lineTo(x, y + h + 5);
  ctx.moveTo(x + w, y - 5); ctx.lineTo(x + w, y + h + 5);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.38;
  ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  ctx.restore();
}

function drawStarburstPath(ctx, cx, cy, rxOuter, ryOuter, rxInner, ryInner, spikes) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i += 1) {
    const a = (i * Math.PI) / spikes - Math.PI * 0.5;
    const rx = i % 2 === 0 ? rxOuter : rxInner;
    const ry = i % 2 === 0 ? ryOuter : ryInner;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    else ctx.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  ctx.closePath();
}

function drawGlove(ctx, x, y, r, outlineColor) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function limb(ctx, x0, y0, cx, cy, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

function txt(ctx, str, x, y, font, fill, align = 'center') {
  ctx.fillStyle = fill;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas, initialTheme = DEFAULT_THEME) {
  const ctx = canvas.getContext('2d');
  const bgRandom = createRandom(20261209);
  let currentTheme = resolveTheme(initialTheme);

  const kickVisualTimers = new Map();
  let prevElapsed = 0;
  let lastSeenKickPlayer = null;
  let lastSeenCooldown = 0;

  function setTheme(themeId) {
    currentTheme = resolveTheme(themeId);
    return currentTheme;
  }

  function getTheme() {
    return currentTheme;
  }

  function hitTestTitleTheme(x, y) {
    const rects = getPickerPillRects();
    for (let i = 0; i < rects.length; i += 1) {
      const r = rects[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id;
    }
    return null;
  }

  function updateVisualTimers(state) {
    const dt = Math.max(0, Math.min(0.1, state.elapsed - prevElapsed));
    prevElapsed = state.elapsed;
    for (const [id, rem] of kickVisualTimers.entries()) {
      if (rem - dt <= 0) kickVisualTimers.delete(id);
      else kickVisualTimers.set(id, rem - dt);
    }
    const ball = state.ball;
    if (
      ball.owner === null && ball.lastTouchPlayer !== null && ball.pickupCooldown > 0.01
      && (ball.lastTouchPlayer !== lastSeenKickPlayer || ball.pickupCooldown > lastSeenCooldown + 0.04)
    ) {
      kickVisualTimers.set(ball.lastTouchPlayer, 0.28);
    }
    lastSeenKickPlayer = ball.lastTouchPlayer;
    lastSeenCooldown = ball.pickupCooldown;
  }

  function syncCanvasSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(FIELD.width * dpr);
    const targetH = Math.round(FIELD.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawPitchLines(theme) {
    const trace = () => {
      ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
      ctx.beginPath();
      ctx.moveTo(PITCH.centerX, PITCH.top);
      ctx.lineTo(PITCH.centerX, PITCH.bottom);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(PITCH.centerX, PITCH.centerY, PITCH.centerCircleRadius, 0, Math.PI * 2);
      ctx.stroke();

      const penY = PITCH.centerY - PITCH.penaltyHeight / 2;
      const goalAreaY = PITCH.centerY - PITCH.goalAreaHeight / 2;
      ctx.strokeRect(PITCH.left, penY, PITCH.penaltyWidth, PITCH.penaltyHeight);
      ctx.strokeRect(PITCH.right - PITCH.penaltyWidth, penY, PITCH.penaltyWidth, PITCH.penaltyHeight);
      ctx.strokeRect(PITCH.left, goalAreaY, PITCH.goalAreaWidth, PITCH.goalAreaHeight);
      ctx.strokeRect(PITCH.right - PITCH.goalAreaWidth, goalAreaY, PITCH.goalAreaWidth, PITCH.goalAreaHeight);

      ctx.beginPath(); ctx.arc(PITCH.left + 114, PITCH.centerY, 68, -0.66, 0.66); ctx.stroke();
      ctx.beginPath(); ctx.arc(PITCH.right - 114, PITCH.centerY, 68, Math.PI - 0.66, Math.PI + 0.66); ctx.stroke();

      const cr = 18;
      ctx.beginPath(); ctx.arc(PITCH.left, PITCH.top, cr, 0, Math.PI * 0.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(PITCH.right, PITCH.top, cr, Math.PI * 0.5, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(PITCH.left, PITCH.bottom, cr, -Math.PI * 0.5, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(PITCH.right, PITCH.bottom, cr, Math.PI, Math.PI * 1.5); ctx.stroke();
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (theme.lineStyle === 'arcade') {
      ctx.strokeStyle = 'rgba(12, 48, 52, 0.44)';
      ctx.lineWidth = theme.lineWidth + 2.2;
      trace();
    }
    ctx.strokeStyle = theme.lineColor;
    ctx.lineWidth = theme.lineWidth;
    trace();
    if (theme.lineStyle === 'brush') {
      ctx.translate(0.9, 0.7);
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.6;
      trace();
      ctx.translate(-0.9, -0.7);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = theme.lineColor;
    // NOTE: one beginPath per spot — several arcs in a single path are
    // joined by straight lines, and fill() would paint the band between
    // the spots instead of just the spots.
    for (const [sx, sy, sr] of [
      [PITCH.centerX, PITCH.centerY, 4.6],
      [PITCH.left + 114, PITCH.centerY, 3.8],
      [PITCH.right - 114, PITCH.centerY, 3.8],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGoal(side, state, theme) {
    const isLeft = side === 0;
    const x = isLeft ? PITCH.left - PITCH.goalDepth : PITCH.right;
    const y = PITCH.goalTop;
    const w = PITCH.goalDepth;
    const h = PITCH.goalMouth;
    const ripple = state.goalSide === side ? state.netRipple : 0;
    const wavePhase = state.elapsed * 26;

    ctx.fillStyle = theme.goalInterior;
    ctx.fillRect(x, y, w, h);
    if (ripple > 0.01) {
      ctx.fillStyle = isLeft ? TEAMS[1].shirt : TEAMS[0].shirt;
      ctx.globalAlpha = ripple * 0.28;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = theme.netColor;
    ctx.lineWidth = 1.2;
    for (let gx = x + 12; gx < x + w; gx += 12) {
      ctx.beginPath();
      for (let gy = y; gy <= y + h; gy += 15) {
        const off = ripple > 0 ? Math.sin(wavePhase + gy * 0.08) * ripple * 5.8 : 0;
        if (gy === y) ctx.moveTo(gx + off, gy);
        else ctx.lineTo(gx + off, gy);
      }
      ctx.stroke();
    }
    for (let gy = y + 12; gy < y + h; gy += 12) {
      ctx.beginPath();
      for (let gx = x; gx <= x + w; gx += 14) {
        const fade = isLeft ? (PITCH.left - gx) / w : (gx - PITCH.right) / w;
        const off = ripple > 0 ? Math.sin(wavePhase + gx * 0.14) * ripple * 5.2 * fade : 0;
        if (gx === x) ctx.moveTo(gx, gy + off);
        else ctx.lineTo(gx, gy + off);
      }
      ctx.stroke();
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const traceFrame = () => {
      ctx.beginPath();
      if (isLeft) { ctx.moveTo(PITCH.left, y); ctx.lineTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(PITCH.left, y + h); }
      else { ctx.moveTo(PITCH.right, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(PITCH.right, y + h); }
      ctx.stroke();
    };
    ctx.strokeStyle = theme.postOutline; ctx.lineWidth = 6.2; traceFrame();
    ctx.strokeStyle = theme.postColor; ctx.lineWidth = 3.6; traceFrame();

    ctx.strokeStyle = isLeft ? theme.goalAccentHome : theme.goalAccentAway;
    ctx.lineWidth = 2.8;
    const backX = isLeft ? x + 2 : x + w - 2;
    ctx.beginPath(); ctx.moveTo(backX, y + 3); ctx.lineTo(backX, y + h - 3); ctx.stroke();

    const postX = isLeft ? PITCH.left : PITCH.right;
    for (const py of [y, y + h]) {
      ctx.fillStyle = theme.postOutline;
      ctx.beginPath(); ctx.arc(postX + 1, py + 1.5, PITCH.postRadius + 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = theme.postColor;
      ctx.beginPath(); ctx.arc(postX, py, PITCH.postRadius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawClickTarget(state, ui, theme) {
    if (!ui || !ui.clickTarget || ui.demo) return;
    const controlled = state.players[state.controlledId];
    if (!controlled) return;
    const { x, y } = ui.clickTarget;

    ctx.save();
    ctx.strokeStyle = theme.controlRing;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(controlled.x, controlled.y + 12); ctx.lineTo(x, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(x, y, 8 + Math.sin(state.elapsed * 8) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawStickPlayer(player, isControlled, state, ui, theme) {
    const teamDef = TEAMS[player.team];
    const isGk = player.role === 'GK';
    const shirt = isGk ? teamDef.gkShirt : teamDef.shirt;
    const ink = theme.inkColor;
    const t = state.elapsed;
    const speed = Math.hypot(player.vx, player.vy);
    const ball = state.ball;
    const isCarrier = ball.owner === player.id;
    const isCharging = isControlled && ui && ui.charge > 0.05;
    const distToBall = Math.hypot(ball.x - player.x, ball.y - player.y);
    const recentKick = ball.lastTouchPlayer === player.id && ball.owner === null
      && (ball.pickupCooldown > 0.01 || (kickVisualTimers.get(player.id) || 0) > 0 || (ball.shotByTeam === player.team && distToBall < 145));

    const scoringTeam = state.lastScorer ? state.lastScorer.team : TEAM_HOME;
    const isCelebrating = (state.phase === PHASE_GOAL || state.goalFlash > 0) && player.team === scoringTeam && !isGk;
    const isGkDive = isGk && player.diveTimer > 0;
    const isTackling = !isGk && player.tackleTimer > 0;

    const cosFace = Math.cos(player.facing);
    const dir = Math.abs(cosFace) > 0.12 ? (cosFace >= 0 ? 1 : -1) : (teamDef.attackDir > 0 ? 1 : -1);
    const footY = player.y + 15;

    // Ground shadow & dive/tackle streak.
    ctx.fillStyle = theme.shadowColor;
    ctx.beginPath();
    ctx.ellipse(player.x, isGkDive ? player.y + 12 : footY + 2, isGkDive ? 23 : 13.5, isGkDive ? 8 : 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (player.tackleTimer > 0 || player.diveTimer > 0) {
      ctx.save();
      ctx.strokeStyle = shirt;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(player.x - player.vx * 0.06, player.y - player.vy * 0.06);
      ctx.stroke();
      ctx.restore();
    }

    // Controlled player ground ring & stamina arc.
    if (isControlled) {
      const pulse = 1 + Math.sin(t * 6) * 0.05;
      const rx = 20 * pulse;
      const ry = 9.5 * pulse;
      ctx.save();
      ctx.strokeStyle = theme.controlRingTrack;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(player.x, footY + 1, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = player.stamina > 0.45 ? theme.controlRing : player.stamina > 0.22 ? '#f5b82e' : '#e84343';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(player.x, footY + 1, rx, ry, 0, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.max(0.03, player.stamina));
      ctx.stroke();
      ctx.restore();
    }

    const drawTorso = (cx, cy, tilt) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.strokeStyle = theme.torsoHalo;
      ctx.lineWidth = 3.2;
      drawRoundedRect(ctx, -7.25, -10.25, 14.5, 20.5, 7.25);
      ctx.stroke();
      ctx.fillStyle = shirt;
      ctx.strokeStyle = theme.torsoOutline;
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, -6.75, -9.75, 13.5, 19.5, 6.75);
      ctx.fill();
      ctx.stroke();
      if (isGk) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-4, -8.25, 8, 2.2); }
      txt(ctx, String(player.number), 0, 1, `800 10px ${theme.fontUi}`, '#ffffff');
      ctx.restore();
    };

    const drawHead = (hx, hy, smiling = false) => {
      ctx.save();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(hx, hy, 5.8, 0, Math.PI * 2); ctx.fill();
      if (smiling) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(hx, hy + 0.8, 2.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
      ctx.restore();
    };

    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (isGkDive) {
      // Goalkeeper horizontal dive with outstretched arms & white gloves.
      const fallbackAngle = Math.abs(player.vy) > 30 ? (player.vy > 0 ? Math.PI * 0.44 : -Math.PI * 0.44) : (dir > 0 ? 0 : Math.PI);
      const bodyAngle = Math.abs(player.vx) > 20 || Math.abs(player.vy) > 20 ? Math.atan2(player.vy, player.vx) : fallbackAngle;
      ctx.translate(player.x, player.y + 1);
      ctx.rotate(bodyAngle);
      limb(ctx, -9, -3, -18, -7, -25, -4);
      limb(ctx, -9, 3, -17, 7, -24, 5);
      limb(ctx, 8, -4.5, 16, -7, 23, -5.5);
      limb(ctx, 8, 4.5, 16, 7, 23, 5.5);
      drawGlove(ctx, 24.5, -5.5, 4.3, ink);
      drawGlove(ctx, 24.5, 5.5, 4.3, ink);
      drawTorso(0, 0, Math.PI * 0.5);
      drawHead(15.5, 0);
    } else if (isCelebrating) {
      // Goal celebration: jumping bob with arms raised high & smiling face.
      const jump = Math.abs(Math.sin(t * 9.2 + player.id * 1.4)) * 10;
      ctx.translate(player.x, player.y - 3 - jump);
      ctx.rotate(Math.sin(t * 7.5 + player.id) * 0.08);
      limb(ctx, -3.5, 8.5, -7, 16, -11, 20);
      limb(ctx, 3.5, 8.5, 7, 16, 10, 21);
      limb(ctx, -5.5, -5.5, -11, -15, -14, -24);
      limb(ctx, 5.5, -5.5, 11, -15, 14, -24);
      drawTorso(0, 0, 0);
      drawHead(0, -16, true);
    } else if (isTackling) {
      // Low slide-tackle lunge.
      ctx.translate(player.x, player.y + 3);
      limb(ctx, dir * 3, 6, dir * 12, 8.5, dir * 20, 11);
      limb(ctx, -dir * 3, 6, -dir * 12, 9, -dir * 15, 12);
      limb(ctx, -dir * 4, -4, -dir * 12, -2, -dir * 16, 4);
      limb(ctx, dir * 4, -4, dir * 10, -9, dir * 15, -6);
      drawTorso(0, -1, -dir * 0.42);
      drawHead(-dir * 6.5, -15);
    } else if (isCharging || recentKick) {
      // Shooting: wind-up when charging, high extended kick follow-through after release.
      const follow = recentKick ? 1 : -1;
      ctx.translate(player.x, player.y - 3);
      limb(ctx, -dir * 2.5, 8.5, -dir * 4.5, 14.5, -dir * 3.5, 19.5);
      if (follow > 0) limb(ctx, dir * 2.5, 8, dir * 12, 8.5, dir * 20, 3.5);
      else limb(ctx, dir * 2.5, 8, -dir * 10, 11.5, -dir * 16, 8);
      limb(ctx, -dir * 5.5, -5, -dir * 13, -3, -dir * 15, 3);
      limb(ctx, dir * 5.5, -5, dir * 12, -10, dir * 15, -14);
      if (isGk) { drawGlove(ctx, -dir * 15, 3, 3.1, ink); drawGlove(ctx, dir * 15, -14, 3.1, ink); }
      const lean = follow > 0 ? -dir * 0.14 : dir * 0.1;
      drawTorso(0, 0, lean);
      drawHead(lean * 14, -15.5);
    } else if (isCarrier) {
      // Dribbling: quick close steps, leaning over the ball.
      const stride = Math.sin(player.stridePhase * 1.45);
      ctx.translate(player.x, player.y - 3 - Math.abs(stride) * 2.1);
      limb(ctx, -dir * 2.5, 8.5, -dir * 4, 14.5, -dir * (4 + stride * 3), 19);
      limb(ctx, dir * 2.5, 8.5, dir * 9, 12.5, dir * (11.5 + stride * 4.5), 16.5 - Math.max(0, stride) * 3.5);
      limb(ctx, -dir * 5.5, -5.5, -dir * 12, -1, -dir * 11, 5.5);
      limb(ctx, dir * 5.5, -5.5, dir * 12, -2, dir * 12, 4.5);
      if (isGk) { drawGlove(ctx, -dir * 11, 5.5, 3.1, ink); drawGlove(ctx, dir * 12, 4.5, 3.1, ink); }
      drawTorso(0, 0, dir * 0.18);
      drawHead(dir * 4.5, -15.5);
    } else if (speed > 18) {
      // Running mid-stride: alternating curved legs & opposite pumping arms.
      const swing = Math.sin(player.stridePhase * 1.15);
      const legA = swing * 12.5;
      const legB = -swing * 12.5;
      const armA = -swing * 10.5;
      const armB = swing * 10.5;
      ctx.translate(player.x, player.y - 3 - Math.abs(swing) * 2.8);
      limb(ctx, -dir * 2, 8.5, legA * 0.55 + dir * 2, 13.5, legA, 19.5 - Math.max(0, -swing) * 4.5);
      limb(ctx, dir * 2, 8.5, legB * 0.55 + dir * 2, 13.5, legB, 19.5 - Math.max(0, swing) * 4.5);
      limb(ctx, -dir * 5, -5.5, armA * 0.5 - dir * 5, 0.5, armA - dir * 2, 2.5 - Math.max(0, armA * dir) * 0.25);
      limb(ctx, dir * 5, -5.5, armB * 0.5 + dir * 5, 0.5, armB + dir * 2, 2.5 - Math.max(0, armB * dir) * 0.25);
      if (isGk) { drawGlove(ctx, armA - dir * 2, 2.5, 3.1, ink); drawGlove(ctx, armB + dir * 2, 2.5, 3.1, ink); }
      const lean = dir * Math.min(0.24, 0.1 + speed * 0.0005);
      drawTorso(0, 0, lean);
      drawHead(lean * 22, -15.5);
    } else {
      // Idle ready stance with gentle breathing bob.
      const bob = Math.sin(t * 3.1 + player.id * 1.2) * 1.2;
      const handY = isGk ? -2 : 5.5;
      ctx.translate(player.x, player.y - 3 + bob);
      limb(ctx, -3.5, 8.5, -6, 14, -6.5, 19.5 - bob * 0.5);
      limb(ctx, 3.5, 8.5, 6, 14, 6.5, 19.5 - bob * 0.5);
      limb(ctx, -5.5, -5.5, -11.5, -1, -11, handY);
      limb(ctx, 5.5, -5.5, 11.5, -1, 11, handY);
      if (isGk) { drawGlove(ctx, -11, handY, 3.4, ink); drawGlove(ctx, 11, handY, 3.4, ink); }
      drawTorso(0, 0, 0);
      drawHead(0, -15.8);
    }
    ctx.restore();

    // Overhead chevron for controlled player.
    if (isControlled) {
      const cy = player.y - 34 + Math.sin(t * 7) * 2;
      ctx.save();
      ctx.fillStyle = theme.controlRing;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(player.x, cy + 7); ctx.lineTo(player.x - 6.5, cy - 2.5); ctx.lineTo(player.x + 6.5, cy - 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Shot charge meter beneath feet when charging.
    if (isCharging) {
      const bx = player.x - 24;
      const by = footY + 12;
      drawRoundedRect(ctx, bx - 1.5, by - 1.5, 51, 10, 4);
      ctx.fillStyle = ink;
      ctx.fill();
      const grad = ctx.createLinearGradient(bx, by, bx + 48, by);
      grad.addColorStop(0, '#f5c644'); grad.addColorStop(0.55, '#e87a38'); grad.addColorStop(1, '#e83f48');
      drawRoundedRect(ctx, bx, by, Math.max(4, 48 * ui.charge), 7, 3);
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }

  function drawBall(state, theme) {
    const ball = state.ball;
    const speed = Math.hypot(ball.vx, ball.vy);
    const r = BALL_PHYSICS.radius * (1 + Math.min(ball.z, 120) * 0.0045);

    if (speed > 360 && ball.owner === null) {
      const grad = ctx.createLinearGradient(ball.x, ball.y - ball.z * 0.45, ball.x - ball.vx * 0.075, ball.y - ball.vy * 0.075 - ball.z * 0.45);
      grad.addColorStop(0, ball.lastTouchTeam === TEAM_HOME ? theme.ballTrailHome : theme.ballTrailAway);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.strokeStyle = grad;
      ctx.globalAlpha = 0.58;
      ctx.lineWidth = r * 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y - ball.z * 0.45);
      ctx.lineTo(ball.x - ball.vx * 0.068, ball.y - ball.vy * 0.068 - ball.z * 0.45);
      ctx.stroke();
      ctx.restore();
    }

    const sScale = Math.max(0.58, 1 - ball.z * 0.004);
    ctx.fillStyle = theme.shadowColor;
    ctx.beginPath();
    ctx.ellipse(ball.x + 2 + ball.z * 0.14, ball.y + 4.5 + ball.z * 0.08, BALL_PHYSICS.radius * 1.05 * sScale, BALL_PHYSICS.radius * 0.72 * sScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(ball.x, ball.y - ball.z * 0.42);
    ctx.fillStyle = theme.ballFill;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
    ctx.rotate(ball.spinAngle);
    ctx.fillStyle = theme.ballPanel;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.32, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = theme.ballOutline;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.32, r * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawScoreboard(state, screen, ui, theme) {
    const sb = theme.scoreboard;
    const w = 680;
    const h = 62;
    const x = (FIELD.width - w) / 2;
    const y = 10;
    const clockW = 148;
    const clockX = FIELD.width / 2 - clockW / 2;

    let halfLabel = state.half === 1 ? '1ST HALF' : '2ND HALF';
    if (screen === SCREEN_FULLTIME || state.phase === PHASE_FULLTIME) halfLabel = 'FULL TIME';
    else if (screen === SCREEN_HALFTIME || state.phase === PHASE_HALFTIME) halfLabel = 'HALF TIME';
    else if (state.phase === PHASE_KICKOFF) halfLabel = state.half === 1 ? '1ST • KICKOFF' : '2ND • KICKOFF';
    else if (state.phase === PHASE_GOAL) halfLabel = 'GOAL!';

    ctx.save();
    if (sb.style === 'ticket') {
      ctx.fillStyle = 'rgba(34, 16, 12, 0.24)';
      drawTicketPath(ctx, x + 2, y + 4, w, h, 8); ctx.fill();
      drawTicketPath(ctx, x, y, w, h, 8);
      ctx.fillStyle = sb.bg; ctx.fill();
      ctx.strokeStyle = sb.border; ctx.lineWidth = 2.4; ctx.stroke();
      drawRoundedRect(ctx, x + 12, y + 5, w - 24, h - 10, 4);
      ctx.strokeStyle = sb.borderAccent; ctx.lineWidth = 1.1; ctx.stroke();

      drawRoundedRect(ctx, x + 18, y + 11, 8, h - 22, 3); ctx.fillStyle = TEAMS[0].shirt; ctx.fill();
      drawRoundedRect(ctx, x + w - 26, y + 11, 8, h - 22, 3); ctx.fillStyle = TEAMS[1].shirt; ctx.fill();
      drawRoundedRect(ctx, clockX, y + 8, clockW, h - 16, 6);
      ctx.fillStyle = sb.clockBg; ctx.fill();
      ctx.strokeStyle = sb.borderAccent; ctx.lineWidth = 1; ctx.stroke();

      if (state.phase === PHASE_GOAL || state.goalFlash > 0) {
        drawTicketPath(ctx, FIELD.width / 2 - 72, y + h - 4, 144, 20, 4);
        ctx.fillStyle = sb.goalRibbonBg; ctx.fill();
        ctx.strokeStyle = sb.bg; ctx.lineWidth = 1.4; ctx.stroke();
        txt(ctx, 'GOAL!', FIELD.width / 2, y + h + 6.5, `900 12px ${theme.fontUi}`, sb.goalRibbonText);
      }
    } else if (sb.style === 'brush') {
      drawBrushBox(ctx, x, y, w, h, sb.bg, sb.border);
      ctx.fillStyle = TEAMS[0].shirt; ctx.fillRect(x + 8, y + 9, 7, h - 18);
      ctx.fillStyle = TEAMS[1].shirt; ctx.fillRect(x + w - 15, y + 9, 7, h - 18);
      ctx.fillStyle = sb.clockBg; ctx.fillRect(clockX, y + 7, clockW, h - 14);
      ctx.strokeStyle = sb.border; ctx.lineWidth = 1.5; ctx.strokeRect(clockX, y + 7, clockW, h - 14);
    } else {
      drawRoundedRect(ctx, x + 5, y + 5, w, h, 10); ctx.fillStyle = '#161624'; ctx.fill();
      drawRoundedRect(ctx, x, y, w, h, 10);
      ctx.fillStyle = sb.bg; ctx.fill();
      ctx.strokeStyle = sb.border; ctx.lineWidth = 3.5; ctx.stroke();
      drawRoundedRect(ctx, x + 7, y + 6, w - 14, h - 12, 6);
      ctx.fillStyle = sb.innerBg; ctx.fill();
      ctx.strokeStyle = '#161624'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = TEAMS[0].shirt; ctx.fillRect(x + 12, y + 11, 8, h - 22);
      ctx.fillStyle = TEAMS[1].shirt; ctx.fillRect(x + w - 20, y + 11, 8, h - 22);
      drawRoundedRect(ctx, clockX - 1, y + 9, clockW + 2, h - 18, 5);
      ctx.fillStyle = sb.clockBg; ctx.fill();
      ctx.strokeStyle = '#161624'; ctx.lineWidth = 2; ctx.stroke();
    }

    txt(ctx, TEAMS[0].shortName, x + 36, y + 25, `900 22px ${theme.fontUi}`, sb.homeColor, 'left');
    txt(ctx, 'HOME  •  INDIGO', x + 36, y + 45, `700 10.5px ${theme.fontUi}`, sb.textMuted, 'left');
    txt(ctx, String(state.score.home), clockX - 24, y + h / 2 + 1, `900 36px ${theme.fontUi}`, sb.textMain, 'right');

    txt(ctx, String(state.score.away), clockX + clockW + 24, y + h / 2 + 1, `900 36px ${theme.fontUi}`, sb.textMain, 'left');
    txt(ctx, TEAMS[1].shortName, x + w - 36, y + 25, `900 22px ${theme.fontUi}`, sb.awayColor, 'right');
    txt(ctx, 'AWAY  •  CORAL', x + w - 36, y + 45, `700 10.5px ${theme.fontUi}`, sb.textMuted, 'right');

    txt(ctx, formatClock(state.clock), FIELD.width / 2, y + 24, `900 25px ${theme.fontUi}`, sb.clockText);
    txt(ctx, halfLabel, FIELD.width / 2, y + 45, `800 10.5px ${theme.fontUi}`, state.phase === PHASE_GOAL ? sb.statusColor : sb.textMuted);

    if (ui && ui.demo) {
      drawRoundedRect(ctx, 22, 18, 112, 26, 6);
      ctx.fillStyle = theme.panel.bg; ctx.fill();
      ctx.strokeStyle = theme.panel.border; ctx.lineWidth = 1.8; ctx.stroke();
      txt(ctx, 'DEMO MODE', 78, 31, `800 11.5px ${theme.fontUi}`, theme.panel.titleColor);
    }
    if (ui && ui.muted) {
      drawRoundedRect(ctx, FIELD.width - 116, 18, 94, 26, 6);
      ctx.fillStyle = theme.panel.bg; ctx.fill();
      ctx.strokeStyle = theme.accentSecondary; ctx.lineWidth = 1.8; ctx.stroke();
      txt(ctx, 'MUTED (M)', FIELD.width - 69, 31, `800 11.5px ${theme.fontUi}`, theme.accentSecondary);
    }
    ctx.restore();
  }

  function drawShotChargeHud(ui, theme) {
    if (!ui || ui.charge <= 0.01) return;
    const w = 224;
    const h = 24;
    const x = (FIELD.width - w) / 2;
    const y = PITCH.bottom + 18;
    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = theme.panel.bg; ctx.fill();
    ctx.strokeStyle = theme.panel.border; ctx.lineWidth = 1.8; ctx.stroke();

    const grad = ctx.createLinearGradient(x + 6, y, x + w - 6, y);
    grad.addColorStop(0, TEAMS[0].shirt); grad.addColorStop(0.55, '#f4b838'); grad.addColorStop(1, TEAMS[1].shirt);
    drawRoundedRect(ctx, x + 5, y + 5, Math.max(8, (w - 10) * ui.charge), h - 10, 4);
    ctx.fillStyle = grad; ctx.fill();

    ctx.strokeStyle = theme.inkColor;
    ctx.lineWidth = 2.4;
    ctx.font = `900 11px ${theme.fontUi}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = `SHOT POWER  ${Math.round(ui.charge * 100)}%`;
    ctx.strokeText(label, FIELD.width / 2, y + h / 2 + 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, FIELD.width / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  function drawGoalBanner(state, theme) {
    if (state.goalFlash <= 0) return;
    const scorer = state.lastScorer;
    const isHome = !scorer || scorer.team === TEAM_HOME;
    const teamName = isHome ? TEAMS[0].name : TEAMS[1].name;
    const sub = scorer ? `#${scorer.number} ${scorer.name}  •  ${teamName}` : teamName;
    const bn = theme.banner;
    const pulse = 1 + Math.sin(state.elapsed * 16) * 0.035;

    ctx.save();
    ctx.translate(FIELD.width / 2, 176);
    ctx.scale(pulse, pulse);

    if (bn.style === 'starburst') {
      drawStarburstPath(ctx, 5, 6, 212, 82, 166, 56, 18); ctx.fillStyle = '#161624'; ctx.fill();
      drawStarburstPath(ctx, 0, 0, 212, 82, 166, 56, 18);
      ctx.fillStyle = bn.border; ctx.fill(); ctx.strokeStyle = '#161624'; ctx.lineWidth = 3; ctx.stroke();
      drawStarburstPath(ctx, 0, 0, 192, 68, 152, 46, 18); ctx.fillStyle = bn.bg; ctx.fill();

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `900 54px ${theme.fontDisplay}`;
      ctx.fillStyle = '#161624'; ctx.fillText('GOAL!', 4, -4);
      ctx.strokeStyle = '#161624'; ctx.lineWidth = 5; ctx.strokeText('GOAL!', 0, -8);
      ctx.fillStyle = bn.titleColor; ctx.fillText('GOAL!', 0, -8);

      drawRoundedRect(ctx, -172, 34, 344, 30, 8);
      ctx.fillStyle = '#fbf6e2'; ctx.fill(); ctx.strokeStyle = '#161624'; ctx.lineWidth = 2.4; ctx.stroke();
      txt(ctx, sub, 0, 49.5, `900 15px ${theme.fontUi}`, isHome ? TEAMS[0].shirt : TEAMS[1].shirt);
    } else if (bn.style === 'ink') {
      drawBrushBox(ctx, -234, -52, 468, 104, bn.bg, bn.border);
      ctx.fillStyle = 'rgba(201, 56, 40, 0.14)';
      // NOTE: one beginPath per blob — two arcs in a single path are
      // joined by straight lines, and fill() would paint the band
      // between the blobs across the banner.
      for (const [bx, by, br] of [[-115, -8, 34], [124, 12, 26]]) {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      txt(ctx, 'GOAL!', 0, -10, `900 italic 54px ${theme.fontDisplay}`, bn.titleColor);
      txt(ctx, sub, 0, 30, `800 16px ${theme.fontUi}`, bn.subColor);
    } else {
      ctx.fillStyle = 'rgba(34, 14, 10, 0.34)';
      drawTicketPath(ctx, -240, -47, 486, 104, 11); ctx.fill();
      drawTicketPath(ctx, -243, -52, 486, 104, 11);
      ctx.fillStyle = bn.bg; ctx.fill(); ctx.strokeStyle = bn.border; ctx.lineWidth = 3; ctx.stroke();
      drawRoundedRect(ctx, -227, -44, 454, 88, 6);
      ctx.strokeStyle = bn.accent; ctx.lineWidth = 1.4; ctx.stroke();
      txt(ctx, 'GOAL!', 0, -10, `900 50px ${theme.fontDisplay}`, bn.titleColor);
      txt(ctx, sub, 0, 30, `800 16px ${theme.fontUi}`, bn.subColor);
    }
    ctx.restore();
  }

  function drawThemedPanel(x, y, w, h, theme) {
    const pn = theme.panel;
    if (theme.id === 'ink') {
      drawBrushBox(ctx, x, y, w, h, pn.bg, pn.border);
    } else if (theme.id === 'arcade') {
      drawRoundedRect(ctx, x + 5, y + 5, w, h, 12); ctx.fillStyle = '#161624'; ctx.fill();
      drawRoundedRect(ctx, x, y, w, h, 12);
      ctx.fillStyle = pn.bg; ctx.fill(); ctx.strokeStyle = pn.border; ctx.lineWidth = 3.2; ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(34, 15, 11, 0.25)';
      drawTicketPath(ctx, x + 3, y + 4, w, h, 10); ctx.fill();
      drawTicketPath(ctx, x, y, w, h, 10);
      ctx.fillStyle = pn.bg; ctx.fill(); ctx.strokeStyle = pn.border; ctx.lineWidth = 2.4; ctx.stroke();
    }
  }

  function drawTitleOverlay(state, ui, theme) {
    const pn = theme.panel;
    const topX = (FIELD.width - 600) / 2;
    drawThemedPanel(topX, 96, 600, 96, theme);
    txt(ctx, 'DUSK DERBY', FIELD.width / 2, 133, `900 42px ${theme.fontDisplay}`, pn.titleColor);
    ctx.fillStyle = theme.accentSecondary;
    ctx.fillRect(topX + 92, 157, 416, 3);
    txt(ctx, 'Stick-Figure Soccer 5v5  —  TIDE vs SUN', FIELD.width / 2, 176, `800 14.5px ${theme.fontUi}`, pn.textColor);

    const botX = (FIELD.width - 736) / 2;
    const botY = 500;
    drawThemedPanel(botX, botY, 736, 148, theme);

    const pills = getPickerPillRects();
    for (let i = 0; i < pills.length; i += 1) {
      const r = pills[i];
      const item = THEMES[r.id];
      const active = item.id === theme.id;
      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 7);
      ctx.fillStyle = active ? pn.pillActiveBg : pn.pillBg; ctx.fill();
      ctx.strokeStyle = active ? theme.accentSecondary : pn.pillBorder;
      ctx.lineWidth = active ? 2.4 : 1.4;
      ctx.stroke();
      txt(ctx, `[${item.keyHint}] ${item.badge} · ${item.label}`, r.x + r.w / 2, r.y + r.h / 2 + 0.5, `${active ? '900' : '700'} 12.5px ${theme.fontUi}`, active ? pn.pillActiveText : pn.pillText);
    }

    txt(ctx, 'WASD / Arrows: Move   •   Space (Hold/Release): Shoot / Tackle   •   X: Pass   •   Shift: Sprint', FIELD.width / 2, botY + 54, `700 13.5px ${theme.fontUi}`, pn.textColor);
    txt(ctx, 'Click: Pass / Move   •   1 / 2 / 3 or T: Switch Theme   •   P: Pause   •   R: Restart   •   M: Mute', FIELD.width / 2, botY + 72, `600 12.5px ${theme.fontUi}`, pn.mutedColor);

    const pulse = 0.96 + Math.sin(state.elapsed * 5.2) * 0.04;
    ctx.save();
    ctx.translate(FIELD.width / 2, botY + 103);
    ctx.scale(pulse, pulse);
    drawRoundedRect(ctx, -184, -17, 368, 34, 9);
    ctx.fillStyle = pn.ctaBg; ctx.fill(); ctx.strokeStyle = pn.ctaBorder; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, 'PRESS SPACE OR CLICK TO KICK OFF', 0, 1, `900 15px ${theme.fontUi}`, pn.ctaText);
    ctx.restore();

    const bestText = ui && ui.bestLabel ? `   •   Best: ${ui.bestLabel}` : '';
    txt(ctx, `AI Demo: ?demo=1   •   Theme URL: ?theme=dusk|ink|arcade${bestText}`, FIELD.width / 2, botY + 134, `600 11.5px ${theme.fontUi}`, pn.mutedColor);
  }

  function drawPausedOverlay(theme) {
    const pn = theme.panel;
    const x = (FIELD.width - 436) / 2;
    const y = (FIELD.height - 182) / 2;
    drawThemedPanel(x, y, 436, 182, theme);
    txt(ctx, 'PAUSED', FIELD.width / 2, y + 50, `900 36px ${theme.fontDisplay}`, pn.titleColor);
    txt(ctx, 'Press P or Space to resume', FIELD.width / 2, y + 100, `700 16px ${theme.fontUi}`, pn.textColor);
    txt(ctx, '1 / 2 / 3 / T: Theme   •   R: Restart   •   M: Mute', FIELD.width / 2, y + 138, `600 13.5px ${theme.fontUi}`, pn.mutedColor);
  }

  function drawHalftimeOverlay(state, theme) {
    const pn = theme.panel;
    const x = (FIELD.width - 500) / 2;
    const y = (FIELD.height - 230) / 2;
    drawThemedPanel(x, y, 500, 230, theme);
    txt(ctx, 'HALF TIME', FIELD.width / 2, y + 48, `900 34px ${theme.fontDisplay}`, pn.titleColor);
    txt(ctx, `TIDE  ${state.score.home} - ${state.score.away}  SUN`, FIELD.width / 2, y + 104, `900 32px ${theme.fontUi}`, pn.textColor);
    txt(ctx, `Shots ${state.stats.shots[0]}-${state.stats.shots[1]}   •   Saves ${state.stats.saves[0]}-${state.stats.saves[1]}   •   Passes ${state.stats.passes[0]}-${state.stats.passes[1]}`, FIELD.width / 2, y + 146, `600 14px ${theme.fontUi}`, pn.mutedColor);
    txt(ctx, 'PRESS SPACE OR CLICK FOR 2ND HALF', FIELD.width / 2, y + 194, `800 16px ${theme.fontUi}`, theme.accentSecondary);
  }

  function drawFulltimeOverlay(state, ui, theme) {
    const pn = theme.panel;
    const w = 580;
    const x = (FIELD.width - w) / 2;
    const y = 172;
    drawThemedPanel(x, y, w, 392, theme);
    txt(ctx, 'FULL TIME', FIELD.width / 2, y + 44, `900 38px ${theme.fontDisplay}`, pn.titleColor);

    const { home, away } = state.score;
    const headline = home > away ? 'TIDE WIN!' : away > home ? 'SUN WIN!' : 'MATCH DRAWN';
    const headlineColor = home > away ? TEAMS[0].shirt : away > home ? TEAMS[1].shirt : pn.textColor;
    txt(ctx, headline, FIELD.width / 2, y + 82, `900 20px ${theme.fontUi}`, headlineColor);

    drawRoundedRect(ctx, x + 40, y + 104, w - 80, 68, 10);
    ctx.fillStyle = pn.innerBg; ctx.fill(); ctx.strokeStyle = pn.border; ctx.lineWidth = 1.6; ctx.stroke();
    txt(ctx, TEAMS[0].name, x + 66, y + 139, `900 22px ${theme.fontUi}`, TEAMS[0].shirt, 'left');
    txt(ctx, TEAMS[1].name, x + w - 66, y + 139, `900 22px ${theme.fontUi}`, TEAMS[1].shirt, 'right');
    txt(ctx, `${home}  -  ${away}`, FIELD.width / 2, y + 139, `900 40px ${theme.fontUi}`, pn.textColor);

    txt(ctx, 'SCORERS', FIELD.width / 2, y + 192, `800 12px ${theme.fontUi}`, pn.mutedColor);
    if (state.scorers.length === 0) {
      txt(ctx, 'Goalless Dusk Derby deadlock', FIELD.width / 2, y + 224, `600 14px ${theme.fontUi}`, pn.mutedColor);
    } else {
      const shown = state.scorers.slice(0, 5);
      for (let i = 0; i < shown.length; i += 1) {
        const s = shown[i];
        const isHome = s.team === TEAM_HOME;
        txt(ctx, `#${s.number} ${s.name} (${isHome ? TEAMS[0].shortName : TEAMS[1].shortName})  •  H${s.half} ${formatClock(s.clock)}`, FIELD.width / 2, y + 214 + i * 21, `800 13.5px ${theme.fontUi}`, isHome ? TEAMS[0].shirt : TEAMS[1].shirt);
      }
    }

    const bestPart = ui && ui.bestLabel ? `   •   Best: ${ui.bestLabel}` : '';
    txt(ctx, `Shots ${state.stats.shots[0]}-${state.stats.shots[1]}  •  Saves ${state.stats.saves[0]}-${state.stats.saves[1]}${bestPart}`, FIELD.width / 2, y + 328, `600 12.5px ${theme.fontUi}`, pn.mutedColor);

    drawRoundedRect(ctx, FIELD.width / 2 - 168, y + 344, 336, 34, 9);
    ctx.fillStyle = pn.ctaBg; ctx.fill(); ctx.strokeStyle = pn.ctaBorder; ctx.lineWidth = 1.8; ctx.stroke();
    txt(ctx, 'PRESS R OR SPACE TO PLAY AGAIN', FIELD.width / 2, y + 362, `900 14px ${theme.fontUi}`, pn.ctaText);
  }

  function drawThemeToast(ui, theme) {
    if (!ui || !ui.themeToast || ui.themeToast.alpha <= 0.01) return;
    const x = (FIELD.width - 360) / 2;
    const y = FIELD.height - 46;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ui.themeToast.alpha);
    drawRoundedRect(ctx, x, y, 360, 34, 9);
    ctx.fillStyle = theme.panel.bg; ctx.fill();
    ctx.strokeStyle = theme.panel.border; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, ui.themeToast.text, FIELD.width / 2, y + 17.5, `800 13px ${theme.fontUi}`, theme.panel.textColor);
    ctx.restore();
  }

  function draw(state, screen = SCREEN_PLAY, ui = null) {
    const theme = ui && ui.theme ? resolveTheme(ui.theme) : currentTheme;
    const t = state.elapsed || 0;

    updateVisualTimers(state);
    syncCanvasSize();

    drawThemeBackground(ctx, theme, t, bgRandom, FIELD.width, FIELD.height, PITCH);
    drawThemePitch(ctx, theme, t, PITCH);
    drawPitchLines(theme);
    drawGoal(0, state, theme);
    drawGoal(1, state, theme);
    drawClickTarget(state, ui, theme);
    drawParticles(state);

    const sorted = state.players.slice().sort((a, b) => a.y - b.y);
    const showControlled = !ui || !ui.demo;
    for (let i = 0; i < sorted.length; i += 1) {
      const p = sorted[i];
      drawStickPlayer(p, showControlled && screen === SCREEN_PLAY && p.id === state.controlledId, state, ui, theme);
    }

    drawBall(state, theme);
    if (state.goalFlash > 0) {
      drawThemeGoalBurst(ctx, theme, t, state.goalFlash, state.lastScorer ? state.lastScorer.team : TEAM_HOME, FIELD.width, FIELD.height, PITCH);
    }

    drawScoreboard(state, screen, ui, theme);
    drawShotChargeHud(ui, theme);

    if (screen === SCREEN_PLAY && state.goalFlash > 0) drawGoalBanner(state, theme);
    else if (screen === SCREEN_TITLE) drawTitleOverlay(state, ui, theme);
    else if (screen === SCREEN_PAUSED) drawPausedOverlay(theme);
    else if (screen === SCREEN_HALFTIME) drawHalftimeOverlay(state, theme);
    else if (screen === SCREEN_FULLTIME) drawFulltimeOverlay(state, ui, theme);

    drawThemeToast(ui, theme);
  }

  return { draw, setTheme, getTheme, hitTestTitleTheme };
}
