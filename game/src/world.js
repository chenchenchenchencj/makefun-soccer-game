// Match simulation for Dusk Derby: five-a-side rules, ball and player
// physics, and the away-side AI. This module never touches the DOM or a
// canvas, so it can run headless for balance checks.
import { TEAM_HOME, TEAM_AWAY, TEAMS, PITCH, TIMERS, MATCH_SECONDS, HALF_SECONDS, PLAYER_PHYSICS, BALL_PHYSICS } from './config.js';

export { TEAM_HOME, TEAM_AWAY };

export const EVENT_GOAL = 1 << 0;
export const EVENT_HALFTIME = 1 << 1;
export const EVENT_FULLTIME = 1 << 2;
export const EVENT_KICK = 1 << 3;
export const EVENT_PASS = 1 << 4;
export const EVENT_SAVE = 1 << 5;

export const PHASE_KICKOFF = 'kickoff';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_HALFTIME = 'halftime';
export const PHASE_FULLTIME = 'fulltime';

const GOAL_POSTS = [
  { x: PITCH.left, y: PITCH.goalTop },
  { x: PITCH.left, y: PITCH.goalBottom },
  { x: PITCH.right, y: PITCH.goalTop },
  { x: PITCH.right, y: PITCH.goalBottom },
];

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function hypot(dx, dy) {
  return Math.sqrt(dx * dx + dy * dy);
}

function normalize(dx, dy) {
  const len = hypot(dx, dy);
  if (len < 1e-6) return { x: 0, y: 0, len: 0 };
  return { x: dx / len, y: dy / len, len };
}

function createPlayers() {
  const players = [];
  let id = 0;
  for (let t = 0; t < TEAMS.length; t += 1) {
    const teamDef = TEAMS[t];
    for (let i = 0; i < teamDef.roster.length; i += 1) {
      const slot = teamDef.roster[i];
      players.push({
        id,
        team: teamDef.id,
        role: slot.role,
        number: slot.number,
        name: slot.name,
        x: slot.homeX,
        y: slot.homeY,
        vx: 0,
        vy: 0,
        homeX: slot.homeX,
        homeY: slot.homeY,
        facing: teamDef.attackDir > 0 ? 0 : Math.PI,
        stamina: 1,
        speed: slot.role === 'GK' ? PLAYER_PHYSICS.gkSpeed : PLAYER_PHYSICS.baseSpeed,
        tackleTimer: 0,
        tackleCooldown: 0,
        stunTimer: 0,
        diveTimer: 0,
        diveCooldown: 0,
        aiDecisionTimer: 0,
        holdTimer: 0,
        stridePhase: id * 1.1,
      });
      id += 1;
    }
  }
  return players;
}

function createBall() {
  return {
    x: PITCH.centerX,
    y: PITCH.centerY,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    spin: 0,
    spinAngle: 0,
    owner: null,
    lastTouchTeam: TEAM_HOME,
    lastTouchPlayer: null,
    pickupCooldown: 0,
    shotByTeam: -1,
    kickPower: 0,
  };
}

function spawnParticles(state, x, y, color, count, speed, random) {
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const mag = speed * (0.35 + random() * 0.85);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag,
      life: 0.25 + random() * 0.45,
      maxLife: 0.7,
      size: 2.5 + random() * 3.5,
      color,
    });
  }
  if (state.particles.length > 96) {
    state.particles.splice(0, state.particles.length - 96);
  }
}

function findPlayerById(state, id) {
  if (id === null || id === undefined) return null;
  return state.players[id] || null;
}

/** Switch user control to the nearest outfield Neon Tide player to the ball (or to the carrier). */
export function switchControl(state) {
  const owner = findPlayerById(state, state.ball.owner);
  if (owner && owner.team === TEAM_HOME && owner.role !== 'GK') {
    state.controlledId = owner.id;
    return owner.id;
  }
  let bestId = state.controlledId;
  let bestDist = Infinity;
  for (let i = 0; i < state.players.length; i += 1) {
    const p = state.players[i];
    if (p.team !== TEAM_HOME || p.role === 'GK') continue;
    const d = hypot(p.x - state.ball.x, p.y - state.ball.y);
    if (d < bestDist) {
      bestDist = d;
      bestId = p.id;
    }
  }
  state.controlledId = bestId;
  return bestId;
}

/** Place all 10 players and the ball for a kickoff taken by `team`. */
export function kickoff(state, team = TEAM_HOME) {
  state.kickoffTeam = team;
  state.phase = PHASE_KICKOFF;
  state.phaseTimer = TIMERS.kickoff;
  state.goalFlash = 0;
  // Brief grace after every kickoff: the opposing striker starts close and sprints
  // straight at the carrier, so without this the carrier is stripped within a second
  // before the player has had any chance to pass or turn. AI tackles wait it out.
  state.kickoffGrace = 1.2;

  const ball = state.ball;
  ball.x = PITCH.centerX;
  ball.y = PITCH.centerY;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.spin = 0;
  ball.owner = null;
  ball.pickupCooldown = 0;
  ball.shotByTeam = -1;

  for (let i = 0; i < state.players.length; i += 1) {
    const p = state.players[i];
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.facing = TEAMS[p.team].attackDir > 0 ? 0 : Math.PI;
    p.tackleTimer = 0;
    p.tackleCooldown = 0;
    p.stunTimer = 0;
    p.diveTimer = 0;
    p.diveCooldown = 0;
    p.holdTimer = 0;
    p.stamina = Math.max(p.stamina, 0.78);

    // Move the kickoff team's striker right behind the centre spot; push opposing striker back.
    if (p.role === 'FW') {
      if (p.team === team) {
        p.x = PITCH.centerX - TEAMS[p.team].attackDir * 28;
        p.y = PITCH.centerY;
      } else {
        p.x = PITCH.centerX - TEAMS[p.team].attackDir * 104;
        p.y = PITCH.centerY;
      }
    }
  }

  switchControl(state);
}

/** Reset the entire match back to 0-0, 1st half, 180s on the clock. */
export function resetMatch(state) {
  state.score.home = 0;
  state.score.away = 0;
  state.clock = MATCH_SECONDS;
  state.half = 1;
  state.goalFlash = 0;
  state.netRipple = 0;
  state.goalSide = 1;
  state.lastScorer = null;
  state.scorers.length = 0;
  state.particles.length = 0;
  state.stats.shots[0] = 0;
  state.stats.shots[1] = 0;
  state.stats.saves[0] = 0;
  state.stats.saves[1] = 0;
  state.stats.passes[0] = 0;
  state.stats.passes[1] = 0;
  state.elapsed = 0;

  for (let i = 0; i < state.players.length; i += 1) {
    state.players[i].stamina = 1;
  }
  kickoff(state, TEAM_HOME);
}

/** Fire a charged shot from `player` along `(aimX, aimY)` with power `charge` in 0..1. */
export function shootBall(state, player, aimX, aimY, charge = 0.65, random = null) {
  const ball = state.ball;
  if (!player) return 0;

  let dir = normalize(aimX, aimY);
  if (dir.len < 0.01) {
    dir = { x: Math.cos(player.facing), y: Math.sin(player.facing), len: 1 };
  }

  const power = clamp(charge, 0.15, 1);
  const spread = random ? (random() - 0.5) * (0.07 + 0.05 * (1 - power)) : 0;
  const angle = Math.atan2(dir.y, dir.x) + spread;
  const speed = BALL_PHYSICS.shotSpeedMin + (BALL_PHYSICS.shotSpeedMax - BALL_PHYSICS.shotSpeedMin) * power;

  ball.owner = null;
  ball.pickupCooldown = BALL_PHYSICS.pickupCooldown;
  ball.lastTouchTeam = player.team;
  ball.lastTouchPlayer = player.id;
  ball.shotByTeam = player.team;
  ball.kickPower = power;
  ball.x = player.x + Math.cos(angle) * (BALL_PHYSICS.dribbleOffset + 4);
  ball.y = player.y + Math.sin(angle) * (BALL_PHYSICS.dribbleOffset + 4);
  ball.vx = Math.cos(angle) * speed + player.vx * 0.22;
  ball.vy = Math.sin(angle) * speed + player.vy * 0.22;
  ball.vz = BALL_PHYSICS.shotLoftBase + BALL_PHYSICS.shotLoftMax * power;
  ball.spin = (random ? (random() - 0.5) * 18 : 8) * (0.6 + power);
  player.facing = angle;
  player.holdTimer = 0;
  state.stats.shots[player.team] += 1;

  if (random) {
    spawnParticles(state, ball.x, ball.y, TEAMS[player.team].shirt, 7, 140, random);
  }
  return EVENT_KICK;
}

/** Find the best teammate in `aimX, aimY` direction (or nearest open teammate). */
function pickPassTarget(state, passer, aimX, aimY) {
  const aim = normalize(aimX, aimY);
  const hasAim = aim.len > 0.1;
  const fx = hasAim ? aim.x : Math.cos(passer.facing);
  const fy = hasAim ? aim.y : Math.sin(passer.facing);

  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < state.players.length; i += 1) {
    const p = state.players[i];
    if (p.team !== passer.team || p.id === passer.id) continue;
    const dx = p.x - passer.x;
    const dy = p.y - passer.y;
    const dist = hypot(dx, dy);
    if (dist < 28 || dist > 620) continue;
    const dot = (dx / dist) * fx + (dy / dist) * fy;
    if (dot < -0.25) continue;
    const gkPenalty = p.role === 'GK' ? -0.55 : 0;
    const score = dot * 1.6 - dist / 520 + gkPenalty;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

/** Pass the ball from `player` to `explicitTarget` or the nearest teammate in `(aimX, aimY)`. */
export function passBall(state, player, aimX, aimY, explicitTarget = null) {
  const ball = state.ball;
  if (!player) return 0;

  const target = explicitTarget && explicitTarget.team === player.team && explicitTarget.id !== player.id
    ? explicitTarget
    : pickPassTarget(state, player, aimX, aimY);

  let tx;
  let ty;
  let speed;
  if (target) {
    // Lead the pass slightly based on target velocity.
    const dist = hypot(target.x - player.x, target.y - player.y);
    const lead = clamp(dist / 620, 0.08, 0.35);
    tx = target.x + target.vx * lead - player.x;
    ty = target.y + target.vy * lead - player.y;
    speed = clamp(dist * 1.45 + 210, BALL_PHYSICS.passSpeedMin, BALL_PHYSICS.passSpeedMax);
  } else {
    const dir = normalize(aimX, aimY);
    tx = dir.len > 0.1 ? dir.x : Math.cos(player.facing);
    ty = dir.len > 0.1 ? dir.y : Math.sin(player.facing);
    speed = BALL_PHYSICS.passSpeedMin;
  }

  const n = normalize(tx, ty);
  const angle = Math.atan2(n.y, n.x);

  ball.owner = null;
  ball.pickupCooldown = BALL_PHYSICS.pickupCooldown;
  ball.lastTouchTeam = player.team;
  ball.lastTouchPlayer = player.id;
  ball.shotByTeam = -1;
  ball.kickPower = 0.4;
  ball.x = player.x + n.x * (BALL_PHYSICS.dribbleOffset + 3);
  ball.y = player.y + n.y * (BALL_PHYSICS.dribbleOffset + 3);
  ball.vx = n.x * speed;
  ball.vy = n.y * speed;
  ball.vz = 42;
  ball.spin = 5;
  player.facing = angle;
  player.holdTimer = 0;
  state.stats.passes[player.team] += 1;

  if (player.team === TEAM_HOME && target && target.role !== 'GK') {
    state.controlledId = target.id;
  }
  return EVENT_PASS;
}

/** Attempt a tackle lunge toward the ball or current facing direction. */
function attemptTackle(state, player, aimX, aimY, random) {
  if (player.tackleCooldown > 0 || player.stunTimer > 0 || player.stamina < 0.12) return 0;
  let dir = normalize(aimX, aimY);
  if (dir.len < 0.1) {
    const toBall = normalize(state.ball.x - player.x, state.ball.y - player.y);
    dir = toBall.len < 160 ? toBall : { x: Math.cos(player.facing), y: Math.sin(player.facing), len: 1 };
  }
  player.tackleTimer = PLAYER_PHYSICS.tackleDuration;
  player.tackleCooldown = PLAYER_PHYSICS.tackleCooldown;
  player.stamina = Math.max(0, player.stamina - PLAYER_PHYSICS.staminaDrainTackle);
  player.vx = dir.x * PLAYER_PHYSICS.tackleSpeed;
  player.vy = dir.y * PLAYER_PHYSICS.tackleSpeed;
  player.facing = Math.atan2(dir.y, dir.x);
  spawnParticles(state, player.x, player.y, '#d8f5e3', 4, 80, random);
  return 0;
}

function updatePlayerTimers(player, dt) {
  if (player.tackleTimer > 0) player.tackleTimer = Math.max(0, player.tackleTimer - dt);
  if (player.tackleCooldown > 0) player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
  if (player.stunTimer > 0) player.stunTimer = Math.max(0, player.stunTimer - dt);
  if (player.diveTimer > 0) player.diveTimer = Math.max(0, player.diveTimer - dt);
  if (player.diveCooldown > 0) player.diveCooldown = Math.max(0, player.diveCooldown - dt);
  if (player.aiDecisionTimer > 0) player.aiDecisionTimer = Math.max(0, player.aiDecisionTimer - dt);
}

function applyMovement(player, moveX, moveY, wantSprint, hasBall, dt) {
  if (player.diveTimer > 0) {
    player.vx *= Math.exp(-2.8 * dt);
    player.vy *= Math.exp(-2.8 * dt);
    return;
  }
  if (player.tackleTimer > 0) {
    player.vx *= Math.exp(-3.4 * dt);
    player.vy *= Math.exp(-3.4 * dt);
    return;
  }

  const norm = normalize(moveX, moveY);
  const moving = norm.len > 0.05;
  const stunned = player.stunTimer > 0;
  const sprinting = moving && wantSprint && !stunned && player.stamina > 0.05;

  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - PLAYER_PHYSICS.staminaDrainSprint * dt);
  } else {
    const regen = moving ? PLAYER_PHYSICS.staminaRegenMove : PLAYER_PHYSICS.staminaRegenIdle;
    player.stamina = Math.min(1, player.stamina + regen * dt);
  }

  let maxSpeed = player.speed;
  if (sprinting) maxSpeed *= PLAYER_PHYSICS.sprintMultiplier;
  if (hasBall) maxSpeed *= PLAYER_PHYSICS.dribbleSpeedScale;
  if (stunned) maxSpeed *= 0.35;

  const targetVx = moving ? norm.x * maxSpeed : 0;
  const targetVy = moving ? norm.y * maxSpeed : 0;
  const blend = 1 - Math.exp(-PLAYER_PHYSICS.accel * dt);
  player.vx += (targetVx - player.vx) * blend;
  player.vy += (targetVy - player.vy) * blend;

  if (moving) {
    player.facing = Math.atan2(norm.y, norm.x);
    player.stridePhase += hypot(player.vx, player.vy) * dt * 0.045;
  }
}

function keepPlayerInBounds(player) {
  const r = PLAYER_PHYSICS.radius;
  const minX = PITCH.left + r * 0.6;
  const maxX = PITCH.right - r * 0.6;
  const minY = PITCH.top + r * 0.6;
  const maxY = PITCH.bottom - r * 0.6;
  if (player.x < minX) {
    player.x = minX;
    player.vx = Math.max(0, player.vx);
  } else if (player.x > maxX) {
    player.x = maxX;
    player.vx = Math.min(0, player.vx);
  }
  if (player.y < minY) {
    player.y = minY;
    player.vy = Math.max(0, player.vy);
  } else if (player.y > maxY) {
    player.y = maxY;
    player.vy = Math.min(0, player.vy);
  }
}

function findNearestOpponent(state, player) {
  let closest = null;
  let bestDist = Infinity;
  for (let i = 0; i < state.players.length; i += 1) {
    const other = state.players[i];
    if (other.team === player.team) continue;
    const d = hypot(other.x - player.x, other.y - player.y);
    if (d < bestDist) {
      bestDist = d;
      closest = other;
    }
  }
  return { player: closest, dist: bestDist };
}

function findClosestTeamChaser(state, team) {
  let best = null;
  let bestDist = Infinity;
  for (let i = 0; i < state.players.length; i += 1) {
    const p = state.players[i];
    if (p.team !== team || p.role === 'GK') continue;
    const d = hypot(p.x - state.ball.x, p.y - state.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

/** Goalkeeper positioning, dive burst on fast incoming shots, and clearance when holding ball. */
function stepGoalkeeperAI(state, gk, dt, random) {
  const ball = state.ball;
  const ownGoalX = gk.team === TEAM_HOME ? PITCH.left : PITCH.right;
  const dirOut = TEAMS[gk.team].attackDir;

  if (ball.owner === gk.id) {
    gk.holdTimer += dt;
    applyMovement(gk, dirOut * 0.4, (PITCH.centerY - gk.y) * 0.01, false, true, dt);
    if (gk.holdTimer > 0.42) {
      // Pass out to an open outfield teammate rather than holding the ball.
      let bestMate = null;
      let bestScore = -Infinity;
      for (let i = 0; i < state.players.length; i += 1) {
        const mate = state.players[i];
        if (mate.team !== gk.team || mate.id === gk.id) continue;
        const { dist: oppDist } = findNearestOpponent(state, mate);
        const forward = (mate.x - gk.x) * dirOut;
        const score = oppDist * 1.4 + forward * 0.35;
        if (score > bestScore) {
          bestScore = score;
          bestMate = mate;
        }
      }
      if (bestMate) {
        return passBall(state, gk, bestMate.x - gk.x, bestMate.y - gk.y, bestMate);
      }
      return shootBall(state, gk, dirOut, (random() - 0.5) * 0.6, 0.55, random);
    }
    return 0;
  }

  // Check for fast incoming shot toward own goal to trigger goalkeeper dive burst.
  const ballSpeed = hypot(ball.vx, ball.vy);
  const movingTowardGoal = ball.vx * dirOut < -140;
  const distToGoalLine = Math.abs(ball.x - ownGoalX);

  if (
    ball.owner === null
    && movingTowardGoal
    && distToGoalLine < PLAYER_PHYSICS.gkDiveRangeX
    && ballSpeed > PLAYER_PHYSICS.gkDiveMinBallSpeed
    && gk.diveCooldown <= 0
    && gk.diveTimer <= 0
  ) {
    const timeToLine = Math.max(0.05, (gk.x - ball.x) / ball.vx);
    const predictedY = clamp(ball.y + ball.vy * timeToLine, PITCH.goalTop + 14, PITCH.goalBottom - 14);
    const dy = predictedY - gk.y;
    if (Math.abs(dy) > 22 && Math.abs(dy) < 135 && predictedY >= PITCH.goalTop - 10 && predictedY <= PITCH.goalBottom + 10) {
      const diveDir = normalize(dirOut * 16, dy);
      gk.diveTimer = PLAYER_PHYSICS.gkDiveDuration;
      gk.diveCooldown = PLAYER_PHYSICS.gkDiveCooldown;
      gk.vx = diveDir.x * PLAYER_PHYSICS.gkDiveSpeed;
      gk.vy = diveDir.y * PLAYER_PHYSICS.gkDiveSpeed;
      gk.facing = Math.atan2(diveDir.y, diveDir.x);
      spawnParticles(state, gk.x, gk.y, TEAMS[gk.team].shirt, 5, 95, random);
      return 0;
    }
  }

  // Position along the goal arc between ball and center of goal mouth.
  const attackFactor = clamp(1 - distToGoalLine / 520, 0, 1);
  const targetX = ownGoalX + dirOut * (30 + attackFactor * 26);
  const targetY = clamp(
    PITCH.centerY + (ball.y - PITCH.centerY) * (0.48 + attackFactor * 0.32),
    PITCH.goalTop + 20,
    PITCH.goalBottom - 20,
  );

  // Rush loose ball inside the 6-yard area if nobody holds it.
  let dx = targetX - gk.x;
  let dy = targetY - gk.y;
  let sprint = false;
  if (ball.owner === null && distToGoalLine < 115 && Math.abs(ball.y - PITCH.centerY) < 120) {
    dx = ball.x - gk.x;
    dy = ball.y - gk.y;
    sprint = true;
  }

  const dist = hypot(dx, dy);
  if (dist > 6) {
    applyMovement(gk, dx / dist, dy / dist, sprint || dist > 55, false, dt);
  } else {
    applyMovement(gk, 0, 0, false, false, dt);
    gk.facing = Math.atan2(ball.y - gk.y, ball.x - gk.x);
  }
  return 0;
}

/** Outfield AI for both teams (demo mode & teammates / Solar Kestrels opponents). */
function stepOutfieldAI(state, player, dt, random) {
  const ball = state.ball;
  const dir = TEAMS[player.team].attackDir;
  const oppGoalX = dir > 0 ? PITCH.right : PITCH.left;
  const ownGoalX = dir > 0 ? PITCH.left : PITCH.right;
  const owner = findPlayerById(state, ball.owner);

  // 1. Player currently holds the ball: shoot, pass, or dribble toward goal.
  if (owner && owner.id === player.id) {
    player.holdTimer += dt;
    const distToGoal = hypot(oppGoalX - player.x, PITCH.centerY - player.y);
    const { player: nearestOpp, dist: oppDist } = findNearestOpponent(state, player);

    // Shoot when within range and angle is decent.
    const inShootZone = distToGoal < 335 && Math.abs(player.y - PITCH.centerY) < 205;
    if (inShootZone && player.holdTimer > 0.18 && player.aiDecisionTimer <= 0) {
      const oppGk = state.players.find((p) => p.team !== player.team && p.role === 'GK');
      // Aim toward the corner away from the opposing goalkeeper, with natural variance.
      const cornerOffset = oppGk && oppGk.y > PITCH.centerY ? -58 : 58;
      const jitter = (random() - 0.5) * 26;
      const targetY = clamp(PITCH.centerY + cornerOffset + jitter, PITCH.goalTop + 18, PITCH.goalBottom - 18);
      const power = clamp(0.72 + (distToGoal / 440) * 0.24, 0.7, 0.98);
      player.aiDecisionTimer = 0.28;
      return shootBall(state, player, oppGoalX - player.x, targetY - player.y, power, random);
    }

    // Look for a forward/open pass if under pressure or holding for a moment.
    if ((oppDist < 78 || player.holdTimer > 1.45) && player.aiDecisionTimer <= 0) {
      let bestMate = null;
      let bestScore = -Infinity;
      for (let i = 0; i < state.players.length; i += 1) {
        const mate = state.players[i];
        if (mate.team !== player.team || mate.id === player.id || mate.role === 'GK') continue;
        const progress = (mate.x - player.x) * dir;
        if (progress < -55) continue;
        const { dist: mateSpace } = findNearestOpponent(state, mate);
        const dist = hypot(mate.x - player.x, mate.y - player.y);
        if (dist < 60 || dist > 460) continue;
        const score = progress * 0.95 + mateSpace * 1.1 - dist * 0.12;
        if (score > bestScore) {
          bestScore = score;
          bestMate = mate;
        }
      }
      if (bestMate && (oppDist < 88 || bestScore > 95)) {
        player.aiDecisionTimer = 0.38;
        return passBall(state, player, bestMate.x - player.x, bestMate.y - player.y, bestMate);
      }
    }

    // Dribble toward the opponent goal, curving inward from touchlines and weaving around tacklers.
    let goalVec = normalize(oppGoalX - player.x, PITCH.centerY - player.y);
    let steerX = goalVec.x;
    let steerY = goalVec.y;

    // Curve away from top/bottom walls so players cut inside into shooting lanes.
    if (player.y < PITCH.top + 85) steerY += 0.55;
    if (player.y > PITCH.bottom - 85) steerY -= 0.55;

    // Sidestep a close defender.
    if (nearestOpp && oppDist < 105) {
      const awayY = player.y >= nearestOpp.y ? 1 : -1;
      steerY += awayY * 0.65;
      if ((nearestOpp.x - player.x) * dir > 0) steerX *= 0.85;
    }

    const sprint = player.stamina > 0.35 && oppDist < 180;
    applyMovement(player, steerX, steerY, sprint, true, dt);
    return 0;
  }

  // 2. Team has possession (support runs into space).
  if (owner && owner.team === player.team) {
    const pushX = player.role === 'DF' ? 145 : player.role === 'MF' ? 230 : 285;
    const laneOffset = player.homeY < PITCH.centerY - 40 ? -125 : player.homeY > PITCH.centerY + 40 ? 125 : 0;
    const targetX = clamp(
      owner.x + dir * (player.role === 'DF' ? -90 : pushX * 0.62),
      PITCH.left + 95,
      PITCH.right - 95,
    );
    const wave = Math.sin(state.elapsed * 1.3 + player.id * 1.7) * 34;
    const targetY = clamp(
      laneOffset === 0 ? PITCH.centerY + wave : PITCH.centerY + laneOffset + wave * 0.6,
      PITCH.top + 68,
      PITCH.bottom - 68,
    );
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const dist = hypot(dx, dy);
    if (dist > 14) {
      applyMovement(player, dx / dist, dy / dist, dist > 140 && player.stamina > 0.45, false, dt);
    } else {
      applyMovement(player, 0, 0, false, false, dt);
      player.facing = Math.atan2(ball.y - player.y, ball.x - player.x);
    }
    return 0;
  }

  // 3. Defending or chasing a loose ball.
  const chaser = findClosestTeamChaser(state, player.team);
  if (chaser && chaser.id === player.id) {
    // Predict ball slightly ahead.
    const leadX = clamp(ball.x + ball.vx * 0.14, PITCH.left + 20, PITCH.right - 20);
    const leadY = clamp(ball.y + ball.vy * 0.14, PITCH.top + 20, PITCH.bottom - 20);
    const dx = leadX - player.x;
    const dy = leadY - player.y;
    const dist = hypot(dx, dy);

    // Attempt tackle when closing in on an opposing carrier. The trigger uses the
    // carrier's own position (not the predicted ball spot), so a tackle cannot start
    // from ~100px away and lunge the whole gap: the tackler must genuinely catch up.
    const ownerDist = owner ? hypot(owner.x - player.x, owner.y - player.y) : Infinity;
    if (owner && owner.team !== player.team && state.kickoffGrace <= 0 && ownerDist < PLAYER_PHYSICS.tackleReach + 14 && dist < PLAYER_PHYSICS.tackleReach + 24 && player.tackleCooldown <= 0 && player.stamina > 0.25) {
      return attemptTackle(state, player, owner.x - player.x, owner.y - player.y, random);
    }

    applyMovement(player, dx, dy, dist > 55 && player.stamina > 0.2, false, dt);
    return 0;
  }

  // Non-chaser defensive shape: shift between home anchor, ball, and own goal to mark space.
  const ballShiftX = (ball.x - PITCH.centerX) * 0.42;
  const ballShiftY = (ball.y - PITCH.centerY) * 0.36;
  const defendBias = player.role === 'DF' ? -dir * 75 : player.role === 'MF' ? -dir * 35 : 20 * dir;
  const targetX = clamp(
    (player.homeX + ownGoalX) * 0.35 + player.homeX * 0.65 + ballShiftX + defendBias,
    PITCH.left + 115,
    PITCH.right - 115,
  );
  const targetY = clamp(player.homeY + ballShiftY, PITCH.top + 60, PITCH.bottom - 60);
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = hypot(dx, dy);
  if (dist > 14) {
    applyMovement(player, dx / dist, dy / dist, dist > 150 && player.stamina > 0.4, false, dt);
  } else {
    applyMovement(player, 0, 0, false, false, dt);
    player.facing = Math.atan2(ball.y - player.y, ball.x - player.x);
  }
  return 0;
}

/** Human-controlled outfield player update. */
function stepControlledPlayer(state, player, input, dt, random) {
  let events = 0;
  const ball = state.ball;
  const hasBall = ball.owner === player.id;
  if (hasBall) player.holdTimer += dt;

  let moveX = input ? input.moveX : 0;
  let moveY = input ? input.moveY : 0;
  const sprint = input ? Boolean(input.sprint) : false;

  // Handle mouse click: click teammate to pass, or click pitch to move there.
  if (input && input.click) {
    const click = input.click;
    let clickedMate = null;
    let closestDist = 48;
    for (let i = 0; i < state.players.length; i += 1) {
      const p = state.players[i];
      if (p.team !== TEAM_HOME || p.id === player.id) continue;
      const d = hypot(p.x - click.x, p.y - click.y);
      if (d < closestDist) {
        closestDist = d;
        clickedMate = p;
      }
    }
    if (clickedMate && hasBall) {
      events |= passBall(state, player, clickedMate.x - player.x, clickedMate.y - player.y, clickedMate);
    } else if (clickedMate && !hasBall && clickedMate.role !== 'GK') {
      state.controlledId = clickedMate.id;
    }
  }

  // If no directional keyboard input, follow active clickTarget on the pitch.
  if (Math.abs(moveX) < 0.05 && Math.abs(moveY) < 0.05 && input && input.clickTarget) {
    const dx = input.clickTarget.x - player.x;
    const dy = input.clickTarget.y - player.y;
    const dist = hypot(dx, dy);
    if (dist > 14) {
      moveX = dx / dist;
      moveY = dy / dist;
    }
  }

  applyMovement(player, moveX, moveY, sprint, hasBall, dt);

  const aimX = Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05 ? moveX : Math.cos(player.facing);
  const aimY = Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05 ? moveY : Math.sin(player.facing);

  if (input && input.shotPower > 0) {
    if (hasBall) {
      events |= shootBall(state, player, aimX, aimY, input.shotPower, random);
    } else {
      events |= attemptTackle(state, player, aimX, aimY, random);
    }
  } else if (input && input.pass) {
    if (hasBall) {
      events |= passBall(state, player, aimX, aimY, null);
    } else {
      events |= attemptTackle(state, player, aimX, aimY, random);
    }
  }

  return events;
}

function resolvePlayerSeparations(state, dt) {
  const minDist = PLAYER_PHYSICS.radius * 2.02;
  const players = state.players;
  for (let i = 0; i < players.length; i += 1) {
    const a = players[i];
    for (let j = i + 1; j < players.length; j += 1) {
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = hypot(dx, dy);
      if (dist > 0.001 && dist < minDist) {
        const overlap = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        const push = PLAYER_PHYSICS.separationStrength * dt;
        a.vx -= nx * push;
        a.vy -= ny * push;
        b.vx += nx * push;
        b.vy += ny * push;
      }
    }
  }
}

function resolvePossessionAndTackles(state, random) {
  let events = 0;
  const ball = state.ball;
  const prevOwner = ball.owner;

  // 1. Check active tackles stealing ball from current carrier.
  const carrier = findPlayerById(state, ball.owner);
  if (carrier) {
    if (ball.pickupCooldown > 0) return 0;
    for (let i = 0; i < state.players.length; i += 1) {
      const p = state.players[i];
      if (p.team === carrier.team || p.stunTimer > 0) continue;
      const dist = hypot(p.x - carrier.x, p.y - carrier.y);
      const tackling = p.tackleTimer > 0 || p.diveTimer > 0;
      const stealDist = tackling ? PLAYER_PHYSICS.tackleReach : PLAYER_PHYSICS.radius * 1.28;
      if (dist < stealDist && (tackling || p.role === 'GK')) {
        carrier.stunTimer = PLAYER_PHYSICS.stunDuration;
        carrier.holdTimer = 0;
        ball.owner = p.id;
        ball.lastTouchTeam = p.team;
        ball.lastTouchPlayer = p.id;
        ball.pickupCooldown = 0.24;
        ball.z = 0;
        ball.vz = 0;
        p.holdTimer = 0;
        spawnParticles(state, ball.x, ball.y, TEAMS[p.team].shirt, 6, 115, random);
        if (p.role === 'GK') {
          state.stats.saves[p.team] += 1;
          events |= EVENT_SAVE;
        }
        break;
      }
    }
  } else {
    // 2. Loose ball pickup (including GK diving saves and outfield interceptions).
    const ballSpeed = hypot(ball.vx, ball.vy);
    const fastShot = ball.shotByTeam !== -1 && ballSpeed > 380;
    let winner = null;
    let bestDist = Infinity;
    for (let i = 0; i < state.players.length; i += 1) {
      const p = state.players[i];
      if (p.stunTimer > 0) continue;
      if (ball.pickupCooldown > 0 && p.id === ball.lastTouchPlayer) continue;
      // Don't let teammates accidentally magnetize a teammate's struck shot out of the air.
      if (fastShot && p.team === ball.shotByTeam) continue;
      const maxZ = p.role === 'GK' ? 52 : 30;
      if (ball.z > maxZ) continue;
      let reach;
      if (p.role === 'GK') {
        reach = p.diveTimer > 0 ? BALL_PHYSICS.controlRadius + 9 : BALL_PHYSICS.controlRadius + 2;
      } else if (fastShot) {
        // Outfielders only block fast shots when directly in the ball's body path.
        reach = PLAYER_PHYSICS.radius + BALL_PHYSICS.radius - 6;
      } else {
        reach = p.tackleTimer > 0 ? BALL_PHYSICS.controlRadius + 8 : BALL_PHYSICS.controlRadius;
      }
      const dist = hypot(p.x - ball.x, p.y - ball.y);
      if (dist < reach && dist < bestDist) {
        bestDist = dist;
        winner = p;
      }
    }

    if (winner) {
      const isShotSave = winner.role === 'GK' && ball.shotByTeam !== -1 && ball.shotByTeam !== winner.team && ballSpeed > 210;
      if (isShotSave) {
        state.stats.saves[winner.team] += 1;
        events |= EVENT_SAVE;
        spawnParticles(state, ball.x, ball.y, '#ffffff', 9, 155, random);
        // Strong corner shots can parry off the keeper's gloves into the box.
        if (ballSpeed > 590 && random() < 0.42) {
          const outDir = TEAMS[winner.team].attackDir;
          const deflectY = (ball.y - winner.y) * 5 + (random() - 0.5) * 180;
          ball.vx = outDir * (260 + random() * 140);
          ball.vy = deflectY;
          ball.vz = 65;
          ball.pickupCooldown = 0.22;
          ball.lastTouchTeam = winner.team;
          ball.lastTouchPlayer = winner.id;
          ball.shotByTeam = -1;
          return events;
        }
      } else if (fastShot && winner.role !== 'GK') {
        // Outfield body block deflects a hard shot rather than gluing it to their boot.
        const away = normalize(ball.x - winner.x, ball.y - winner.y);
        const nx = away.len > 0.01 ? away.x : -Math.sign(ball.vx || 1);
        const ny = away.len > 0.01 ? away.y : (random() - 0.5);
        ball.vx = nx * ballSpeed * 0.48 + (random() - 0.5) * 90;
        ball.vy = ny * ballSpeed * 0.48 + (random() - 0.5) * 90;
        ball.vz = 55;
        ball.pickupCooldown = 0.16;
        ball.lastTouchTeam = winner.team;
        ball.lastTouchPlayer = winner.id;
        ball.shotByTeam = -1;
        spawnParticles(state, ball.x, ball.y, '#e2f2ff', 5, 110, random);
        return EVENT_KICK;
      }

      ball.owner = winner.id;
      ball.lastTouchTeam = winner.team;
      ball.lastTouchPlayer = winner.id;
      ball.shotByTeam = -1;
      ball.z = 0;
      ball.vz = 0;
      winner.holdTimer = 0;
    }
  }

  if (ball.owner !== prevOwner) {
    switchControl(state);
  }
  return events;
}

function bounceOffPosts(ball) {
  const minDist = BALL_PHYSICS.radius + PITCH.postRadius;
  for (let i = 0; i < GOAL_POSTS.length; i += 1) {
    const post = GOAL_POSTS[i];
    const dx = ball.x - post.x;
    const dy = ball.y - post.y;
    const dist = hypot(dx, dy);
    if (dist > 0.001 && dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.x = post.x + nx * minDist;
      ball.y = post.y + ny * minDist;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= (1 + BALL_PHYSICS.postRestitution) * vn * nx;
        ball.vy -= (1 + BALL_PHYSICS.postRestitution) * vn * ny;
      }
      return true;
    }
  }
  return false;
}

function recordGoal(state, scoringTeam, goalSide, random) {
  if (scoringTeam === TEAM_HOME) state.score.home += 1;
  else state.score.away += 1;

  const scorerPlayer = findPlayerById(state, state.ball.lastTouchPlayer);
  let scorer = scorerPlayer && scorerPlayer.team === scoringTeam ? scorerPlayer : null;
  if (!scorer) {
    scorer = state.players.find((p) => p.team === scoringTeam && p.role === 'FW') || state.players[0];
  }

  const entry = {
    name: scorer.name,
    number: scorer.number,
    team: scoringTeam,
    clock: Math.ceil(state.clock),
    half: state.half,
  };
  state.lastScorer = entry;
  state.scorers.push(entry);

  state.phase = PHASE_GOAL;
  state.goalFlash = TIMERS.goalFlash;
  state.goalSide = goalSide;
  state.netRipple = 1;
  state.ball.owner = null;
  state.ball.shotByTeam = -1;

  spawnParticles(state, state.ball.x, state.ball.y, TEAMS[scoringTeam].shirt, 22, 240, random);
  spawnParticles(state, state.ball.x, state.ball.y, TEAMS[scoringTeam].trim, 14, 180, random);
  return EVENT_GOAL;
}

function stepBallPhysics(state, dt, random) {
  let events = 0;
  const ball = state.ball;
  if (ball.pickupCooldown > 0) ball.pickupCooldown = Math.max(0, ball.pickupCooldown - dt);

  const owner = findPlayerById(state, ball.owner);
  if (owner && state.phase === PHASE_PLAY) {
    const offset = BALL_PHYSICS.dribbleOffset;
    const targetX = owner.x + Math.cos(owner.facing) * offset;
    const targetY = owner.y + Math.sin(owner.facing) * offset;
    ball.x = clamp(targetX, PITCH.left + BALL_PHYSICS.radius + 1, PITCH.right - BALL_PHYSICS.radius - 1);
    ball.y = clamp(targetY, PITCH.top + BALL_PHYSICS.radius + 1, PITCH.bottom - BALL_PHYSICS.radius - 1);
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    ball.z = 0;
    ball.vz = 0;
    ball.spinAngle += hypot(owner.vx, owner.vy) * dt * 0.09;
    return 0;
  }

  // Free ball flight & ground rolling.
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL_PHYSICS.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 45) {
        ball.vz = -ball.vz * BALL_PHYSICS.bounceRestitution;
      } else {
        ball.vz = 0;
      }
    }
  }

  const inNet = ball.x < PITCH.left || ball.x > PITCH.right;
  const friction = inNet
    ? BALL_PHYSICS.netDrag
    : ball.z > 1
      ? BALL_PHYSICS.airFriction
      : BALL_PHYSICS.groundFriction;
  const decay = Math.exp(-friction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  ball.spin *= Math.exp(-1.8 * dt);
  ball.spinAngle += (hypot(ball.vx, ball.vy) * 0.055 + ball.spin) * dt;

  // Top & bottom side wall bounces.
  const r = BALL_PHYSICS.radius;
  if (ball.y - r < PITCH.top) {
    ball.y = PITCH.top + r;
    ball.vy = Math.abs(ball.vy) * BALL_PHYSICS.wallRestitution;
  } else if (ball.y + r > PITCH.bottom) {
    ball.y = PITCH.bottom - r;
    ball.vy = -Math.abs(ball.vy) * BALL_PHYSICS.wallRestitution;
  }

  // Goal posts bounce before checking end-wall/goal mouth.
  if (bounceOffPosts(ball)) {
    events |= EVENT_KICK;
  }

  const inGoalMouthY = ball.y > PITCH.goalTop + r * 0.25 && ball.y < PITCH.goalBottom - r * 0.25;

  if (state.phase === PHASE_PLAY) {
    // Left end wall / left goal (defended by Neon Tide, scored by Solar Kestrels).
    if (ball.x - r < PITCH.left) {
      if (inGoalMouthY) {
        if (ball.x < PITCH.left - r * 0.35) {
          events |= recordGoal(state, TEAM_AWAY, 0, random);
        }
      } else {
        ball.x = PITCH.left + r;
        ball.vx = Math.abs(ball.vx) * BALL_PHYSICS.wallRestitution;
      }
    }
    // Right end wall / right goal (defended by Solar Kestrels, scored by Neon Tide).
    if (ball.x + r > PITCH.right) {
      if (inGoalMouthY) {
        if (ball.x > PITCH.right + r * 0.35) {
          events |= recordGoal(state, TEAM_HOME, 1, random);
        }
      } else {
        ball.x = PITCH.right - r;
        ball.vx = -Math.abs(ball.vx) * BALL_PHYSICS.wallRestitution;
      }
    }
  } else if (state.phase === PHASE_GOAL) {
    // Contain the ball cleanly inside the goal net during goal celebration.
    const leftBack = PITCH.left - PITCH.goalDepth + r;
    const rightBack = PITCH.right + PITCH.goalDepth - r;
    if (ball.x < leftBack) {
      ball.x = leftBack;
      ball.vx = Math.abs(ball.vx) * 0.25;
    } else if (ball.x > rightBack) {
      ball.x = rightBack;
      ball.vx = -Math.abs(ball.vx) * 0.25;
    }
    if (ball.x < PITCH.left || ball.x > PITCH.right) {
      if (ball.y < PITCH.goalTop + r) {
        ball.y = PITCH.goalTop + r;
        ball.vy = Math.abs(ball.vy) * 0.3;
      } else if (ball.y > PITCH.goalBottom - r) {
        ball.y = PITCH.goalBottom - r;
        ball.vy = -Math.abs(ball.vy) * 0.3;
      }
    }
  }

  return events;
}

function stepParticles(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-3.5 * dt);
    p.vy *= Math.exp(-3.5 * dt);
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
}

/** Create a complete 5v5 match simulation bound to a seeded `random` generator. */
// Build a fresh match: place both teams in kickoff formation, put the
// ball on the centre spot, and reset the clock, the score and the phase.
export function createMatch(random) {
  const state = {
    players: createPlayers(),
    ball: createBall(),
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    half: 1,
    phase: PHASE_KICKOFF,
    phaseTimer: TIMERS.kickoff,
    kickoffGrace: 0,
    goalFlash: 0,
    goalSide: 1,
    netRipple: 0,
    lastScorer: null,
    scorers: [],
    controlledId: 4,
    kickoffTeam: TEAM_HOME,
    elapsed: 0,
    particles: [],
    stats: {
      shots: [0, 0],
      saves: [0, 0],
      passes: [0, 0],
    },
  };

  resetMatch(state);

  function startSecondHalf() {
    if (state.half === 1 && state.phase === PHASE_HALFTIME) {
      state.half = 2;
      state.clock = HALF_SECONDS;
      kickoff(state, TEAM_AWAY);
    }
  }

  function step(dt, input = null, demo = false) {
    let events = 0;
    state.elapsed += dt;
    stepParticles(state, dt);
    if (state.netRipple > 0) state.netRipple = Math.max(0, state.netRipple - dt * 0.65);

    if (state.phase === PHASE_FULLTIME) {
      return 0;
    }

    if (state.phase === PHASE_HALFTIME) {
      if (demo) {
        state.phaseTimer -= dt;
        if (state.phaseTimer <= 0) startSecondHalf();
      }
      return 0;
    }

    if (state.phase === PHASE_KICKOFF) {
      state.phaseTimer -= dt;
      const userMoved = !demo && input && (Math.abs(input.moveX) > 0.1 || Math.abs(input.moveY) > 0.1 || input.pass || input.shotPower > 0);
      if (state.phaseTimer <= 0 || userMoved) {
        state.phase = PHASE_PLAY;
      }
      return 0;
    }

    if (state.phase === PHASE_GOAL) {
      state.goalFlash = Math.max(0, state.goalFlash - dt);
      stepBallPhysics(state, dt, random);
      // Celebratory jog for scoring team, slow down others.
      const scoringTeam = state.lastScorer ? state.lastScorer.team : TEAM_HOME;
      for (let i = 0; i < state.players.length; i += 1) {
        const p = state.players[i];
        if (p.team === scoringTeam && p.role !== 'GK') {
          const toCenter = normalize(PITCH.centerX - p.x, PITCH.centerY - p.y);
          p.vx = toCenter.x * 75;
          p.vy = toCenter.y * 75;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.stridePhase += dt * 4.5;
        } else {
          p.vx *= Math.exp(-5 * dt);
          p.vy *= Math.exp(-5 * dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        keepPlayerInBounds(p);
      }

      if (state.goalFlash <= 0) {
        const concededTeam = scoringTeam === TEAM_HOME ? TEAM_AWAY : TEAM_HOME;
        kickoff(state, concededTeam);
      }
      return 0;
    }

    // Active play phase: advance clock & check halftime / fulltime boundaries.
    state.clock = Math.max(0, state.clock - dt);
    if (state.kickoffGrace > 0) state.kickoffGrace = Math.max(0, state.kickoffGrace - dt);
    if (state.half === 1 && state.clock <= HALF_SECONDS) {
      state.clock = HALF_SECONDS;
      state.phase = PHASE_HALFTIME;
      state.phaseTimer = TIMERS.halftimeDemo;
      state.ball.owner = null;
      return EVENT_HALFTIME;
    }
    if (state.half === 2 && state.clock <= 0) {
      state.clock = 0;
      state.phase = PHASE_FULLTIME;
      state.ball.owner = null;
      return EVENT_FULLTIME;
    }

    // Keep auto-switch responsive on loose balls.
    if (!demo && state.ball.owner === null) {
      const current = findPlayerById(state, state.controlledId);
      const currentDist = current ? hypot(current.x - state.ball.x, current.y - state.ball.y) : Infinity;
      let nearest = current;
      let nearestDist = currentDist;
      for (let i = 0; i < state.players.length; i += 1) {
        const p = state.players[i];
        if (p.team !== TEAM_HOME || p.role === 'GK') continue;
        const d = hypot(p.x - state.ball.x, p.y - state.ball.y);
        if (d + 28 < nearestDist) {
          nearestDist = d;
          nearest = p;
        }
      }
      if (nearest) state.controlledId = nearest.id;
    }

    // Update every player's decision and velocity.
    for (let i = 0; i < state.players.length; i += 1) {
      const p = state.players[i];
      updatePlayerTimers(p, dt);
      if (p.role === 'GK') {
        events |= stepGoalkeeperAI(state, p, dt, random);
      } else if (!demo && p.team === TEAM_HOME && p.id === state.controlledId) {
        events |= stepControlledPlayer(state, p, input, dt, random);
      } else {
        events |= stepOutfieldAI(state, p, dt, random);
      }
    }

    // Integrate positions & resolve player collisions.
    for (let i = 0; i < state.players.length; i += 1) {
      const p = state.players[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      keepPlayerInBounds(p);
    }
    resolvePlayerSeparations(state, dt);
    for (let i = 0; i < state.players.length; i += 1) {
      keepPlayerInBounds(state.players[i]);
    }

    // Ball possession, tackles, saves, movement, walls, and goals.
    events |= resolvePossessionAndTackles(state, random);
    events |= stepBallPhysics(state, dt, random);

    return events;
  }

  return {
    state,
    step,
    reset: () => resetMatch(state),
    kickoff: (team) => kickoff(state, team),
    startSecondHalf,
    switchControl: () => switchControl(state),
    shootBall: (player, ax, ay, charge) => shootBall(state, player, ax, ay, charge, random),
    passBall: (player, ax, ay, target) => passBall(state, player, ax, ay, target),
  };
}
