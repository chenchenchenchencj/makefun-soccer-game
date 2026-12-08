// Dusk Derby setup: pitch size, team line-ups, timings, physics numbers
// and the colour palette. The game draws on a fixed 1280 by 720 stage and
// the renderer scales that stage to whatever window it is given.

export const FIELD = {
  width: 1280,
  height: 720,
};

/** Playable pitch rectangle inside the 1280x720 stadium view, leaving room for stands, scoreboard, and goals. */
export const PITCH = {
  left: 96,
  right: 1184,
  top: 88,
  bottom: 656,
  width: 1088,
  height: 568,
  centerX: 640,
  centerY: 372,
  goalMouth: 180,
  goalDepth: 42,
  goalTop: 282,
  goalBottom: 462,
  postRadius: 6,
  penaltyWidth: 168,
  penaltyHeight: 320,
  goalAreaWidth: 64,
  goalAreaHeight: 204,
  centerCircleRadius: 78,
};

/** Fixed simulation step (60 Hz) independent of monitor refresh rate. */
export const STEP = 1 / 60;

/** Total match duration in seconds: two 90-second halves. */
export const MATCH_SECONDS = 180;
export const HALF_SECONDS = 90;

export const TIMERS = {
  kickoff: 0.9,
  goalFlash: 2.4,
  halftimeDemo: 1.6,
};

export const TEAM_HOME = 0;
export const TEAM_AWAY = 1;

export const TEAMS = [
  {
    id: TEAM_HOME,
    name: 'TIDE',
    shortName: 'TIDE',
    shirt: '#2f2a72',
    trim: '#1d194d',
    gkShirt: '#211c59',
    gkTrim: '#f6f2e8',
    textOnShirt: '#ffffff',
    attackDir: 1,
    roster: [
      { role: 'GK', number: 1, name: 'M. SATO', homeX: 140, homeY: 372 },
      { role: 'DF', number: 4, name: 'R. OKAFOR', homeX: 310, homeY: 372 },
      { role: 'MF', number: 7, name: 'L. MERCER', homeX: 468, homeY: 224 },
      { role: 'MF', number: 10, name: 'T. REYES', homeX: 468, homeY: 520 },
      { role: 'FW', number: 9, name: 'K. VANCE', homeX: 598, homeY: 372 },
    ],
  },
  {
    id: TEAM_AWAY,
    name: 'SUN',
    shortName: 'SUN',
    shirt: '#e8533f',
    trim: '#a82c1d',
    gkShirt: '#c43a27',
    gkTrim: '#f6f2e8',
    textOnShirt: '#ffffff',
    attackDir: -1,
    roster: [
      { role: 'GK', number: 1, name: 'D. NOVAK', homeX: 1140, homeY: 372 },
      { role: 'DF', number: 5, name: 'A. COSTA', homeX: 970, homeY: 372 },
      { role: 'MF', number: 6, name: 'S. HADDAD', homeX: 812, homeY: 224 },
      { role: 'MF', number: 8, name: 'E. LIND', homeX: 812, homeY: 520 },
      { role: 'FW', number: 11, name: 'J. SOLARIS', homeX: 682, homeY: 372 },
    ],
  },
];

export const PLAYER_PHYSICS = {
  radius: 18,
  baseSpeed: 245,
  gkSpeed: 248,
  sprintMultiplier: 1.32,
  dribbleSpeedScale: 0.88,
  accel: 12.5,
  staminaDrainSprint: 0.34,
  staminaDrainTackle: 0.24,
  staminaRegenMove: 0.14,
  staminaRegenIdle: 0.28,
  tackleSpeed: 350,
  tackleDuration: 0.22,
  tackleCooldown: 0.68,
  tackleReach: 44,
  stunDuration: 0.48,
  gkDiveSpeed: 540,
  gkDiveDuration: 0.28,
  gkDiveCooldown: 0.72,
  gkDiveRangeX: 300,
  gkDiveMinBallSpeed: 210,
  separationStrength: 180,
};

export const BALL_PHYSICS = {
  radius: 9,
  groundFriction: 1.45,
  airFriction: 0.32,
  gravity: 720,
  bounceRestitution: 0.56,
  wallRestitution: 0.76,
  postRestitution: 0.86,
  netDrag: 5.8,
  dribbleOffset: 24,
  controlRadius: 27,
  pickupCooldown: 0.2,
  passSpeedMin: 430,
  passSpeedMax: 600,
  shotSpeedMin: 440,
  shotSpeedMax: 780,
  shotLoftBase: 36,
  shotLoftMax: 92,
  chargeRate: 1.35,
};

export const PALETTE = {
  stadiumBg: '#090d17',
  standsDark: '#101727',
  standsMid: '#182238',
  standsLine: '#23304d',
  adBoardBg: '#121b2e',
  pitchDark: '#19783e',
  pitchLight: '#218b49',
  pitchEdge: '#146233',
  lineWhite: 'rgba(244, 250, 255, 0.9)',
  netStroke: 'rgba(230, 244, 255, 0.55)',
  postWhite: '#f6fbff',
  shadow: 'rgba(5, 11, 20, 0.42)',
  panelBg: 'rgba(11, 17, 30, 0.88)',
  panelBorder: 'rgba(25, 211, 255, 0.45)',
  panelGold: 'rgba(255, 194, 51, 0.55)',
  textPrimary: '#f2f7ff',
  textMuted: '#99abc7',
  cyan: '#19d3ff',
  magenta: '#ff2ea6',
  gold: '#ffc233',
  navy: '#122042',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const BEST_KEY = 'neon-tide-soccer.best';
export const THEME_KEY = 'dusk-derby.theme';
export const DEFAULT_THEME_ID = 'dusk';

// The three keys above are the only strings the game stores in the
// browser: the best-result record, the remembered theme, and the theme
// used on a first visit before anything has been stored.
