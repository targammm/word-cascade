// Word Cascade — where the clickable buttons live, in one place.
// Both the renderer (to draw them) and the input handler (to hit-test them)
// read this layout, so a button can never be drawn somewhere it cannot be
// clicked. All coordinates are in the 1280x720 logical canvas space.

import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './game.js';

export const PANEL_X = 640;
export const PANEL_W = 600;

/**
 * Buttons for the current screen. Each entry: id, label, rect, and whether
 * it is usable right now (a disabled SUBMIT still draws, greyed out).
 */
export function layoutButtons(game) {
  if (game.screen === SCREEN_TITLE) {
    return [
      { id: 'start', label: '▶  START PLAYING', x: 490, y: 508, w: 300, h: 64, enabled: true },
      { id: 'howto', label: 'HOW TO PLAY', x: 490, y: 588, w: 300, h: 48, enabled: true },
    ];
  }
  if (game.screen === SCREEN_OVER) {
    return [
      { id: 'again', label: '↻  PLAY AGAIN  (R)', x: 490, y: 528, w: 300, h: 64, enabled: true },
      { id: 'howto', label: 'HOW TO PLAY', x: 490, y: 608, w: 300, h: 48, enabled: true },
    ];
  }
  // Playing: submit + clear under the word box, how-to + sound below them.
  const canSubmit = game.selection.length >= 3;
  return [
    { id: 'submit', label: '✓  SUBMIT WORD', x: PANEL_X, y: 428, w: 290, h: 56, enabled: canSubmit },
    { id: 'clear', label: '✕  CLEAR', x: PANEL_X + 310, y: 428, w: 290, h: 56, enabled: game.selection.length > 0 },
    { id: 'howto', label: '?  HOW TO PLAY  (H)', x: PANEL_X, y: 500, w: 290, h: 44, enabled: true },
    { id: 'mute', label: game.sounds.muted ? 'SOUND OFF  (M)' : 'SOUND ON  (M)', x: PANEL_X + 310, y: 500, w: 290, h: 44, enabled: true },
  ];
}

/** The button under a canvas point, or null. */
export function buttonAt(game, px, py) {
  for (const b of layoutButtons(game)) {
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b;
  }
  return null;
}
