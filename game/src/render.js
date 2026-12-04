// Word Cascade — everything the player sees, drawn on one canvas.
// Layout (1280x720): the board on the left, the score panel on the right.
// The cover rule from the recipe: every screen shows the action — the title
// screen already shows a raining board, never an empty menu.

import {
  COLS, ROWS, TILE, GAP, BOARD_X, BOARD_Y, BOARD_W, BOARD_H,
  VIEW_W, VIEW_H, PALETTE, LETTER_VALUES, DANGER_HEIGHT,
  MIN_WORD,
} from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, Game } from './game.js';
import { layoutButtons, PANEL_X, PANEL_W } from './buttons.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(game, now) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    this.drawBackground(ctx, now);
    if (game.screen === SCREEN_TITLE) {
      this.drawTitleBoard(ctx, game, now);
      this.drawTitle(ctx, game, now);
    } else {
      this.drawBoard(ctx, game, now);
      this.drawPanel(ctx, game, now);
      if (game.screen === SCREEN_OVER) this.drawGameOver(ctx, game, now);
    }
    if (game.showHowTo) this.drawHowTo(ctx, game, now);
    this.drawParticles(ctx, game, now);
    this.drawPopups(ctx, game, now);
  }

  drawBackground(ctx, now) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, PALETTE.bgGlow);
    g.addColorStop(1, PALETTE.bg);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Faint drifting dots, like distant letters in the rain.
    ctx.fillStyle = 'rgba(245,238,218,0.05)';
    for (let i = 0; i < 26; i += 1) {
      const x = ((i * 173 + 40) % VIEW_W);
      const y = ((i * 97 + now * 0.008 * (1 + (i % 3))) % VIEW_H);
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** The board with its tiles, danger glow and falling animation. */
  drawBoard(ctx, game, now) {
    const shaking = now < game.shakeUntil;
    const shakeX = shaking ? Math.sin(now * 0.09) * 6 : 0;
    const shakeY = shaking ? Math.cos(now * 0.11) * 4 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Board slab.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    roundRect(ctx, BOARD_X - 14, BOARD_Y - 14, BOARD_W + 28, BOARD_H + 28, 18);
    ctx.fill();

    // Column danger: a tall column glows red at the top.
    for (let c = 0; c < COLS; c += 1) {
      const h = game.board.height(c);
      if (h >= DANGER_HEIGHT) {
        const pulse = 0.25 + 0.2 * Math.sin(now * 0.012);
        ctx.fillStyle = `rgba(255,77,94,${pulse})`;
        const x = BOARD_X + c * (TILE + GAP);
        roundRect(ctx, x - 3, BOARD_Y - 8, TILE + 6, BOARD_H + 16, 10);
        ctx.fill();
      }
    }

    for (const tile of game.board.allTiles()) {
      if (tile.letter === '·') continue;
      const { x, y } = Game.cellXY(tile.col, tile.y);
      this.drawTile(ctx, tile, x, y, now);
    }

    // Spawn countdown: a thin bar draining above the board.
    const frac = 1 - game.spawnTimer / game.spawnInterval;
    ctx.fillStyle = 'rgba(245,238,218,0.18)';
    roundRect(ctx, BOARD_X, BOARD_Y - 26, BOARD_W, 6, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    roundRect(ctx, BOARD_X, BOARD_Y - 26, Math.max(0, BOARD_W * frac), 6, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('NEXT LETTER', BOARD_X, BOARD_Y - 40);

    ctx.restore();
  }

  /** One tile: warm paper, a big letter, its point value, special marks. */
  drawTile(ctx, tile, x, y, now) {
    const selected = tile.selected;
    const lift = selected ? -6 : 0;
    const w = TILE;
    const h = TILE;
    ctx.save();
    if (tile.kind === 'wild') {
      ctx.fillStyle = PALETTE.tileWildcard;
    } else if (tile.kind === 'bomb') {
      ctx.fillStyle = PALETTE.tileBomb;
    } else if (selected) {
      ctx.fillStyle = PALETTE.tileSelected;
    } else {
      ctx.fillStyle = PALETTE.tile;
    }
    ctx.strokeStyle = selected ? PALETTE.tileSelectedEdge : PALETTE.tileEdge;
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, x, y + lift, w, h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (tile.kind === 'bomb') {
      // A bomb drawn, not an emoji: a dark round bomb with a lit fuse.
      ctx.fillStyle = '#241f2e';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 + 6 + lift, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#241f2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + 10, y + h / 2 - 8 + lift);
      ctx.quadraticCurveTo(x + w / 2 + 22, y + h / 2 - 22 + lift, x + w / 2 + 14, y + h / 2 - 26 + lift);
      ctx.stroke();
      const spark = 2 + Math.sin(now * 0.02) * 1.5;
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.arc(x + w / 2 + 14, y + h / 2 - 27 + lift, Math.max(1.5, spark), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5eeda';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText('BOMB', x + w / 2, y + h - 12 + lift);
    } else if (tile.kind === 'wild') {
      ctx.fillStyle = '#14523f';
      ctx.font = '700 34px system-ui, sans-serif';
      ctx.fillText('★', x + w / 2, y + h / 2 - 4 + lift);
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.fillText('ANY LETTER', x + w / 2, y + h - 12 + lift);
    } else {
      ctx.fillStyle = PALETTE.tileText;
      ctx.font = '800 38px system-ui, sans-serif';
      ctx.fillText(tile.letter, x + w / 2, y + h / 2 - 2 + lift);
      const value = LETTER_VALUES[tile.letter] ?? 0;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(value), x + w - 9, y + h - 12 + lift);
    }

    // Selection order number, so a long word stays readable.
    if (selected) {
      const order = tile.order ?? 0;
      ctx.fillStyle = '#241f2e';
      ctx.beginPath();
      ctx.arc(x + 14, y + 14 + lift, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb02e';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(order), x + 14, y + 14.5 + lift);
    }
    ctx.restore();
  }

  /** The right-hand panel: score, level, combo, word box, buttons. */
  drawPanel(ctx, game, now) {
    const x = PANEL_X;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('WORD CASCADE', x, 52);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('Letters rain. Words save you.', x, 76);

    // Score.
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('SCORE', x, 122);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '800 58px system-ui, sans-serif';
    ctx.fillText(String(game.score), x, 176);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`BEST  ${Math.max(game.best, game.score)}`, x + 250, 128);
    ctx.fillText(`TIME  ${fmtTime(game.elapsedMs)}`, x + 250, 152);

    // Level / combo / words row.
    const rowY = 216;
    this.statBox(ctx, x, rowY, 180, 64, 'LEVEL', String(game.level));
    this.statBox(ctx, x + 200, rowY, 180, 64, 'COMBO', game.combo > 1 ? `×${(1 + 0.25 * (game.combo - 1)).toFixed(2).replace(/\.?0+$/, '')}` : '—');
    this.statBox(ctx, x + 400, rowY, 200, 64, 'WORDS', String(game.wordsCleared));

    // Current word box.
    const word = game.currentWord().replace(/\?/g, '★');
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, 300, PANEL_W, 108, 14);
    ctx.fill();
    ctx.strokeStyle = game.selection.length >= MIN_WORD ? PALETTE.accent : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('YOUR WORD  —  CLICK TILES OR TYPE LETTERS', x + 18, 326);
    ctx.fillStyle = word ? PALETTE.ink : PALETTE.faint;
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText(word || '…', x + 18, 372);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 13px system-ui, sans-serif';
    const hint = game.selection.length >= MIN_WORD ? 'ENTER or SUBMIT to clear it' : `${MIN_WORD - game.selection.length} more letter${MIN_WORD - game.selection.length === 1 ? '' : 's'} to submit`;
    ctx.fillText(hint, x + 18, 396);

    // Best word so far.
    if (game.bestWord) {
      ctx.fillStyle = PALETTE.dim;
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillText(`BEST WORD  ${game.bestWord}  (+${game.bestWordPoints})`, x, 560);
    }

    // Buttons.
    for (const b of layoutButtons(game)) this.drawButton(ctx, b);

    // Footnote: the twist, in one line.
    ctx.fillStyle = PALETTE.faint;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('★ wild = any letter   •   bomb in a word clears its whole row   •   H how-to   •   M mute', x, 590);
    void now;
  }

  statBox(ctx, x, y, w, h, label, value) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 12, y + 20);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText(value, x + 12, y + 50);
  }

  drawButton(ctx, b) {
    ctx.save();
    ctx.globalAlpha = b.enabled ? 1 : 0.45;
    const primary = b.id === 'submit' || b.id === 'start' || b.id === 'again';
    ctx.fillStyle = primary ? PALETTE.accent : PALETTE.panel;
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = primary ? PALETTE.accentHot : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = primary ? '#241f2e' : PALETTE.ink;
    ctx.font = `800 ${b.h >= 56 ? 20 : 16}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    ctx.restore();
  }

  /** Title screen: logo, tagline, a live board behind, how-to summary. */
  drawTitleBoard(ctx, game, now) {
    // A gentle demo board so the title never looks empty: only the bottom
    // rows, dimmed hard, so the logo and buttons stay readable over it.
    const tiles = game.board.allTiles();
    for (const tile of tiles) {
      if (tile.letter === '·' || tile.row < 5) continue;
      const { x, y } = Game.cellXY(tile.col, tile.y);
      ctx.save();
      ctx.globalAlpha = 0.55;
      this.drawTile(ctx, tile, x, y, now);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(20,18,31,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  drawTitle(ctx, game, now) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 84px system-ui, sans-serif';
    ctx.fillText('WORD CASCADE', VIEW_W / 2, 170);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText('Letters rain from the sky. Words save you.', VIEW_W / 2, 214);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('Click tiles or type letters to spell a word — 3+ letters clears it. Don’t let a column fill up.', VIEW_W / 2, 248);

    // The twist, as three chips.
    const chips = ['★  WILD = ANY LETTER', 'BOMB CLEARS ITS ROW', '×COMBO  CHAINS PAY MORE'];
    let cx = VIEW_W / 2 - 330;
    for (const chip of chips) {
      ctx.font = '800 15px system-ui, sans-serif';
      const w = ctx.measureText(chip).width + 28;
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, cx, 278, w, 38, 19);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(chip, cx + w / 2, 303);
      cx += w + 14;
    }

    // A solid backing panel behind the buttons, so no board tile shows
    // through them or the footer line.
    ctx.fillStyle = 'rgba(20,18,31,0.94)';
    roundRect(ctx, 430, 492, 420, 198, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();

    for (const b of layoutButtons(game)) this.drawButton(ctx, b);
    ctx.fillStyle = PALETTE.faint;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('ENTER to start  •  H how to play  •  doubled words score: BAGGED, RUNNING, STOPPED', VIEW_W / 2, 668);
    void now;
  }

  /** Game over: final score, stats, the words found. */
  drawGameOver(ctx, game, now) {
    ctx.fillStyle = 'rgba(20,18,31,0.88)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const cx = VIEW_W / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText('GAME OVER', cx, 140);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(game.overReason, cx, 176);

    ctx.fillStyle = PALETTE.dim;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', cx, 232);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 80px system-ui, sans-serif';
    ctx.fillText(String(game.score), cx, 310);

    const stats = [
      ['WORDS', String(game.wordsCleared)],
      ['BEST WORD', game.bestWord ? `${game.bestWord} +${game.bestWordPoints}` : '—'],
      ['LEVEL', String(game.level)],
      ['TIME', fmtTime(game.elapsedMs)],
    ];
    let sx = cx - 340;
    for (const [label, value] of stats) {
      ctx.fillStyle = PALETTE.dim;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText(label, sx, 372);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '800 24px system-ui, sans-serif';
      ctx.fillText(value, sx, 402);
      sx += 170;
    }

    // Words found: six at most, two columns of three, clear of the buttons.
    const found = game.wordsFound.slice(-6);
    if (found.length > 0) {
      ctx.fillStyle = PALETTE.dim;
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText('WORDS YOU FOUND', cx, 446);
      ctx.font = '600 16px system-ui, sans-serif';
      const half = Math.ceil(found.length / 2);
      for (let i = 0; i < found.length; i += 1) {
        const col = i < half ? -1 : 1;
        const row = i % half;
        ctx.fillStyle = PALETTE.ink;
        ctx.textAlign = col < 0 ? 'right' : 'left';
        ctx.fillText(`${found[i].word}  +${found[i].points}`, cx + col * 20, 474 + row * 26);
      }
      ctx.textAlign = 'center';
    }

    for (const b of layoutButtons(game)) this.drawButton(ctx, b);
    void now;
  }

  /** How-to-play overlay: the rules, the controls, the twist. */
  drawHowTo(ctx, game, now) {
    ctx.fillStyle = 'rgba(10,8,18,0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const x = 290;
    const y = 96;
    const w = 700;
    const h = 528;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('HOW TO PLAY', x + 32, y + 52);

    const lines = [
      ['THE RAIN', 'Letters fall into 7 columns. A column that fills to the top ends your run.'],
      ['SPELL WORDS', 'Click tiles — or just type letters — to spell a word of 3 or more letters.'],
      ['SUBMIT', 'Press ENTER or SUBMIT. A real word pops its tiles, the letters above drop down.'],
      ['SCORE', 'Letter values × word length × your combo. Long words and chains pay the most.'],
      ['★ WILD', 'A star tile stands for ANY letter — the game finds the word that fits.'],
      ['BOMB', 'Spell a word that includes a bomb and its whole row explodes for bonus points.'],
      ['LEVELS', 'Every 6 words the rain falls faster. How long can you keep the board clear?'],
      ['DOUBLED', 'Doubled letters count: BAGGED, RUNNING, STOPPED all score.'],
    ];
    let ly = y + 104;
    for (const [head, body] of lines) {
      ctx.fillStyle = PALETTE.accent;
      ctx.font = '800 16px system-ui, sans-serif';
      ctx.fillText(head, x + 32, ly);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillText(body, x + 170, ly);
      ly += 44;
    }
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('KEYS — type letters to pick · ENTER submit · BACKSPACE un-pick · ESC clear · M mute', x + 32, y + h - 28);
    ctx.fillStyle = PALETTE.faint;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('Click anywhere or press H / ESC to close', x + 32, y + h - 52);
    void now;
  }

  drawParticles(ctx, game, now) {
    for (const p of game.particles) {
      const age = (now - p.born) / p.ttl;
      ctx.globalAlpha = Math.max(0, 1 - age);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - age * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, game, now) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of game.popups) {
      const age = (now - p.born) / p.ttl;
      const rise = age * 46;
      ctx.globalAlpha = age < 0.7 ? 1 : 1 - (age - 0.7) / 0.3;
      ctx.font = `800 ${p.size}px system-ui, sans-serif`;
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y - rise);
    }
    ctx.globalAlpha = 1;
  }
}
