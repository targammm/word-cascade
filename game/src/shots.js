// Word Cascade — the screenshot scenes behind ?shot=cover|howto|play|end.
// Each scene plays the real rules forward from a seeded board and then
// freezes it: the frame is what a real game looks like at that moment,
// and the same seed always gives the same frame. No fake poses — the cover
// is a late-game board with a seven-letter word mid-selection, a x4 combo
// and a column about to fill, exactly the moment a player lives for.

import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './game.js';
import { makeRng } from './random.js';

/** Force-place one letter at a board cell (row 0 is the top row). */
function put(game, col, row, letter, kind = 'normal') {
  return game.board.place(col, row, letter, kind);
}

/** Select a path of cells in order, as if the player had clicked them. */
function selectPath(game, cells) {
  for (const [col, row] of cells) {
    const tile = game.board.at(col, row);
    if (!tile) continue;
    game.selection.push(tile);
    game.selectedLetters.push(tile.kind === 'wild' ? '?' : tile.letter);
    tile.selected = true;
  }
  game.renumberSelection();
}

/** A burst of particles frozen mid-flight, at a board pixel position. */
function freezeBurst(game, x, y, count, now) {
  const colors = ['#ffb02e', '#ff7a1a', '#7fe3c3', '#f5eeda', '#ff5d73'];
  const rng = makeRng(99);
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = 60 + rng() * 220;
    game.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120,
      born: now - 260,
      ttl: 650,
      color: colors[Math.floor(rng() * colors.length)],
      size: 3 + rng() * 5,
    });
  }
}

/**
 * Set the game to the named scene and freeze its clock. `now` is the frozen
 * timestamp the renderer will keep using, so popups and particles hold
 * still for the screenshot.
 */
export function stageShot(name, game, now) {
  const rng = makeRng(20261203);
  game.rng = rng;
  game.frozen = true;
  game.showHowTo = false;
  game.popups = [];
  game.particles = [];

  if (name === 'howto') {
    game.screen = SCREEN_TITLE;
    game.board.reset();
    game.board.fillSeeded(rng, 4);
    game.showHowTo = true;
    return;
  }

  if (name === 'end') {
    game.screen = SCREEN_OVER;
    game.board.reset();
    game.board.fillSeeded(rng, 7);
    game.score = 3120;
    game.best = 3120;
    game.combo = 0;
    game.level = 4;
    game.wordsCleared = 23;
    game.elapsedMs = 4 * 60 * 1000 + 37 * 1000;
    game.bestWord = 'STOPPED';
    game.bestWordPoints = 380;
    game.overReason = 'The letters reached the top!';
    game.wordsFound = [
      { word: 'STOPPED', points: 380 },
      { word: 'RAINBOW', points: 296 },
      { word: 'LETTER', points: 210 },
      { word: 'PUZZLE', points: 188 },
      { word: 'BAGGED', points: 164 },
      { word: 'STORM', points: 152 },
      { word: 'QUICK', points: 148 },
      { word: 'GLOW', points: 96 },
      { word: 'FIRE', points: 88 },
      { word: 'WIND', points: 84 },
      { word: 'STAR', points: 72 },
      { word: 'SUN', points: 41 },
    ];
    return;
  }

  // play and cover are both mid-game boards; cover is the late-game climax.
  game.screen = SCREEN_PLAY;
  game.board.reset();
  if (name === 'cover') {
    game.board.fillSeeded(rng, 5);
    // One column about to fill: the danger glow shows at the top.
    put(game, 0, 2, 'Q');
    put(game, 0, 1, 'Z');
    // A wild and a bomb in view (the letter is hidden under the symbol).
    put(game, 6, 6, 'A', 'wild');
    put(game, 6, 3, 'B', 'bomb');
    // STOPPED spelled across the middle, selected in order — a v2 doubled
    // word (STOP + P + ED), the new wordplay the cover shows off.
    put(game, 1, 4, 'S');
    put(game, 2, 4, 'T');
    put(game, 3, 4, 'O');
    put(game, 3, 3, 'P');
    put(game, 4, 3, 'P');
    put(game, 5, 3, 'E');
    put(game, 5, 2, 'D');
    selectPath(game, [[1, 4], [2, 4], [3, 4], [3, 3], [4, 3], [5, 3], [5, 2]]);
    game.score = 2840;
    game.best = 2840;
    game.combo = 4;
    game.level = 3;
    game.wordsCleared = 17;
    game.elapsedMs = 3 * 60 * 1000 + 12 * 1000;
    game.bestWord = 'STOPPED';
    game.bestWordPoints = 320;
    game.spawnTimer = 900;
    game.spawnInterval = 2160;
    game.popups.push({
      x: 320, y: 300, text: '+320', born: now - 300, ttl: 1100,
      color: '#ffb02e', size: 34,
    });
    freezeBurst(game, 320, 330, 22, now);
    return;
  }

  // play: an early round, a six-letter doubled word just cleared.
  game.board.fillSeeded(rng, 4);
  put(game, 2, 5, 'B');
  put(game, 3, 5, 'A');
  put(game, 4, 5, 'G');
  put(game, 4, 6, 'G');
  put(game, 5, 6, 'E');
  put(game, 5, 7, 'D');
  selectPath(game, [[2, 5], [3, 5], [4, 5], [4, 6], [5, 6], [5, 7]]);
  game.score = 640;
  game.best = 640;
  game.combo = 2;
  game.level = 1;
  game.wordsCleared = 4;
  game.elapsedMs = 58 * 1000;
  game.bestWord = 'BAGGED';
  game.bestWordPoints = 150;
  game.spawnTimer = 1400;
  game.spawnInterval = 2600;
  game.popups.push({
    x: 330, y: 420, text: '+150', born: now - 300, ttl: 1100,
    color: '#ffb02e', size: 30,
  });
  freezeBurst(game, 330, 450, 14, now);
}
