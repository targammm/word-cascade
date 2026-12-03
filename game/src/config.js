// Word Cascade — every tuning number and colour in one place.
// The board is 7 columns by 8 rows; letters rain from the top and stack.
// Spell a word of 3+ letters to clear its tiles before a column fills up.

export const COLS = 7;
export const ROWS = 8;
export const MIN_WORD = 3;

// Canvas logical size (screenshots are 1280x720).
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Board geometry: tiles sit left, the side panel with score lives right.
export const TILE = 72;
export const GAP = 8;
export const BOARD_X = 48;
export const BOARD_Y = 72;
export const BOARD_W = COLS * (TILE + GAP) - GAP;
export const BOARD_H = ROWS * (TILE + GAP) - GAP;

// Spawning: a new letter drops into a random column every SPAWN_MS.
// Each level shortens the interval; WORDS_PER_LEVEL clears raise the level.
export const SPAWN_START_MS = 2600;
export const SPAWN_MIN_MS = 850;
export const SPAWN_STEP_MS = 220;
export const WORDS_PER_LEVEL = 6;

// A column at DANGER_HEIGHT tiles flashes red; a full column ends the run.
export const DANGER_HEIGHT = 6;

// Falling animation: a fresh tile slides in from above the board this fast.
export const FALL_MS_PER_ROW = 55;
// How long a score popup and a clear burst stay visible.
export const POPUP_MS = 1100;
export const BURST_MS = 650;
// Shake length for a rejected word.
export const SHAKE_MS = 320;

// Special tiles: a wildcard shows about this often, a bomb about this often.
export const WILDCARD_CHANCE = 0.045;
export const BOMB_CHANCE = 0.035;

// Scoring: letter values (Scrabble-like), a length bonus and a combo bonus.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8,
  K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1,
  U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};
export const LENGTH_BONUS = { 3: 1, 4: 1.5, 5: 2, 6: 2.5, 7: 3, 8: 3.5 };
export const COMBO_STEP = 0.25;
export const COMBO_MAX = 3;
export const BOMB_ROW_BONUS = 15;
export const LEVEL_BONUS = 100;

// Palette: deep ink background, warm paper tiles, hot accent for the action.
export const PALETTE = {
  bg: '#14121f',
  bgGlow: '#241d3d',
  panel: '#1e1a30',
  panelEdge: '#3a3160',
  tile: '#f5eeda',
  tileEdge: '#d8c9a3',
  tileText: '#241f2e',
  tileSelected: '#ffb02e',
  tileSelectedEdge: '#ff7a1a',
  tileWildcard: '#7fe3c3',
  tileBomb: '#ff5d73',
  danger: '#ff4d5e',
  ok: '#7fe3c3',
  accent: '#ffb02e',
  accentHot: '#ff7a1a',
  ink: '#f5eeda',
  dim: '#9d94bd',
  faint: '#6b6488',
};

// Letter spawn weights, roughly English frequency, so real words stay findable.
export const LETTER_WEIGHTS = {
  A: 82, B: 15, C: 28, D: 43, E: 127, F: 22, G: 20, H: 61, I: 70,
  J: 2, K: 8, L: 40, M: 24, N: 67, O: 75, P: 19, Q: 1, R: 60,
  S: 63, T: 91, U: 28, V: 10, W: 24, X: 2, Y: 20, Z: 1,
};
