// Word Cascade — entrypoint: wire the game, the renderer and the input,
// then run the loop. URL knobs: ?seed=<n> deals a fixed board,
// ?shot=cover|howto|play|end stages one screenshot scene from that seed
// and freezes the clock once it is drawn (window.__shotReady signals it).

import { VIEW_W, VIEW_H } from './config.js';
import { makeRng } from './random.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '20261203', 10) || 20261203;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const game = new Game(makeRng(seed));
const renderer = new Renderer(canvas);
attachInput(canvas, game, () => {});

// The title screen already shows a raining board, never an empty menu.
game.board.fillSeeded(makeRng(seed + 7), 4);

let shotReady = false;
let last = performance.now();
// In shot mode the clock is frozen at staging time: popups and particles
// hold still for the screenshot instead of ageing out before it is taken.
let frozenNow = 0;

if (shot) {
  frozenNow = performance.now();
  stageShot(shot, game, frozenNow);
  renderer.draw(game, frozenNow);
  shotReady = true;
  window.__shotReady = true;
}

function frame(now) {
  requestAnimationFrame(frame);
  if (shot) {
    // Frozen frame: the staged scene holds still for the screenshot.
    renderer.draw(game, frozenNow);
    return;
  }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(now, dt);
  renderer.draw(game, now);
  if (!shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
}

requestAnimationFrame(frame);
