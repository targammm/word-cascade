// Word Cascade — the game itself: state, scoring, word submission.
// Screens: title (with how-to), play, over. The board rains letters on a
// timer; the player spells words from the tiles on it. A cleared word pops
// its tiles, the letters above drop, the combo climbs, and the rain falls
// faster every level. A column that reaches the top ends the run.

import {
  COLS, ROWS, MIN_WORD, SPAWN_START_MS, SPAWN_MIN_MS, SPAWN_STEP_MS,
  WORDS_PER_LEVEL, LETTER_VALUES, LENGTH_BONUS, COMBO_STEP, COMBO_MAX,
  BOMB_ROW_BONUS, LEVEL_BONUS, POPUP_MS, BURST_MS, SHAKE_MS,
  TILE, GAP, BOARD_X, BOARD_Y,
} from './config.js';
import { Board } from './board.js';
import { isWord } from './words.js';
import { SoundBank } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export class Game {
  constructor(rng) {
    this.rng = rng;
    this.board = new Board();
    this.sounds = new SoundBank();
    this.screen = SCREEN_TITLE;
    this.score = 0;
    this.best = 0;
    this.combo = 0;
    this.level = 1;
    this.wordsCleared = 0;
    this.wordsFound = [];
    this.bestWord = '';
    this.bestWordPoints = 0;
    this.selection = [];
    this.selectedLetters = [];
    this.spawnTimer = 0;
    this.spawnInterval = SPAWN_START_MS;
    this.popups = [];
    this.particles = [];
    this.shakeUntil = 0;
    this.showHowTo = false;
    this.overReason = '';
    this.startedAt = 0;
    this.elapsedMs = 0;
    this.frozen = false;
  }

  /** Start a fresh run: a half-full board so the first word is seconds away. */
  start(now) {
    this.board.reset();
    this.board.fillSeeded(this.rng, 3);
    this.screen = SCREEN_PLAY;
    this.score = 0;
    this.combo = 0;
    this.level = 1;
    this.wordsCleared = 0;
    this.wordsFound = [];
    this.bestWord = '';
    this.bestWordPoints = 0;
    this.selection = [];
    this.selectedLetters = [];
    this.spawnTimer = 0;
    this.spawnInterval = SPAWN_START_MS;
    this.popups = [];
    this.particles = [];
    this.shakeUntil = 0;
    this.showHowTo = false;
    this.overReason = '';
    this.startedAt = now;
    this.elapsedMs = 0;
  }

  /** The word the player has spelled so far, as one string. */
  currentWord() {
    return this.selectedLetters.join('');
  }

  /** Advance timers, falling tiles, popups and particles. */
  update(now, dt) {
    // Tiles ease toward their target row; fresh ones slide in from above.
    for (const tile of this.board.allTiles()) {
      const diff = tile.row - tile.y;
      if (Math.abs(diff) < 0.02) tile.y = tile.row;
      else tile.y += diff * Math.min(1, dt * 14);
    }
    this.popups = this.popups.filter((p) => now - p.born < p.ttl);
    this.particles = this.particles.filter((p) => now - p.born < p.ttl);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
    }
    if (this.screen !== SCREEN_PLAY || this.frozen) return;
    this.elapsedMs = now - this.startedAt;
    this.spawnTimer += dt * 1000;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      const tile = this.board.spawn(this.rng, now);
      if (tile === null) {
        this.gameOver('The letters reached the top!');
        return;
      }
      this.sounds.land();
    }
    if (this.board.isFull()) this.gameOver('The letters reached the top!');
  }

  /** Number the picked tiles 1..n in pick order, for the tile badges. */
  renumberSelection() {
    this.selection.forEach((tile, i) => {
      tile.order = i + 1;
    });
  }

  /** Click a tile: select it, or un-select it if it is already picked. */
  toggleTile(tile) {
    if (this.screen !== SCREEN_PLAY) return;
    this.sounds.ensure();
    const at = this.selection.indexOf(tile);
    if (at >= 0) {
      this.selection.splice(at, 1);
      this.selectedLetters.splice(at, 1);
      tile.selected = false;
      this.renumberSelection();
      this.sounds.unpick();
      return;
    }
    this.selection.push(tile);
    this.selectedLetters.push(tile.kind === 'wild' ? '?' : tile.letter);
    tile.selected = true;
    this.renumberSelection();
    this.sounds.pick(this.selection.length);
  }

  /** Type a letter: pick the lowest matching free tile, or a wild tile. */
  typeLetter(ch) {
    if (this.screen !== SCREEN_PLAY) return;
    const letter = ch.toUpperCase();
    let best = null;
    for (const tile of this.board.allTiles()) {
      if (tile.selected || tile.letter !== letter) continue;
      if (best === null || tile.row > best.row) best = tile;
    }
    if (best) {
      this.selection.push(best);
      this.selectedLetters.push(letter);
      best.selected = true;
      this.renumberSelection();
      this.sounds.ensure();
      this.sounds.pick(this.selection.length);
      return;
    }
    for (const tile of this.board.allTiles()) {
      if (tile.selected || tile.kind !== 'wild') continue;
      this.selection.push(tile);
      this.selectedLetters.push(letter);
      tile.selected = true;
      this.renumberSelection();
      this.sounds.ensure();
      this.sounds.pick(this.selection.length);
      return;
    }
  }

  /** Drop the last picked tile (Backspace). */
  unpickLast() {
    const tile = this.selection.pop();
    if (!tile) return;
    this.selectedLetters.pop();
    tile.selected = false;
    this.renumberSelection();
    this.sounds.unpick();
  }

  /** Clear the whole current selection (Esc). */
  clearSelection() {
    for (const tile of this.selection) tile.selected = false;
    this.selection = [];
    this.selectedLetters = [];
    this.renumberSelection();
  }

  /** Score a word: letter values x length bonus x combo multiplier. */
  scoreWord(word) {
    let base = 0;
    // A wildcard tile ('?') stands for a letter but scores nothing itself.
    for (const ch of word) base += ch === '?' ? 0 : (LETTER_VALUES[ch] ?? 0);
    const lengthMult = LENGTH_BONUS[Math.min(word.length, 8)] ?? 3.5;
    const comboMult = Math.min(1 + COMBO_STEP * this.combo, COMBO_MAX);
    return {
      points: Math.max(3, Math.round(base * lengthMult * comboMult)),
      base,
      lengthMult,
      comboMult,
    };
  }

  /**
   * A wildcard tile stands for any letter: try every fill until one makes
   * a real word (at most two wilds in a word, so the search is tiny).
   * Returns the completed word, or null when no letter fits.
   */
  resolveWildcards(word) {
    const spots = [];
    for (let i = 0; i < word.length; i += 1) {
      if (word[i] === '?') spots.push(i);
    }
    if (spots.length === 0) return isWord(word) ? word : null;
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const chars = word.split('');
    const fill = (at) => {
      if (at === spots.length) {
        const made = chars.join('');
        return isWord(made) ? made : null;
      }
      for (const ch of letters) {
        chars[spots[at]] = ch;
        const found = fill(at + 1);
        if (found) return found;
      }
      return null;
    };
    return fill(0);
  }

  /** Submit the spelled word (Enter or the SUBMIT button). */
  submitWord(now) {
    if (this.screen !== SCREEN_PLAY) return;
    const raw = this.currentWord();
    if (raw.length < MIN_WORD) {
      this.reject(now, 'TOO SHORT — 3+ LETTERS');
      return;
    }
    const word = raw.includes('?') ? this.resolveWildcards(raw) : raw;
    if (!word) {
      this.reject(now, 'NO WORD FITS ★ THERE');
      return;
    }
    if (!isWord(word)) {
      this.reject(now, `"${word}" IS NOT A WORD`);
      return;
    }
    const scored = this.scoreWord(raw);
    const picked = [...this.selection];
    const hasBomb = picked.some((t) => t.kind === 'bomb');
    // A bomb clears its row as the board stands when the word is submitted:
    // collect the row's other tiles BEFORE removing the word, or the tiles
    // above would already have dropped into the row and be swept with it.
    let rowVictims = [];
    if (hasBomb) {
      const pickedIds = new Set(picked.map((t) => t.id));
      const rows = new Set(picked.filter((t) => t.kind === 'bomb').map((t) => t.row));
      for (const row of rows) {
        for (let c = 0; c < COLS; c += 1) {
          const tile = this.board.at(c, row);
          if (tile && !pickedIds.has(tile.id)) rowVictims.push(tile);
        }
      }
    }
    const cleared = this.board.clearTiles([...picked, ...rowVictims]);
    let bonus = 0;
    if (hasBomb) {
      bonus = rowVictims.length * BOMB_ROW_BONUS;
      if (rowVictims.length > 0) this.sounds.boom();
    }
    const points = scored.points + bonus;
    this.score += points;
    this.combo += 1;
    this.wordsCleared += 1;
    this.wordsFound.push({ word, points });
    if (points > this.bestWordPoints) {
      this.bestWord = word;
      this.bestWordPoints = points;
    }
    const cx = BOARD_X + (this.centreOf(picked).x ?? 0);
    const cy = BOARD_Y + (this.centreOf(picked).y ?? 0);
    this.burst(cx, cy, cleared.length);
    this.popups.push({
      x: cx, y: cy - 30, text: `+${points}`, born: now, ttl: POPUP_MS,
      color: '#ffb02e', size: 34,
    });
    if (hasBomb) {
      this.popups.push({
        x: cx, y: cy + 8, text: 'BOMB ROW!', born: now, ttl: POPUP_MS,
        color: '#ff5d73', size: 22,
      });
    }
    this.sounds.clear(word.length);
    this.clearSelection();
    if (this.wordsCleared % WORDS_PER_LEVEL === 0) this.levelUp(now);
  }

  /** A rejected word: shake the board, reset the combo, say why. */
  reject(now, why) {
    this.shakeUntil = now + SHAKE_MS;
    this.combo = 0;
    this.sounds.reject();
    this.popups.push({
      x: BOARD_X + (COLS * (TILE + GAP)) / 2, y: BOARD_Y - 46,
      text: why, born: now, ttl: POPUP_MS, color: '#ff5d73', size: 22,
    });
    this.clearSelection();
  }

  /** Level up: faster rain, a bonus, a fanfare. */
  levelUp(now) {
    this.level += 1;
    this.spawnInterval = Math.max(
      SPAWN_MIN_MS,
      SPAWN_START_MS - (this.level - 1) * SPAWN_STEP_MS,
    );
    this.score += LEVEL_BONUS;
    this.popups.push({
      x: BOARD_X + (COLS * (TILE + GAP)) / 2, y: BOARD_Y + 200,
      text: `LEVEL ${this.level} — RAIN GETS FASTER! +${LEVEL_BONUS}`,
      born: now, ttl: POPUP_MS + 400, color: '#7fe3c3', size: 24,
    });
    this.sounds.levelUp();
  }

  /** End the run. */
  gameOver(reason) {
    if (this.screen === SCREEN_OVER) return;
    this.screen = SCREEN_OVER;
    this.overReason = reason;
    this.clearSelection();
    this.best = Math.max(this.best, this.score);
    this.sounds.gameOver();
  }

  /** Centre of a set of tiles, in board pixels. */
  centreOf(tiles) {
    if (tiles.length === 0) return { x: 0, y: 0 };
    let sx = 0;
    let sy = 0;
    for (const t of tiles) {
      sx += t.col * (TILE + GAP) + TILE / 2;
      sy += t.row * (TILE + GAP) + TILE / 2;
    }
    return { x: sx / tiles.length, y: sy / tiles.length };
  }

  /** A burst of particles at a board position. */
  burst(x, y, count) {
    const colors = ['#ffb02e', '#ff7a1a', '#7fe3c3', '#f5eeda', '#ff5d73'];
    for (let i = 0; i < Math.min(6 + count * 2, 26); i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 60 + this.rng() * 220;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        born: performance.now(),
        ttl: BURST_MS,
        color: colors[Math.floor(this.rng() * colors.length)],
        size: 3 + this.rng() * 5,
      });
    }
  }

  /** Pixel position of a board cell (row is a float while falling). */
  static cellXY(col, rowFloat) {
    return {
      x: BOARD_X + col * (TILE + GAP),
      y: BOARD_Y + rowFloat * (TILE + GAP),
    };
  }

  /** Which board cell is under a canvas point, or null. */
  static cellAt(px, py) {
    const col = Math.floor((px - BOARD_X) / (TILE + GAP));
    const row = Math.floor((py - BOARD_Y) / (TILE + GAP));
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
    const withinX = px - BOARD_X - col * (TILE + GAP) < TILE;
    const withinY = py - BOARD_Y - row * (TILE + GAP) < TILE;
    return withinX && withinY ? { col, row } : null;
  }
}
