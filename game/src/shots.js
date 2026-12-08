// Deterministic screenshot scene staging for ?shot=kickoff|play|goal|fulltime.
// Every scene runs the real soccer rules forward using the seeded PRNG and demo AI.
import { STEP, TEAM_HOME } from './config.js';
import {
  EVENT_GOAL,
  PHASE_FULLTIME,
  PHASE_PLAY,
  shootBall,
} from './world.js';
import { SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 35;
const GOAL_MAX_SECONDS = 120;
const FULLTIME_MAX_SECONDS = 320;
const GOAL_SETTLE_STEPS = 14;

function formatBestFromState(state) {
  return `${state.score.home}-${state.score.away}`;
}

export function stageShot(name, match, random = null) {
  match.reset();

  if (name === 'play') {
    const targetSteps = Math.round(PLAY_SECONDS / STEP);
    for (let i = 0; i < targetSteps; i += 1) {
      match.step(STEP, null, true);
    }
    // If the snapshot landed mid-celebration or kickoff pause, step forward briefly into active play.
    const extraSteps = Math.round(4 / STEP);
    for (let i = 0; i < extraSteps && match.state.phase !== PHASE_PLAY; i += 1) {
      match.step(STEP, null, true);
    }
    return {
      screen: SCREEN_PLAY,
      best: formatBestFromState(match.state),
    };
  }

  if (name === 'goal') {
    const maxSteps = Math.round(GOAL_MAX_SECONDS / STEP);
    let scored = false;
    for (let i = 0; i < maxSteps; i += 1) {
      const events = match.step(STEP, null, true);
      if (events & EVENT_GOAL) {
        scored = true;
        break;
      }
    }

    // Fallback safety if a rare seed stays 0-0 for 120s: stage a clean live breakaway finish.
    if (!scored) {
      const striker = match.state.players.find((p) => p.team === TEAM_HOME && p.role === 'FW');
      const oppGk = match.state.players.find((p) => p.team !== TEAM_HOME && p.role === 'GK');
      if (striker) {
        match.state.phase = PHASE_PLAY;
        striker.x = 1045;
        striker.y = 334;
        if (oppGk) oppGk.y = 432;
        shootBall(match.state, striker, 140, -18, 0.95, random);
        for (let i = 0; i < Math.round(2 / STEP); i += 1) {
          if (match.step(STEP, null, true) & EVENT_GOAL) {
            scored = true;
            break;
          }
        }
      }
    }

    // Let the ball nestle into the rippling net while keeping the GOAL! banner bright.
    if (scored) {
      for (let i = 0; i < GOAL_SETTLE_STEPS; i += 1) {
        match.step(STEP, null, true);
      }
    }

    return {
      screen: SCREEN_PLAY,
      best: formatBestFromState(match.state),
    };
  }

  if (name === 'fulltime') {
    const maxSteps = Math.round(FULLTIME_MAX_SECONDS / STEP);
    for (let i = 0; i < maxSteps; i += 1) {
      match.step(STEP, null, true);
      if (match.state.phase === PHASE_FULLTIME) break;
    }
    return {
      screen: SCREEN_FULLTIME,
      best: formatBestFromState(match.state),
    };
  }

  // Default / 'kickoff': fresh match at kickoff with title overlay and all players visible.
  match.state.elapsed = 0.6;
  return {
    screen: SCREEN_TITLE,
    best: '',
  };
}
