// Prozedurale Soundeffekte und Musik (WebAudio, keine Dateien nötig)
let ctx, sfxGain, musicGain, noise, vol = { sfx: 0.7, music: 0.4 };
export function initAudio() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  sfxGain = ctx.createGain(); musicGain = ctx.createGain();
  sfxGain.connect(ctx.destination); musicGain.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  setVolume(vol.sfx, vol.music);
  let next = ctx.currentTime, beat = 0;
  const scale = [220, 262, 294, 330, 392, 440, 523], bass = [110, 87, 131, 98];
  setInterval(() => {
    while (next < ctx.currentTime + 0.4) {
      if (beat % 8 === 0) tone(bass[(beat / 8) % 4], 1.6, 'triangle', 0.25, musicGain, next);
      if (beat % 2 === 0 || Math.random() < 0.25) tone(scale[(beat * 3 + (beat >> 3)) % 7] * 2, 0.22, 'sine', 0.1, musicGain, next);
      if (beat % 4 === 2) slap(0.15, 1.8, musicGain, next);
      next += 0.24; beat++;
    }
  }, 100);
}
export function setVolume(sfx, music) { vol = { sfx, music }; if (ctx) { sfxGain.gain.value = sfx; musicGain.gain.value = music; } }
function tone(f, dur, type, gain, out = sfxGain, at = ctx.currentTime, to = f) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(g).connect(out); o.start(at); o.stop(at + dur);
}
function slap(gain, rate = 1, out = sfxGain, at = ctx.currentTime) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  s.buffer = noise; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = 900 * rate; g.gain.value = gain;
  s.connect(f).connect(g).connect(out); s.start(at);
}
export function sound(kind, gain = 1) {
  if (!ctx || gain <= 0.01) return;
  const t = ctx.currentTime;
  if (kind === 'slap') slap(Math.min(1, gain), 0.8 + Math.random() * 0.4);
  if (kind === 'tag') tone(600, 0.45, 'sawtooth', 0.3 * gain, sfxGain, t, 90);
  if (kind === 'start') [330, 440, 660].forEach((f, i) => tone(f, 0.25, 'square', 0.15, sfxGain, t + i * 0.18));
  if (kind === 'end') [660, 520, 440, 660].forEach((f, i) => tone(f, 0.3, 'triangle', 0.3, sfxGain, t + i * 0.2));
  if (kind === 'bounce') tone(160, 0.35, 'sine', 0.5, sfxGain, t, 700);
  if (kind === 'coin') [880, 1320].forEach((f, i) => tone(f, 0.2, 'sine', 0.3, sfxGain, t + i * 0.09));
}
