// Word Cascade — mouse and keyboard input.
// Clicks land on board tiles or on buttons; keys spell words directly:
// type letters to pick tiles, Enter to submit, Backspace to un-pick, Esc
// to clear, R to restart after game over, M to mute, H for how-to-play.

import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, Game } from './game.js';
import { buttonAt } from './buttons.js';

export function attachInput(canvas, game, onAction) {
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const pressButton = (id, now) => {
    if (id === 'start' || id === 'again') {
      game.start(now);
      onAction('start');
    } else if (id === 'submit') {
      game.submitWord(now);
      onAction('submit');
    } else if (id === 'clear') {
      game.clearSelection();
    } else if (id === 'howto') {
      game.showHowTo = !game.showHowTo;
    } else if (id === 'mute') {
      game.sounds.toggleMute();
    }
  };

  canvas.addEventListener('pointerdown', (event) => {
    const now = performance.now();
    const p = toCanvas(event);
    const button = buttonAt(game, p.x, p.y);
    if (button) {
      if (button.enabled) pressButton(button.id, now);
      return;
    }
    if (game.screen !== SCREEN_PLAY || game.showHowTo) return;
    const cell = Game.cellAt(p.x, p.y);
    if (!cell) return;
    const tile = game.board.at(cell.col, cell.row);
    if (tile) game.toggleTile(tile);
  });

  window.addEventListener('keydown', (event) => {
    const now = performance.now();
    const key = event.key;
    if (game.screen === SCREEN_TITLE) {
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        game.start(now);
        onAction('start');
      } else if (key === 'h' || key === 'H') {
        game.showHowTo = !game.showHowTo;
      }
      return;
    }
    if (game.screen === SCREEN_OVER) {
      if (key === 'r' || key === 'R' || key === 'Enter') {
        game.start(now);
        onAction('start');
      } else if (key === 'h' || key === 'H') {
        game.showHowTo = !game.showHowTo;
      }
      return;
    }
    if (game.showHowTo) {
      if (key === 'Escape' || key === 'h' || key === 'H') game.showHowTo = false;
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      game.typeLetter(key);
    } else if (key === 'Enter') {
      event.preventDefault();
      game.submitWord(now);
      onAction('submit');
    } else if (key === 'Backspace') {
      event.preventDefault();
      game.unpickLast();
    } else if (key === 'Escape') {
      game.clearSelection();
    } else if (key === 'm' || key === 'M') {
      game.sounds.toggleMute();
    } else if (key === 'h' || key === 'H') {
      game.showHowTo = true;
    }
  });
}
