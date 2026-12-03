// Word Cascade — the board model: columns of letter tiles.
// Each column is a stack; index 0 is the bottom tile, so gravity is just
// removing tiles and letting the ones above keep their order. A tile keeps
// a float `y` (its visual row) that eases toward its target row, which is
// what makes cleared tiles drop instead of teleporting.

import { COLS, ROWS, WILDCARD_CHANCE, BOMB_CHANCE, LETTER_WEIGHTS } from './config.js';
import { weightedPick, randInt } from './random.js';

let nextTileId = 1;

/** A tile: one letter on the board. `kind` is normal, wild (star) or bomb. */
export function makeTile(letter, kind = 'normal') {
  return {
    id: nextTileId++,
    letter,
    kind,
    col: 0,
    row: 0,
    y: -1,
    born: 0,
    popped: false,
    selected: false,
  };
}

export class Board {
  constructor() {
    this.columns = Array.from({ length: COLS }, () => []);
  }

  /** Number of tiles stacked in a column. */
  height(col) {
    return this.columns[col].length;
  }

  /** The tallest column on the board. */
  maxHeight() {
    let m = 0;
    for (let c = 0; c < COLS; c += 1) m = Math.max(m, this.columns[c].length);
    return m;
  }

  /** True when any column has reached the top row. */
  isFull() {
    return this.maxHeight() >= ROWS;
  }

  /** All tiles, for rendering and hit-testing. */
  allTiles() {
    const out = [];
    for (let c = 0; c < COLS; c += 1) {
      for (const tile of this.columns[c]) out.push(tile);
    }
    return out;
  }

  /** The tile at a board cell, or null. Row 0 is the top row. */
  at(col, row) {
    const stack = this.columns[col];
    if (!stack) return null;
    const index = ROWS - 1 - row;
    return stack[index] ?? null;
  }

  /** Roll one letter from the spawn weights. */
  rollLetter(rng) {
    return weightedPick(rng, LETTER_WEIGHTS);
  }

  /** Roll a tile kind: mostly normal, sometimes wild or bomb. */
  rollKind(rng) {
    const roll = rng();
    if (roll < WILDCARD_CHANCE) return 'wild';
    if (roll < WILDCARD_CHANCE + BOMB_CHANCE) return 'bomb';
    return 'normal';
  }

  /**
   * Drop one fresh tile into a random column. Returns the tile, or null
   * when every column is full (the run ends).
   */
  spawn(rng, now) {
    const open = [];
    for (let c = 0; c < COLS; c += 1) {
      if (this.columns[c].length < ROWS) open.push(c);
    }
    if (open.length === 0) return null;
    const col = open[randInt(rng, open.length)];
    const tile = makeTile(this.rollLetter(rng), this.rollKind(rng));
    tile.col = col;
    tile.row = ROWS - 1 - this.columns[col].length;
    tile.y = -1.5;
    tile.born = now;
    this.columns[col].push(tile);
    return tile;
  }

  /** Remove tiles (by id) and let everything above settle. Returns them. */
  clearTiles(tiles) {
    const ids = new Set(tiles.map((t) => t.id));
    const removed = [];
    for (let c = 0; c < COLS; c += 1) {
      const kept = [];
      for (const tile of this.columns[c]) {
        if (ids.has(tile.id)) removed.push(tile);
        else kept.push(tile);
      }
      this.columns[c] = kept;
      for (let i = 0; i < kept.length; i += 1) {
        kept[i].row = ROWS - 1 - i;
        kept[i].col = c;
      }
    }
    return removed;
  }

  /**
   * Clear every tile in one row (the bomb's payoff), except tiles the
   * player already cleared in the same word.
   */
  clearRow(row, exceptIds = new Set()) {
    const victims = [];
    for (let c = 0; c < COLS; c += 1) {
      const tile = this.at(c, row);
      if (tile && !exceptIds.has(tile.id)) victims.push(tile);
    }
    return this.clearTiles(victims);
  }

  /** Place a tile at an exact cell — used only by screenshot staging. */
  place(col, row, letter, kind = 'normal') {
    const stack = this.columns[col];
    const index = ROWS - 1 - row;
    while (stack.length <= index) {
      const filler = makeTile('·', 'normal');
      filler.col = col;
      filler.row = ROWS - 1 - stack.length;
      filler.y = filler.row;
      stack.push(filler);
    }
    const tile = makeTile(letter, kind);
    tile.col = col;
    tile.row = row;
    tile.y = row;
    stack[index] = tile;
    return tile;
  }

  /** Fill the bottom `rows` rows with seeded random letters (staging). */
  fillSeeded(rng, rows) {
    for (let c = 0; c < COLS; c += 1) {
      // Push bottom-up: the first tile pushed is the bottom tile (row ROWS-1).
      for (let r = ROWS - 1; r >= ROWS - rows; r -= 1) {
        const tile = makeTile(this.rollLetter(rng), this.rollKind(rng));
        tile.col = c;
        tile.row = r;
        tile.y = r;
        this.columns[c].push(tile);
      }
    }
  }

  /** Empty the board. */
  reset() {
    this.columns = Array.from({ length: COLS }, () => []);
  }
}
