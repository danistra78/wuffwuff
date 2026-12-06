// Lösen (Glocken + Wuff) und Knurren: einmal per Web Audio offline berechnet, als WAV über <audio> abgespielt.
// <audio> statt Live-Web-Audio, weil iOS Web Audio beim Stummschalter und ohne
// Freischaltung im selben Tipp oft stumm lässt; <audio> spielt als Medienwiedergabe.
import { encodeWav } from './wav.js';

const RATE = 44100;
const LENGTH_S = { happy: 1.4, grumble: 0.7 };
let enabled = () => true;
const clips = {}; // kind -> HTMLAudioElement
const playing = new WeakSet();
let unlocked = false;

// Kompressor + Aufholverstärkung, damit es aus kleinen Lautsprechern laut genug klingt
export function chain(c) {
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -30;
  comp.knee.value = 6;
  comp.ratio.value = 12;
  comp.attack.value = 0.001;
  comp.release.value = 0.15;
  const gain = c.createGain();
  gain.gain.value = 2.5;
  comp.connect(gain).connect(c.destination);
  return comp;
}

let noise = null;
function noiseBuffer(c) {
  if (!noise || noise.sampleRate !== c.sampleRate) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

// Ein Burst: Bandpass-Mittenfrequenz fährt von f0 nach f1, Lautstärke mit Hüllkurve
function burst(c, out, t, dur, f0, f1, q, vol) {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f0, t);
  filter.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(out);
  src.start(t, Math.random() * 0.5, dur + 0.05);
}

// Glockenton: Dreieck (hörbar auf kleinen Lautsprechern) mit leisen Sinus-Obertönen
function bell(c, out, t, f, dur, vol) {
  for (const [type, mult, v] of [['triangle', 1, 1], ['sine', 2, 0.3], ['sine', 3, 0.1]]) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f * mult;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(vol * v * 0.4, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
}

// «Wuff»: kurzer Rausch-Anlaut («W»), dann stimmhafter Kern mit fallender Tonhöhe durch zwei Formanten
function woof(c, out, t, f0, vol, dur) {
  const n = c.createBufferSource();
  n.buffer = noiseBuffer(c);
  const nf = c.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = 1200;
  nf.Q.value = 1;
  const ng = c.createGain();
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.01);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  n.connect(nf).connect(ng).connect(out);
  n.start(t, 0.1, 0.1);

  const o = c.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0 * 0.9, t);
  o.frequency.exponentialRampToValueAtTime(f0 * 1.3, t + 0.05);
  o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
  g.gain.setValueAtTime(vol, t + 0.09);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  for (const [ff, q, v] of [[700, 3, 1], [1400, 4, 0.6]]) {
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = q;
    bp.frequency.setValueAtTime(ff * 1.2, t);
    bp.frequency.exponentialRampToValueAtTime(ff * 0.7, t + dur);
    const fv = c.createGain();
    fv.gain.value = v;
    o.connect(bp).connect(fv).connect(g);
  }
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// Klang auf out ab Zeit t planen
export function schedule(c, out, kind, t) {
  if (kind === 'happy') {
    // Gelöst: drei Glockentöne (E-G-C), dann «Wuff wuff»
    [659.25, 783.99, 1046.5].forEach((f, i) => bell(c, out, t + i * 0.18, f, i === 2 ? 0.5 : 0.35, 0.25));
    woof(c, out, t + 0.71, 420, 0.9, 0.22);
    woof(c, out, t + 0.99, 460, 0.9, 0.24);
  } else {
    // Knurren: tief klingen, aber im Bereich, den kleine Lautsprecher wiedergeben
    burst(c, out, t, 0.5, 420, 260, 2.5, 1);
    burst(c, out, t + 0.1, 0.4, 320, 220, 2, 0.7);
  }
}

// Offline rendern (braucht keinen Tipp); ältere Safari-Versionen melden über oncomplete
async function render(kind) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const c = new OAC(1, Math.round(RATE * LENGTH_S[kind]), RATE);
  schedule(c, chain(c), kind, 0.01);
  const done = new Promise((resolve) => { c.oncomplete = (e) => resolve(e.renderedBuffer); });
  const p = c.startRendering();
  const buf = (p && typeof p.then === 'function') ? await p : await done;
  const url = URL.createObjectURL(new Blob([encodeWav(buf.getChannelData(0), RATE)], { type: 'audio/wav' }));
  const a = new Audio(url);
  a.preload = 'auto';
  a.addEventListener('ended', () => playing.delete(a));
  return a;
}

// iOS gibt ein <audio> erst frei, wenn es einmal in einem Tipp gestartet wurde: stumm starten und anhalten
function unlock() {
  if (unlocked || !clips.happy) return;
  unlocked = true;
  for (const a of Object.values(clips)) {
    if (playing.has(a)) continue;
    a.muted = true;
    Promise.resolve(a.play()).then(() => {
      if (!playing.has(a)) { a.pause(); a.currentTime = 0; }
      a.muted = false;
    }).catch(() => { a.muted = false; unlocked = false; });
  }
}

export function initSound(isEnabled) {
  enabled = isEnabled;
  Promise.all(['happy', 'grumble'].map(async (k) => { clips[k] = await render(k); }))
    .catch((e) => console.warn('Ton:', e));
  for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, unlock, { passive: true, capture: true });
}

function play(kind) {
  const a = clips[kind];
  if (!a) return;
  playing.add(a);
  a.muted = false;
  try { a.currentTime = 0; } catch {}
  Promise.resolve(a.play()).catch((e) => { playing.delete(a); console.warn('Ton:', e); });
}

export function bark(kind) {
  if (enabled()) play(kind);
}

// Elternmenü: spielt immer, auch wenn «Ton» aus ist
export function testSound() {
  unlock();
  play('happy');
}
