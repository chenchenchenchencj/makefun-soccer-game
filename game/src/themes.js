// Theme definitions and time-driven animated Canvas 2D environments for Dusk Derby.
// Three switchable visual themes: Dusk Derby (seaside sunset), Ink Derby (sumi-e), Retro Arcade.
import { FONT } from './config.js';
import { createRandom } from './random.js';

export const THEME_ORDER = ['dusk', 'ink', 'arcade'];
export const DEFAULT_THEME = 'dusk';

export const THEMES = {
  dusk: {
    id: 'dusk', label: 'Dusk Derby', badge: 'A', keyHint: '1', subtitle: 'Seaside Sunset',
    skyTop: '#e39a5f', skyMid: '#f4c188', skyBottom: '#fbe2b2',
    surroundBg: '#a95f3f', seaTop: '#c49681', seaBottom: '#9d7973',
    pitchBase: '#cc764b', pitchAccent: '#e29b6c', pitchShadow: '#b9643d', pitchEdge: '#ab5a38',
    lineColor: 'rgba(250, 236, 208, 0.92)', lineWidth: 2.6, lineStyle: 'clean',
    inkColor: '#1f1933', torsoOutline: '#1f1933', torsoHalo: 'rgba(252, 239, 214, 0.45)',
    shadowColor: 'rgba(42, 18, 12, 0.34)', goalInterior: 'rgba(84, 38, 22, 0.48)',
    netColor: 'rgba(252, 238, 210, 0.62)', postColor: '#faf0dc', postOutline: '#2a1d28',
    goalAccentHome: '#2f2a72', goalAccentAway: '#e8533f',
    ballFill: '#fcf8ef', ballPanel: '#251e3a', ballOutline: '#1f1933',
    ballTrailHome: '#2f2a72', ballTrailAway: '#e8533f',
    crowdColors: ['#2f2a72', '#e8533f', '#f6d899', '#5a4a78', '#d9784e', '#f5efe2'],
    accentPrimary: '#2f2a72', accentSecondary: '#e8533f', accentWarm: '#f4bc58',
    controlRing: '#fbe29d', controlRingTrack: 'rgba(31, 25, 51, 0.55)',
    fontDisplay: 'Georgia, "Times New Roman", serif', fontUi: FONT,
    scoreboard: {
      style: 'ticket', bg: '#f8e7c8', innerBg: '#efe0be', border: '#b75a35', borderAccent: '#d67d50',
      textMain: '#231b35', textMuted: '#7a523c', homeColor: '#2f2a72', awayColor: '#d94532',
      clockBg: '#f2dcb4', clockText: '#231b35', statusColor: '#b8422e',
      goalRibbonBg: '#c9432f', goalRibbonText: '#fdf4e2',
    },
    banner: {
      style: 'ribbon', bg: '#c7432e', border: '#fae7c5', accent: '#f5c05d',
      titleColor: '#fff6e4', subColor: '#fce5be',
    },
    panel: {
      bg: 'rgba(248, 232, 202, 0.94)', innerBg: 'rgba(235, 211, 172, 0.92)', border: '#b55632',
      titleColor: '#2f2a72', textColor: '#241b35', mutedColor: '#6d4a3a',
      ctaBg: '#c9432f', ctaBorder: '#f7d9a4', ctaText: '#fff8ec',
      pillBg: 'rgba(255, 248, 234, 0.8)', pillBorder: '#b55632', pillText: '#3b2936',
      pillActiveBg: '#2f2a72', pillActiveText: '#fff6e5',
    },
  },
  ink: {
    id: 'ink', label: 'Ink Derby', badge: 'B', keyHint: '2', subtitle: 'Sumi-e Rice Paper',
    skyTop: '#f5eedc', skyMid: '#efe4cb', skyBottom: '#e7d9bc', surroundBg: '#efe5cc',
    pitchBase: '#f6efde', pitchAccent: '#1c3a63', pitchShadow: '#e7dac0', pitchEdge: '#152e4f',
    lineColor: '#162f52', lineWidth: 2.8, lineStyle: 'brush',
    inkColor: '#131d32', torsoOutline: '#131d32', torsoHalo: 'rgba(246, 239, 222, 0.72)',
    shadowColor: 'rgba(18, 32, 54, 0.22)', goalInterior: 'rgba(22, 46, 78, 0.12)',
    netColor: 'rgba(22, 47, 82, 0.48)', postColor: '#152d4e', postOutline: '#f6efde',
    goalAccentHome: '#2f2a72', goalAccentAway: '#c93828',
    ballFill: '#fcf9f0', ballPanel: '#14253e', ballOutline: '#131d32',
    ballTrailHome: '#244675', ballTrailAway: '#c93828',
    crowdColors: ['#162f52', '#2f4e78', '#c93828', '#526f8f', '#2f2a72'],
    accentPrimary: '#162f52', accentSecondary: '#c93828', accentWarm: '#c93828',
    controlRing: '#c93828', controlRingTrack: 'rgba(22, 47, 82, 0.35)',
    fontDisplay: 'Georgia, "Times New Roman", serif', fontUi: FONT,
    scoreboard: {
      style: 'brush', bg: '#f7f1e1', innerBg: '#efe6d2', border: '#142a4a', borderAccent: '#c93828',
      textMain: '#13223b', textMuted: '#536278', homeColor: '#2f2a72', awayColor: '#c93828',
      clockBg: '#efe5cf', clockText: '#13223b', statusColor: '#c93828',
      goalRibbonBg: '#c93828', goalRibbonText: '#fbf6e8',
    },
    banner: {
      style: 'ink', bg: '#f8f2e2', border: '#142a4a', accent: '#c93828',
      titleColor: '#c93828', subColor: '#152a48',
    },
    panel: {
      bg: 'rgba(248, 242, 226, 0.95)', innerBg: 'rgba(236, 227, 206, 0.94)', border: '#142a4a',
      titleColor: '#142a4a', textColor: '#16233a', mutedColor: '#4c5c72',
      ctaBg: '#c93828', ctaBorder: '#142a4a', ctaText: '#fbf6e8',
      pillBg: 'rgba(244, 236, 217, 0.9)', pillBorder: '#142a4a', pillText: '#16233a',
      pillActiveBg: '#142a4a', pillActiveText: '#f8f2e2',
    },
  },
  arcade: {
    id: 'arcade', label: 'Retro Arcade', badge: 'C', keyHint: '3', subtitle: "Super Derby '86",
    skyTop: '#faf4dd', skyMid: '#f6eed2', skyBottom: '#f2e8c4', surroundBg: '#f8f2d8',
    pitchBase: '#0d948d', pitchAccent: '#eeba24', pitchShadow: '#0a7a74', pitchEdge: '#ff2e88',
    lineColor: '#ffffff', lineWidth: 2.9, lineStyle: 'arcade',
    inkColor: '#161624', torsoOutline: '#161624', torsoHalo: 'rgba(255, 255, 255, 0.7)',
    shadowColor: 'rgba(12, 26, 30, 0.36)', goalInterior: 'rgba(10, 44, 48, 0.42)',
    netColor: 'rgba(255, 255, 255, 0.68)', postColor: '#ffffff', postOutline: '#161624',
    goalAccentHome: '#ff2e88', goalAccentAway: '#f7c41f',
    ballFill: '#ffffff', ballPanel: '#161624', ballOutline: '#161624',
    ballTrailHome: '#ff2e88', ballTrailAway: '#ffd21f',
    crowdColors: ['#ff2e88', '#f7c41f', '#0d948d', '#2f2a72', '#ffffff'],
    accentPrimary: '#ff2e88', accentSecondary: '#f7c41f', accentWarm: '#0d948d',
    controlRing: '#ff2e88', controlRingTrack: 'rgba(22, 22, 36, 0.65)',
    fontDisplay: '"Arial Black", Impact, system-ui, sans-serif', fontUi: FONT,
    scoreboard: {
      style: 'arcade', bg: '#0d948d', innerBg: '#fbf6e2', border: '#ff2e88', borderAccent: '#161624',
      textMain: '#161624', textMuted: '#0c6b66', homeColor: '#2f2a72', awayColor: '#e04230',
      clockBg: '#ffd21f', clockText: '#161624', statusColor: '#ff2e88',
      goalRibbonBg: '#ffd21f', goalRibbonText: '#ff2e88',
    },
    banner: {
      style: 'starburst', bg: '#ffd21f', border: '#ff2e88', accent: '#161624',
      titleColor: '#ff2e88', subColor: '#161624',
    },
    panel: {
      bg: 'rgba(251, 246, 226, 0.96)', innerBg: 'rgba(13, 148, 141, 0.14)', border: '#ff2e88',
      titleColor: '#ff2e88', textColor: '#161624', mutedColor: '#0c6b66',
      ctaBg: '#ff2e88', ctaBorder: '#161624', ctaText: '#ffffff',
      pillBg: '#fbf6e2', pillBorder: '#161624', pillText: '#161624',
      pillActiveBg: '#ffd21f', pillActiveText: '#161624',
    },
  },
};

export function resolveTheme(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(THEMES, id)
    ? THEMES[id]
    : THEMES[DEFAULT_THEME];
}

function makeLinearGrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i += 1) g.addColorStop(stops[i][0], stops[i][1]);
  return g;
}

function drawStar(ctx, cx, cy, outerR, innerR, points, rot) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / points;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function buildThemeCache(W, H, pitch) {
  const rng = createRandom(20261208);
  const duskCrowd = [];
  const addSideCrowd = (x0, x1, y0, y1, cols, rows) => {
    const sx = (x1 - x0) / cols;
    const sy = (y1 - y0) / rows;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (rng() < 0.2) continue;
        duskCrowd.push({
          x: x0 + (c + 0.25 + rng() * 0.5) * sx,
          y: y0 + (r + 0.25 + rng() * 0.5) * sy,
          r: 2.3 + rng() * 1.3,
          colorIdx: Math.floor(rng() * 6),
          phase: rng() * Math.PI * 2,
          speed: 2.0 + rng() * 2.1,
        });
      }
    }
  };
  addSideCrowd(8, 52, 102, 266, 3, 10);
  addSideCrowd(8, 52, 478, 642, 3, 10);
  addSideCrowd(W - 52, W - 8, 102, 266, 3, 10);
  addSideCrowd(W - 52, W - 8, 478, 642, 3, 10);

  const beachTufts = Array.from({ length: 14 }, (_, i) => ({
    x: 42 + i * 88 + (rng() - 0.5) * 34,
    y: pitch.bottom + 36 + rng() * 22,
    h: 9 + rng() * 7,
    phase: rng() * Math.PI * 2,
  }));
  const beachPebbles = Array.from({ length: 28 }, () => ({
    x: 24 + rng() * (W - 48),
    y: pitch.bottom + 14 + rng() * 44,
    rx: 3 + rng() * 5,
    ry: 1.8 + rng() * 2.4,
    shade: rng() < 0.5 ? '#a26243' : '#734739',
  }));
  const paperSpecks = Array.from({ length: 180 }, () => ({
    x: rng() * W,
    y: rng() * H,
    r: 0.6 + rng() * 1.4,
    alpha: 0.04 + rng() * 0.09,
    warm: rng() < 0.65,
  }));
  const inkSplatters = Array.from({ length: 34 }, (_, i) => {
    const edge = i % 4;
    const x = edge === 0 ? 12 + rng() * 110 : edge === 1 ? W - 115 + rng() * 105 : 40 + rng() * (W - 80);
    const y = edge < 2 ? 70 + rng() * (H - 130) : edge === 2 ? 8 + rng() * 72 : pitch.bottom + 8 + rng() * 52;
    return {
      x, y, r: 1.2 + rng() * 2.8, drift: 1.5 + rng() * 3.5,
      phase: rng() * Math.PI * 2, vermilion: edge === 1 && y < 220 && rng() < 0.55,
    };
  });
  const celebrationBits = Array.from({ length: 42 }, (_, i) => ({
    x0: pitch.left + rng() * pitch.width,
    y0: pitch.top + rng() * (pitch.height * 0.55),
    vx: (rng() - 0.5) * 95,
    vy: 35 + rng() * 80,
    size: 5 + rng() * 7,
    phase: rng() * Math.PI * 2,
    spin: (rng() - 0.5) * 6,
    colorIdx: i % 5,
  }));

  return { W, H, duskCrowd, beachTufts, beachPebbles, paperSpecks, inkSplatters, celebrationBits };
}

let cachedBg = null;
function getCache(W, H, pitch) {
  if (!cachedBg || cachedBg.W !== W || cachedBg.H !== H) cachedBg = buildThemeCache(W, H, pitch);
  return cachedBg;
}

function drawBuntingStrand(ctx, x0, y0, x1, y1, sag, count, t, lanternIndices, colors) {
  ctx.save();
  ctx.strokeStyle = '#2d2033';
  ctx.lineWidth = 1.6;
  const midX = (x0 + x1) * 0.5;
  const ctrlY = (y0 + y1) * 0.5 + sag + Math.sin(t * 1.7 + x0 * 0.01) * 3.2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(midX, ctrlY, x1, y1);
  ctx.stroke();

  for (let i = 1; i < count; i += 1) {
    const u = i / count;
    const inv = 1 - u;
    const px = inv * inv * x0 + 2 * inv * u * midX + u * u * x1;
    const py = inv * inv * y0 + 2 * inv * u * ctrlY + u * u * y1;
    const ang = Math.atan2(2 * inv * (ctrlY - y0) + 2 * u * (y1 - ctrlY), 2 * inv * (midX - x0) + 2 * u * (x1 - midX));
    const flutter = Math.sin(t * 3.2 + i * 0.9) * 0.14;

    if (lanternIndices.has(i)) {
      const ly = py + 9 + Math.sin(t * 2.1 + i) * 1.4;
      const glow = ctx.createRadialGradient(px, ly, 2, px, ly, 20);
      glow.addColorStop(0, `rgba(255, 224, 138, ${0.52 + Math.sin(t * 2.6 + i * 1.4) * 0.08})`);
      glow.addColorStop(1, 'rgba(255, 196, 108, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, ly, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffcf78';
      ctx.strokeStyle = '#6c3828';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(px, ly, 6.2, 7.6, flutter * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff2c4';
      ctx.beginPath();
      ctx.arc(px - 1.5, ly - 1.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang + flutter);
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(-5.5, 0);
      ctx.lineTo(5.5, 0);
      ctx.lineTo(0, 12.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawDuskBackground(ctx, theme, t, W, H, pitch, cache) {
  // Sunset sky + pulsing sun disc.
  ctx.fillStyle = makeLinearGrad(ctx, 0, 0, 0, 96, [[0, theme.skyTop], [0.55, theme.skyMid], [1, theme.skyBottom]]);
  ctx.fillRect(0, 0, W, 102);

  const sunX = W * 0.5;
  const sunY = 56;
  const pulse = Math.sin(t * 1.45);
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 195 + pulse * 14);
  sunGlow.addColorStop(0, 'rgba(255, 232, 152, 0.82)');
  sunGlow.addColorStop(0.45, 'rgba(250, 193, 102, 0.34)');
  sunGlow.addColorStop(1, 'rgba(244, 185, 124, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 230, 0, 460, 105);

  ctx.fillStyle = '#f5be58';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 54 + pulse * 1.8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 186, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 64 + pulse * 3.5, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Sea band with 4 horizontally drifting wave arcs.
  const seaY = 54;
  const seaH = 44;
  ctx.fillStyle = makeLinearGrad(ctx, 0, seaY, 0, seaY + seaH, [[0, theme.seaTop], [1, theme.seaBottom]]);
  ctx.fillRect(0, seaY, W, seaH);
  ctx.fillStyle = makeLinearGrad(ctx, sunX - 110, seaY, sunX + 110, seaY, [
    [0, 'rgba(255, 224, 150, 0)'], [0.5, 'rgba(255, 226, 154, 0.45)'], [1, 'rgba(255, 224, 150, 0)'],
  ]);
  ctx.fillRect(sunX - 120, seaY, 240, seaH);

  for (let row = 0; row < 4; row += 1) {
    const baseY = seaY + 7 + row * 9;
    const speed = (row % 2 === 0 ? 1 : -1) * (18 + row * 6);
    ctx.strokeStyle = row % 2 === 0 ? 'rgba(252, 228, 178, 0.65)' : 'rgba(244, 198, 138, 0.45)';
    ctx.lineWidth = 1.6 + row * 0.25;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const wy = baseY + Math.sin((x + t * speed) * 0.022 + row * 1.4) * (2.4 + row * 0.5);
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Right headland lighthouse silhouette + slowly rotating light beam.
  const lhX = W - 82;
  const lhBaseY = 74;
  const lhTopY = 20;
  const sweepAngle = Math.PI + Math.sin(t * 0.72) * 0.36;
  ctx.save();
  ctx.translate(lhX, lhTopY + 4);
  const beamGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 280);
  beamGrad.addColorStop(0, 'rgba(255, 244, 194, 0.56)');
  beamGrad.addColorStop(0.5, 'rgba(255, 232, 166, 0.2)');
  beamGrad.addColorStop(1, 'rgba(255, 232, 166, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 280, sweepAngle - 0.14, sweepAngle + 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#241b2c';
  ctx.beginPath();
  ctx.moveTo(W - 210, lhBaseY + 12);
  ctx.quadraticCurveTo(W - 155, lhBaseY - 4, W - 110, lhBaseY + 2);
  ctx.quadraticCurveTo(W - 75, lhBaseY - 12, W - 32, lhBaseY - 3);
  ctx.lineTo(W, lhBaseY - 2);
  ctx.lineTo(W, lhBaseY + 18);
  ctx.lineTo(W - 210, lhBaseY + 18);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(lhX - 11, lhBaseY);
  ctx.lineTo(lhX - 6.5, lhTopY + 8);
  ctx.lineTo(lhX + 6.5, lhTopY + 8);
  ctx.lineTo(lhX + 11, lhBaseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(lhX - 9, lhTopY + 7, 18, 3);
  ctx.fillStyle = '#ffe59c';
  ctx.fillRect(lhX - 4.5, lhTopY + 1, 9, 6);
  ctx.fillStyle = '#241b2c';
  ctx.beginPath();
  ctx.moveTo(lhX - 7, lhTopY + 1);
  ctx.lineTo(lhX, lhTopY - 7);
  ctx.lineTo(lhX + 7, lhTopY + 1);
  ctx.closePath();
  ctx.fill();

  // Warm surround, timber side stands, and seaside crowd dots.
  ctx.fillStyle = theme.surroundBg;
  ctx.fillRect(0, 86, W, H - 86);
  ctx.fillStyle = makeLinearGrad(ctx, 0, 0, pitch.left - 8, 0, [[0, '#7a4537'], [0.6, '#b06b4f'], [1, '#d18e66']]);
  ctx.fillRect(0, 86, pitch.left - 10, pitch.height + 16);
  ctx.fillStyle = makeLinearGrad(ctx, pitch.right + 8, 0, W, 0, [[0, '#d18e66'], [0.4, '#b06b4f'], [1, '#7a4537']]);
  ctx.fillRect(pitch.right + 10, 86, W - (pitch.right + 10), pitch.height + 16);

  ctx.strokeStyle = 'rgba(56, 26, 22, 0.25)';
  ctx.lineWidth = 1.2;
  for (let sx = 14; sx < pitch.left - 18; sx += 16) {
    ctx.beginPath();
    ctx.moveTo(sx, 92);
    ctx.lineTo(sx, pitch.bottom + 8);
    ctx.moveTo(W - sx, 92);
    ctx.lineTo(W - sx, pitch.bottom + 8);
    ctx.stroke();
  }

  for (let i = 0; i < cache.duskCrowd.length; i += 1) {
    const d = cache.duskCrowd[i];
    ctx.fillStyle = theme.crowdColors[d.colorIdx % theme.crowdColors.length];
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.arc(d.x, d.y - Math.abs(Math.sin(t * d.speed + d.phase)) * 1.4, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Sandy beach foreground with pebbles & swaying grass tufts.
  ctx.fillStyle = makeLinearGrad(ctx, 0, pitch.bottom, 0, H, [[0, '#c8764c'], [0.45, '#dea070'], [1, '#e8b688']]);
  ctx.fillRect(0, pitch.bottom + 4, W, H - pitch.bottom);
  ctx.fillStyle = '#cf8659';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, pitch.bottom + 36 + Math.sin(x * 0.012 + t * 0.2) * 8);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < cache.beachPebbles.length; i += 1) {
    const pb = cache.beachPebbles[i];
    ctx.fillStyle = pb.shade;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(pb.x, pb.y, pb.rx, pb.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = '#364935';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < cache.beachTufts.length; i += 1) {
    const tf = cache.beachTufts[i];
    const sway = Math.sin(t * 2.1 + tf.phase) * 2.8;
    for (const spread of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(tf.x, tf.y);
      ctx.quadraticCurveTo(tf.x + spread * 0.5 + sway * 0.5, tf.y - tf.h * 0.6, tf.x + spread + sway, tf.y - tf.h);
      ctx.stroke();
    }
  }

  // Swaying festoon strings of bunting + glowing paper lanterns.
  const flags = ['#2f2a72', '#e8533f', '#f8e6c4'];
  const topLanterns = new Set([2, 6]);
  drawBuntingStrand(ctx, 8, 66, 278, 76, 18, 9, t, topLanterns, flags);
  drawBuntingStrand(ctx, 1002, 76, W - 8, 66, 18, 9, t + 1.1, topLanterns, flags);
  drawBuntingStrand(ctx, 16, 94, 58, 260, 14, 6, t + 0.6, new Set([2, 4]), flags);
  drawBuntingStrand(ctx, W - 16, 94, W - 58, 260, 14, 6, t + 1.9, new Set([2, 4]), flags);
}

function drawInkBrushRect(ctx, x, y, w, h, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y); ctx.lineTo(x + w + 6, y);
  ctx.moveTo(x - 6, y + h); ctx.lineTo(x + w + 6, y + h);
  ctx.moveTo(x, y - 5); ctx.lineTo(x, y + h + 5);
  ctx.moveTo(x + w, y - 5); ctx.lineTo(x + w, y + h + 5);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.45;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.restore();
}

function drawGreatWaveBand(ctx, xBase, yTop, yBot, curlDepth, driftX, driftY, fill, foamColor) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, yBot);
  ctx.lineTo(0, yTop + driftY);
  ctx.bezierCurveTo(
    xBase + curlDepth * 0.45 + driftX, yTop - 36 + driftY,
    xBase + curlDepth + driftX, yTop + 42 + driftY,
    xBase + curlDepth * 0.52 + driftX, (yTop + yBot) * 0.52,
  );
  ctx.bezierCurveTo(
    xBase + curlDepth * 0.25 + driftX, yBot - 68,
    xBase + curlDepth * 1.15 + driftX, yBot - 22,
    xBase + curlDepth * 1.95 + driftX, yBot,
  );
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = foamColor;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let c = 0; c < 4; c += 1) {
    ctx.beginPath();
    ctx.arc(xBase + curlDepth * (0.28 + c * 0.16) + driftX, yTop + 4 + c * 18 + driftY, 8 - c * 0.9, Math.PI * 0.9, Math.PI * 2.05);
    ctx.stroke();
  }
  ctx.restore();
}

function drawInkBackground(ctx, theme, t, W, H, pitch, cache) {
  const paperGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, 160, W * 0.5, H * 0.5, W * 0.65);
  paperGrad.addColorStop(0, theme.skyTop);
  paperGrad.addColorStop(0.7, theme.skyMid);
  paperGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < cache.paperSpecks.length; i += 1) {
    const sp = cache.paperSpecks[i];
    ctx.fillStyle = sp.warm ? `rgba(110, 84, 52, ${sp.alpha})` : `rgba(30, 48, 76, ${sp.alpha * 0.8})`;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Misty sumi-e cloud wisps drifting softly.
  ctx.save();
  ctx.strokeStyle = 'rgba(30, 58, 92, 0.11)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const cx = 920 + i * 78 + Math.sin(t * 0.35 + i) * 14;
    const cy = 26 + (i % 2) * 28;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + 28, cy - 8, cx + 56, cy);
    ctx.quadraticCurveTo(cx + 76, cy + 6, cx + 98, cy - 2);
    ctx.stroke();
  }
  ctx.restore();

  // Vermilion sun disc top-right with thin rotating rays.
  const sunX = W - 74;
  const sunY = 46;
  const sunR = 32;
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.strokeStyle = 'rgba(201, 56, 40, 0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2 + t * 0.08;
    const len = 46 + (i % 2 === 0 ? 18 : 8) + Math.sin(t * 1.6 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * (sunR + 4), Math.sin(angle) * (sunR + 4));
    ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#c93828';
  ctx.beginPath();
  ctx.arc(0, 0, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246, 239, 222, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, sunR - 3, 0.3, 4.9);
  ctx.stroke();
  ctx.restore();

  // Layered indigo Great Wave surging along left & bottom-left surround.
  drawGreatWaveBand(ctx, 18, 92, H, 88, Math.sin(t * 0.85) * 9, Math.cos(t * 0.7) * 5, '#122949', '#dce6e8');
  drawGreatWaveBand(ctx, 10, 175, H, 76, Math.cos(t * 0.68 + 1.1) * 7, Math.sin(t * 0.8) * 4, '#214570', '#e8efee');
  drawGreatWaveBand(ctx, 4, 290, H, 68, Math.sin(t * 1.05 + 2.2) * 5, Math.cos(t * 0.9) * 3, '#34608c', '#f3f5f0');

  const waveFills = ['#142c4e', '#234975', '#3a6691'];
  for (let wIdx = 0; wIdx < 3; wIdx += 1) {
    const shift = Math.sin(t * (0.7 + wIdx * 0.2) + wIdx * 1.4) * 18;
    ctx.fillStyle = waveFills[wIdx];
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, pitch.bottom + 14 + wIdx * 10);
    for (let x = 0; x <= 520; x += 40) {
      ctx.lineTo(x, pitch.bottom + 24 + wIdx * 11 + Math.sin((x + shift) * 0.02 + wIdx) * 8);
    }
    ctx.lineTo(540 - wIdx * 45, H);
    ctx.closePath();
    ctx.fill();
  }

  // Small Mount Fuji silhouette + snow cap.
  const fujiX = 560;
  const fujiPeakY = pitch.bottom + 12;
  ctx.fillStyle = '#183254';
  ctx.beginPath();
  ctx.moveTo(fujiX - 92, H);
  ctx.quadraticCurveTo(fujiX - 28, fujiPeakY + 26, fujiX - 8, fujiPeakY);
  ctx.lineTo(fujiX + 8, fujiPeakY);
  ctx.quadraticCurveTo(fujiX + 28, fujiPeakY + 26, fujiX + 92, H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8f2e2';
  ctx.beginPath();
  ctx.moveTo(fujiX - 8, fujiPeakY); ctx.lineTo(fujiX + 8, fujiPeakY);
  ctx.lineTo(fujiX + 22, fujiPeakY + 18); ctx.lineTo(fujiX + 9, fujiPeakY + 13);
  ctx.lineTo(fujiX, fujiPeakY + 20); ctx.lineTo(fujiX - 10, fujiPeakY + 13);
  ctx.lineTo(fujiX - 22, fujiPeakY + 18);
  ctx.closePath();
  ctx.fill();

  // Drifting ink splatter dots.
  for (let i = 0; i < cache.inkSplatters.length; i += 1) {
    const s = cache.inkSplatters[i];
    ctx.fillStyle = s.vermilion ? 'rgba(201, 56, 40, 0.55)' : 'rgba(18, 40, 72, 0.52)';
    ctx.beginPath();
    ctx.arc(s.x + Math.sin(t * 0.9 + s.phase) * s.drift, s.y + Math.cos(t * 0.75 + s.phase) * s.drift * 0.65, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vermilion hanko seal stamp + thin indigo brush frame.
  const sx = W - 64;
  const sy = H - 52;
  ctx.save();
  ctx.strokeStyle = '#c93828';
  ctx.fillStyle = 'rgba(201, 56, 40, 0.14)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(sx, sy, 36, 36, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx + 8, sy + 11); ctx.lineTo(sx + 28, sy + 11);
  ctx.moveTo(sx + 18, sy + 7); ctx.lineTo(sx + 18, sy + 29);
  ctx.moveTo(sx + 9, sy + 20); ctx.lineTo(sx + 27, sy + 20);
  ctx.moveTo(sx + 10, sy + 28); ctx.lineTo(sx + 26, sy + 28);
  ctx.stroke();
  ctx.restore();

  drawInkBrushRect(ctx, 14, 10, W - 28, H - 20, '#162f52');
}

function drawArcadeBackground(ctx, theme, t, W, H, pitch) {
  ctx.fillStyle = theme.surroundBg;
  ctx.fillRect(0, 0, W, H);

  // Scrolling diagonal mustard stripes in surround.
  const period = 84;
  const offset = (t * 26) % period;
  ctx.fillStyle = 'rgba(242, 188, 28, 0.28)';
  for (let start = -H - period + offset; start < W + H; start += period) {
    ctx.beginPath();
    ctx.moveTo(start, H); ctx.lineTo(start + 28, H);
    ctx.lineTo(start + 28 + H, 0); ctx.lineTo(start + H, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Pulsing halftone dot grid around pitch margins.
  for (let y = 10; y < H; y += 22) {
    const inPitchY = y > pitch.top - 4 && y < pitch.bottom + 4;
    for (let x = 10; x < W; x += 22) {
      if (inPitchY && x > pitch.left - 4 && x < pitch.right + 4) continue;
      const r = 1.4 + (0.5 + 0.5 * Math.sin(t * 2.5 + x * 0.022 + y * 0.018)) * 2.3;
      ctx.fillStyle = y < 92
        ? (x < W * 0.5 ? 'rgba(13, 148, 141, 0.34)' : 'rgba(255, 46, 136, 0.32)')
        : y > pitch.bottom
          ? 'rgba(13, 148, 141, 0.3)'
          : (x < W * 0.5 ? 'rgba(255, 46, 136, 0.3)' : 'rgba(232, 172, 18, 0.36)');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Memphis triangles, starbursts, and zigzags.
  const shapes = [
    ['tri', 46, 150, 17, '#0d948d', -0.25], ['tri', 42, 560, 16, '#ff2e88', 0.4],
    ['tri', W - 46, 162, 16, '#ff2e88', 0.35], ['tri', W - 44, 565, 18, '#ffd21f', -0.3],
    ['tri', 182, 42, 15, '#0d948d', 0.2], ['tri', W - 182, 42, 15, '#ffd21f', -0.4],
    ['star', 52, 220, 11, '#ffd21f', 0], ['star', W - 50, 224, 11, '#0d948d', 0.4],
    ['star', 112, 42, 12, '#ff2e88', 0.2], ['star', W - 112, 42, 12, '#ff2e88', 0.6],
  ];
  for (let i = 0; i < shapes.length; i += 1) {
    const [type, x, y, s, fill, rot] = shapes[i];
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 2.2 + i * 1.1) * 4);
    ctx.rotate(rot + Math.sin(t * 1.4 + i) * 0.14);
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#161624';
    ctx.lineWidth = 2.2;
    if (type === 'tri') {
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.lineTo(s * 0.9, s * 0.75); ctx.lineTo(-s * 0.9, s * 0.75);
      ctx.closePath();
    } else {
      drawStar(ctx, 0, 0, s, s * 0.42, 4, t * 0.7 + i);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = '#ffd21f';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const zx of [28, W - 58]) {
    const zy = 500 + Math.sin(t * 2.4 + zx) * 3;
    ctx.beginPath();
    ctx.moveTo(zx, zy); ctx.lineTo(zx + 10, zy + 8); ctx.lineTo(zx + 20, zy); ctx.lineTo(zx + 30, zy + 8);
    ctx.stroke();
  }
  ctx.restore();

  // Bold hot-pink outer frame + chunky pitch bezel.
  ctx.strokeStyle = '#ff2e88';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);
  ctx.strokeStyle = '#161624';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = '#161624';
  ctx.beginPath();
  ctx.roundRect(pitch.left - 13, pitch.top - 13, pitch.width + 26, pitch.height + 26, 12);
  ctx.fill();
  ctx.fillStyle = '#ff2e88';
  ctx.beginPath();
  ctx.roundRect(pitch.left - 10, pitch.top - 10, pitch.width + 20, pitch.height + 20, 10);
  ctx.fill();

  ctx.fillStyle = '#0d948d';
  ctx.font = `900 12px ${theme.fontUi}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("SUPER DERBY '86   •   5V5 ARCADE SOCCER   •   TIDE vs SUN   •   KEYS 1 / 2 / 3 THEME", W * 0.5, H - 26);
}

export function drawThemeBackground(ctx, theme, t, random, W, H, pitchRect) {
  const active = theme || THEMES[DEFAULT_THEME];
  const cache = getCache(W, H, pitchRect);
  if (active.id === 'ink') drawInkBackground(ctx, active, t, W, H, pitchRect, cache);
  else if (active.id === 'arcade') drawArcadeBackground(ctx, active, t, W, H, pitchRect);
  else drawDuskBackground(ctx, active, t, W, H, pitchRect, cache);
}

export function drawThemePitch(ctx, theme, t, pitchRect) {
  const active = theme || THEMES[DEFAULT_THEME];
  const { left, top, width, height } = pitchRect;

  ctx.save();
  if (active.id === 'dusk') {
    ctx.fillStyle = active.pitchEdge;
    ctx.fillRect(left - 8, top - 4, width + 16, height + 8);
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();

    ctx.fillStyle = active.pitchBase;
    ctx.fillRect(left, top, width, height);

    const bandSpacing = height / 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i += 1) {
      const yBase = top + (i + 0.5) * bandSpacing;
      const drift = t * (i % 2 === 0 ? 14 : -11);
      ctx.strokeStyle = i % 2 === 0 ? active.pitchAccent : 'rgba(232, 162, 112, 0.58)';
      ctx.lineWidth = 22;
      ctx.beginPath();
      for (let x = left - 40; x <= left + width + 40; x += 36) {
        const wy = yBase + Math.sin((x + drift) * 0.0085 + i * 1.15) * 26;
        if (x === left - 40) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(250, 215, 172, 0.25)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = left - 40; x <= left + width + 40; x += 36) {
        const wy = yBase - 8 + Math.sin((x + drift) * 0.0085 + i * 1.15) * 26;
        if (x === left - 40) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    const sunWash = ctx.createRadialGradient(left + width * 0.5, top + height * 0.45, 60, left + width * 0.5, top + height * 0.5, width * 0.62);
    sunWash.addColorStop(0, 'rgba(255, 224, 174, 0.14)');
    sunWash.addColorStop(1, 'rgba(84, 34, 18, 0.14)');
    ctx.fillStyle = sunWash;
    ctx.fillRect(left, top, width, height);
  } else if (active.id === 'ink') {
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    ctx.fillStyle = active.pitchBase;
    ctx.fillRect(left, top, width, height);

    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i += 1) {
      const yLine = top + 46 + i * 78;
      const drift = Math.sin(t * 0.42 + i * 0.9) * 22;
      ctx.strokeStyle = 'rgba(22, 47, 82, 0.055)';
      ctx.lineWidth = 6 + (i % 3) * 3;
      ctx.beginPath();
      for (let x = left - 20; x <= left + width + 20; x += 48) {
        const wy = yLine + Math.sin((x + drift) * 0.007 + i) * 14;
        if (x === left - 20) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    const leftWash = ctx.createRadialGradient(left + 40, top + height * 0.55, 20, left + 40, top + height * 0.55, 280);
    leftWash.addColorStop(0, 'rgba(22, 54, 96, 0.11)');
    leftWash.addColorStop(1, 'rgba(22, 54, 96, 0)');
    ctx.fillStyle = leftWash;
    ctx.fillRect(left, top, 340, height);

    const rightWash = ctx.createRadialGradient(left + width - 50, top + 60, 15, left + width - 50, top + 60, 260);
    rightWash.addColorStop(0, 'rgba(201, 56, 40, 0.09)');
    rightWash.addColorStop(1, 'rgba(201, 56, 40, 0)');
    ctx.fillStyle = rightWash;
    ctx.fillRect(left + width - 320, top, 320, 320);
  } else {
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    ctx.fillStyle = active.pitchBase;
    ctx.fillRect(left, top, width, height);

    const period = 104;
    const scroll = (t * 22) % period;
    ctx.fillStyle = active.pitchAccent;
    for (let start = left - height - period + scroll; start < left + width + height; start += period) {
      ctx.beginPath();
      ctx.moveTo(start, top + height); ctx.lineTo(start + 42, top + height);
      ctx.lineTo(start + 42 + height, top); ctx.lineTo(start + height, top);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(12, 58, 60, 0.18)';
    for (let cy = 0; cy < 6; cy += 1) {
      for (let cx = 0; cx < 6 - cy; cx += 1) {
        const dx = 14 + cx * 14;
        const dy = 14 + cy * 14;
        const r = 2.6 - (cx + cy) * 0.25;
        if (r <= 0.6) continue;
        // NOTE: each dot needs its own subpath — several arcs in one path
        // are joined by straight lines, and fill() would paint the whole
        // bowtie between the corner dots instead of just the dots.
        for (const [dotX, dotY] of [
          [left + dx, top + dy],
          [left + width - dx, top + dy],
          [left + dx, top + height - dy],
          [left + width - dx, top + height - dy],
        ]) {
          ctx.beginPath();
          ctx.arc(dotX, dotY, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

export function drawThemeGoalBurst(ctx, theme, t, goalFlash, scorerTeam, W, H, pitchRect) {
  if (goalFlash <= 0) return;
  const active = theme || THEMES[DEFAULT_THEME];
  const cache = getCache(W, H, pitchRect);
  const alpha = Math.min(1, goalFlash / 1.5);
  const age = Math.max(0, 2.4 - goalFlash);

  ctx.save();
  if (active.id === 'dusk') {
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.5, 180, W * 0.5, H * 0.5, W * 0.58);
    glow.addColorStop(0, 'rgba(255, 224, 142, 0)');
    glow.addColorStop(1, `rgba(255, 198, 92, ${0.32 * alpha})`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const colors = ['#2f2a72', '#e8533f', '#f7cb65', '#fff2d2', '#d66742'];
    for (let i = 0; i < cache.celebrationBits.length; i += 1) {
      const b = cache.celebrationBits[i];
      const px = b.x0 + Math.sin(t * 2.8 + b.phase) * 28 + b.vx * age * 0.35;
      const py = ((b.y0 + b.vy * age * 1.4) % (pitchRect.height - 20)) + pitchRect.top;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * b.spin + b.phase);
      ctx.globalAlpha = 0.88 * alpha;
      ctx.fillStyle = colors[b.colorIdx % colors.length];
      ctx.beginPath();
      ctx.moveTo(0, -b.size); ctx.lineTo(b.size * 0.72, b.size * 0.75); ctx.lineTo(-b.size * 0.72, b.size * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (active.id === 'ink') {
    ctx.strokeStyle = `rgba(201, 56, 40, ${0.42 * alpha})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(pitchRect.left + 4, pitchRect.top + 4, pitchRect.width - 8, pitchRect.height - 8);

    const colors = ['#c93828', '#152f52', '#d95340', '#2b4f7c', '#c93828'];
    for (let i = 0; i < cache.celebrationBits.length; i += 1) {
      const b = cache.celebrationBits[i];
      const px = b.x0 + Math.sin(t * 2.1 + b.phase) * 34 + b.vx * age * 0.25;
      const py = ((b.y0 + b.vy * age * 1.1) % (pitchRect.height - 20)) + pitchRect.top;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * b.spin * 0.7 + b.phase);
      ctx.globalAlpha = 0.82 * alpha;
      ctx.fillStyle = colors[b.colorIdx % colors.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, b.size * 0.9, b.size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.strokeStyle = `rgba(255, 46, 136, ${(0.2 + 0.12 * Math.sin(t * 16)) * alpha * 2.4})`;
    ctx.lineWidth = 12;
    ctx.strokeRect(pitchRect.left + 3, pitchRect.top + 3, pitchRect.width - 6, pitchRect.height - 6);

    const colors = ['#ff2e88', '#ffd21f', '#ffffff', '#0d948d', '#2f2a72'];
    for (let i = 0; i < cache.celebrationBits.length; i += 1) {
      const b = cache.celebrationBits[i];
      const px = b.x0 + b.vx * age * 0.65 + Math.cos(t * 3 + b.phase) * 16;
      const py = ((b.y0 + b.vy * age * 1.55) % (pitchRect.height - 20)) + pitchRect.top;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * b.spin + b.phase);
      ctx.globalAlpha = 0.94 * alpha;
      ctx.fillStyle = colors[b.colorIdx % colors.length];
      ctx.strokeStyle = '#161624';
      ctx.lineWidth = 1.4;
      if (i % 3 === 0) {
        drawStar(ctx, 0, 0, b.size * 1.05, b.size * 0.45, 5, 0);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(-b.size * 0.6, -b.size * 0.4, b.size * 1.2, b.size * 0.8);
        ctx.strokeRect(-b.size * 0.6, -b.size * 0.4, b.size * 1.2, b.size * 0.8);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
