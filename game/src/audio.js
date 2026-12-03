// Word Cascade — all sound is synthesized, no audio files.
// Tiny WebAudio blips: a pluck when a tile is picked, a rising arpeggio
// when a word clears, a low thud for a rejected word, a fanfare on level up.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  /** Create the audio context on the first user gesture (browsers require it). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One short oscillator note: frequency, seconds, waveform, volume. */
  tone(freq, seconds, type = 'sine', volume = 1, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.9 * volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  /** A tile was picked: a soft pluck that rises with the selection length. */
  pick(step) {
    this.ensure();
    this.tone(420 + step * 55, 0.09, 'triangle', 0.7);
  }

  /** A tile was un-picked: a lower tick. */
  unpick() {
    this.ensure();
    this.tone(240, 0.06, 'triangle', 0.4);
  }

  /** A word cleared: a bright arpeggio, higher for longer words. */
  clear(wordLen) {
    this.ensure();
    const base = 523.25;
    const notes = [0, 4, 7, 12, 16, 19].slice(0, Math.min(wordLen, 6));
    notes.forEach((semitone, i) => {
      this.tone(base * Math.pow(2, semitone / 12), 0.16, 'sine', 0.9, i * 0.055);
    });
  }

  /** A word was rejected: a dull descending thud. */
  reject() {
    this.ensure();
    this.tone(160, 0.16, 'sawtooth', 0.5);
    this.tone(110, 0.2, 'sawtooth', 0.4, 0.07);
  }

  /** Level up: a short rising fanfare. */
  levelUp() {
    this.ensure();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.22, 'triangle', 0.8, i * 0.08);
    });
  }

  /** A new letter landed: a barely-there tick, only when the board is calm. */
  land() {
    if (!this.ctx || this.muted) return;
    this.tone(190, 0.04, 'sine', 0.25);
  }

  /** A bomb went off: a noisy burst (detuned saws, fast decay). */
  boom() {
    this.ensure();
    this.tone(90, 0.3, 'sawtooth', 0.9);
    this.tone(60, 0.35, 'square', 0.5, 0.03);
  }

  /** Game over: a slow descending line. */
  gameOver() {
    this.ensure();
    [392, 329.63, 261.63, 196].forEach((f, i) => {
      this.tone(f, 0.35, 'triangle', 0.7, i * 0.16);
    });
  }
}
