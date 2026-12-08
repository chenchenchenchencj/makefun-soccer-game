// Bootstraps Dusk Derby — Stick-Figure Soccer 5v5, handles URL parameters
// (?theme=dusk|ink|arcade, ?shot=, ?demo=1, ?seed=N), fixed 60 Hz simulation loop,
// audio feedback, localStorage persistence, and HUD status.
import { BEST_KEY, STEP, TEAM_HOME, THEME_KEY } from './config.js';
import { createRandom } from './random.js';
import { createSoundEngine } from './audio.js';
import { DEFAULT_THEME, THEME_ORDER, THEMES } from './themes.js';
import {
  createMatch,
  EVENT_FULLTIME,
  EVENT_GOAL,
  EVENT_HALFTIME,
  EVENT_KICK,
  EVENT_PASS,
  EVENT_SAVE,
  PHASE_PLAY,
} from './world.js';
import {
  ACTION_CLICK,
  ACTION_CONFIRM,
  ACTION_MUTE,
  ACTION_PASS,
  ACTION_PAUSE,
  ACTION_RESTART,
  createInput,
} from './input.js';
import {
  createRenderer,
  SCREEN_FULLTIME,
  SCREEN_HALFTIME,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const demoParam = params.get('demo') === '1';
const themeParam = params.get('theme');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

function isValidTheme(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(THEMES, id);
}

function readStoredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    return isValidTheme(saved) ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

function writeStoredTheme(id) {
  try {
    window.localStorage.setItem(THEME_KEY, id);
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
}

function pickInitialTheme() {
  if (themeParam !== null) {
    return isValidTheme(themeParam) ? themeParam : DEFAULT_THEME;
  }
  if (shot) {
    return DEFAULT_THEME;
  }
  return readStoredTheme();
}

let currentTheme = pickInitialTheme();
let themeToastTimer = 0;
let themeToastText = '';

const random = createRandom(seed);
const match = createMatch(random);
const renderer = createRenderer(canvas, currentTheme);
const audio = createSoundEngine();

window.__theme = currentTheme;

function applyTheme(nextId, showToast = true) {
  const validId = isValidTheme(nextId) ? nextId : DEFAULT_THEME;
  currentTheme = validId;
  renderer.setTheme(currentTheme);
  window.__theme = currentTheme;
  writeStoredTheme(currentTheme);
  const label = THEMES[currentTheme].label;
  if (showToast) {
    themeToastTimer = 1.6;
    themeToastText = `Theme: ${label} — press 1/2/3`;
  }
  announce(`Theme: ${label}.`);
}

function cycleTheme() {
  const idx = THEME_ORDER.indexOf(currentTheme);
  const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
  applyTheme(next, true);
}

// Expose live match state for automated inspection and testing.
window.__match = {
  match,
  get state() {
    return match.state;
  },
  get score() {
    return match.state.score;
  },
  get clock() {
    return match.state.clock;
  },
  get phase() {
    return match.state.phase;
  },
};

function readBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && typeof parsed.home === 'number' && typeof parsed.away === 'number') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveBest(home, away) {
  const prev = readBest();
  const nextDiff = home - away;
  const prevDiff = prev ? prev.home - prev.away : -Infinity;
  const improved = !prev || nextDiff > prevDiff || (nextDiff === prevDiff && home > prev.home);
  if (!improved) return prev;
  const record = { home, away };
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(record));
  } catch {
    // Storage may be unavailable in restricted contexts; keep running cleanly.
  }
  return record;
}

function formatBestLabel(record) {
  if (!record) return '';
  if (typeof record === 'string') return record;
  return `${record.home}-${record.away}`;
}

function announce(message) {
  if (statusEl) statusEl.textContent = message;
}

function runShot(name) {
  renderer.setTheme(currentTheme);
  const scene = stageShot(name, match, random);
  const ui = {
    charge: 0,
    muted: false,
    // Staged screenshots are renders of the game, not the attract/demo mode:
    // keep the DEMO MODE badge for real ?demo=1 play only.
    demo: false,
    theme: currentTheme,
    bestLabel: formatBestLabel(scene.best),
    clickTarget: null,
  };
  announce(`Shot staged: ${name} (${THEMES[currentTheme].label}). Score ${match.state.score.home}-${match.state.score.away}.`);
  let painted = 0;
  function paint() {
    renderer.draw(match.state, scene.screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let demo = demoParam;
  let screen = demo ? SCREEN_PLAY : SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  input.onFirstInput(() => {
    audio.resume();
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Digit1' || event.code === 'Numpad1') {
      applyTheme('dusk', true);
    } else if (event.code === 'Digit2' || event.code === 'Numpad2') {
      applyTheme('ink', true);
    } else if (event.code === 'Digit3' || event.code === 'Numpad3') {
      applyTheme('arcade', true);
    } else if (event.code === 'KeyT') {
      cycleTheme();
    }
  });

  function startMatch() {
    match.reset();
    input.resetCharge();
    input.clearClickTarget();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.resume();
    audio.playWhistle('short');
    announce('Kickoff! TIDE vs SUN.');
  }

  function resumeSecondHalf() {
    match.startSecondHalf();
    input.resetCharge();
    input.clearClickTarget();
    screen = SCREEN_PLAY;
    audio.playWhistle('short');
    announce(`Second half underway. Score ${match.state.score.home}-${match.state.score.away}.`);
  }

  function handleWorldEvents(events) {
    if (events & EVENT_KICK) audio.playKick(match.state.ball.kickPower || 0.75);
    if (events & EVENT_PASS) audio.playPass();
    if (events & EVENT_SAVE) audio.playKick(0.55);

    if (events & EVENT_GOAL) {
      audio.playGoalCheer();
      const s = match.state.lastScorer;
      const scorerText = s ? `${s.name} (#${s.number}) ` : '';
      const teamText = s && s.team === TEAM_HOME ? 'TIDE' : 'SUN';
      announce(`GOAL! ${scorerText}scores for ${teamText}. ${match.state.score.home}-${match.state.score.away}.`);
    }

    if (events & EVENT_HALFTIME) {
      audio.playWhistle('halftime');
      if (!demo) {
        screen = SCREEN_HALFTIME;
        input.resetCharge();
        announce(`Half time. TIDE ${match.state.score.home} - ${match.state.score.away} SUN. Press Space for 2nd half.`);
      } else {
        announce(`Half time (Demo). ${match.state.score.home}-${match.state.score.away}.`);
      }
    }

    if (events & EVENT_FULLTIME) {
      audio.playWhistle('fulltime');
      screen = SCREEN_FULLTIME;
      input.resetCharge();
      if (!demo) {
        best = saveBest(match.state.score.home, match.state.score.away);
      }
      announce(`Full time! TIDE ${match.state.score.home} - ${match.state.score.away} SUN. Press R to play again.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Audio muted.' : 'Audio unmuted.');
    }

    if (actions & ACTION_RESTART) {
      demo = demoParam;
      startMatch();
      return;
    }

    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CLICK) {
        const click = input.takeClick();
        const pickedTheme = click ? renderer.hitTestTitleTheme(click.x, click.y) : null;
        if (pickedTheme) {
          input.clearClickTarget();
          applyTheme(pickedTheme, true);
          return;
        }
        demo = false;
        startMatch();
        return;
      }
      if (actions & ACTION_CONFIRM) {
        input.takeClick();
        demo = false;
        startMatch();
      }
      return;
    }

    if (screen === SCREEN_HALFTIME) {
      if (actions & (ACTION_CONFIRM | ACTION_CLICK)) {
        input.takeClick();
        resumeSecondHalf();
      }
      return;
    }

    if (screen === SCREEN_FULLTIME) {
      if (actions & (ACTION_CONFIRM | ACTION_CLICK)) {
        input.takeClick();
        startMatch();
      }
      return;
    }

    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Match resumed.');
      }
      return;
    }

    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        input.resetCharge();
        announce('Paused. Press P or Space to resume.');
        return;
      }
      if (actions & ACTION_PASS) {
        pendingPass = true;
      }
    }
  }

  let pendingPass = false;

  function stepOnce() {
    if (screen === SCREEN_TITLE) {
      match.state.elapsed += STEP;
      return;
    }

    const allowCharging = screen === SCREEN_PLAY && !demo && match.state.phase === PHASE_PLAY;
    input.update(STEP, allowCharging);

    let stepInput = null;
    if (!demo) {
      const dir = input.direction();
      const click = input.takeClick();
      const shotPower = input.takeShot();
      stepInput = {
        moveX: dir.x,
        moveY: dir.y,
        sprint: input.sprinting(),
        pass: pendingPass,
        shotPower,
        click,
        clickTarget: input.clickTarget(),
      };
      pendingPass = false;

      // Clear move target once the controlled player arrives.
      if (stepInput.clickTarget) {
        const controlled = match.state.players[match.state.controlledId];
        if (controlled && Math.hypot(controlled.x - stepInput.clickTarget.x, controlled.y - stepInput.clickTarget.y) < 18) {
          input.clearClickTarget();
        }
      }
    } else {
      pendingPass = false;
      input.takeClick();
      input.takeShot();
    }

    const events = match.step(STEP, stepInput, demo);
    handleWorldEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min((now - last) / 1000, MAX_FRAME);
    accumulator += frameDt;
    last = now;

    if (themeToastTimer > 0) {
      themeToastTimer = Math.max(0, themeToastTimer - frameDt);
    }

    handleActions();

    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        stepOnce();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    const toastAlpha = themeToastTimer > 0 ? Math.min(1, themeToastTimer / 0.35) : 0;
    const ui = {
      charge: screen === SCREEN_PLAY && !demo ? input.charge() : 0,
      muted: audio.isMuted(),
      demo,
      theme: currentTheme,
      themeToast: toastAlpha > 0 ? { text: themeToastText, alpha: toastAlpha } : null,
      bestLabel: formatBestLabel(best),
      clickTarget: screen === SCREEN_PLAY && !demo ? input.clickTarget() : null,
    };
    renderer.draw(match.state, screen, ui);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY && !demo) {
      screen = SCREEN_PAUSED;
      input.resetCharge();
      announce('Paused.');
    }
  });

  if (demo) {
    announce('Dusk Derby — Demo attract mode underway.');
  } else {
    announce('Dusk Derby — Stick-Figure Soccer 5v5. Press Space or click to kick off, 1/2/3 or T for themes.');
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
