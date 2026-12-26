// sound.js: short, warm, physical sounds made with Web Audio, and the recorded voice of the referee.

let audio, out, room, noise, waiting = 0;
export const allowed = { sound: true, voice: true, vibration: true };

// Browsers let a page play sound only after the first touch.
export function unlock() {
  if (!audio && window.AudioContext) {
    if (navigator.audioSession) navigator.audioSession.type = "playback"; // an iPhone in silent mode still speaks
    audio = new AudioContext({ latencyHint: "interactive" });
    out = new GainNode(audio, { gain: 1.5 });
    out.connect(new DynamicsCompressorNode(audio, { threshold: -7, knee: 5, ratio: 14, attack: 0.002, release: 0.12 })).connect(audio.destination);
    noise = noiseOf(1, () => 1);
    room = new ConvolverNode(audio, { buffer: noiseOf(0.7, t => Math.exp(-t * 9) * (t < 0.008 ? 0.2 : 1)) });
    room.connect(new BiquadFilterNode(audio, { type: "lowpass", frequency: 2600 })).connect(new GainNode(audio, { gain: 0.3 })).connect(out);
  }
  if (!audio || audio.state === "running") return void (waiting = 0);
  waiting ||= performance.now();
  if (performance.now() - waiting > 1000) { // it doesn't want to come back
    closeSound();
    return unlock();
  }
  audio.resume().catch(() => {});
}
// A phone takes the sound away when people leave the game, and often never gives it back. The next touch makes a new one.
export function closeSound() {
  hush();
  audio?.close().catch(() => {});
  audio = lips = null;
  waiting = 0;
}
function noiseOf(seconds, volumeAt) {
  const buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
  buffer.getChannelData(0).forEach((_, i, data) => { data[i] = (Math.random() * 2 - 1) * volumeAt(i / audio.sampleRate); });
  return buffer;
}

// ---------- Three instruments: a small wooden bar, a drop of water, and a brush ----------

// Everything sounds in the same small room, so nothing feels like a machine.
function envelope(volume, attack, length, at) {
  const start = audio.currentTime + at, gain = new GainNode(audio, { gain: 0.0001 });
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(out);
  gain.connect(room);
  return { gain, start, stop: start + length + 0.02 };
}
// A round sound that slides from one pitch to another.
function drop(from, to, length, volume = 0.4, at = 0) {
  const { gain, start, stop } = envelope(volume, 0.006, length, at), wave = new OscillatorNode(audio, { frequency: from });
  wave.frequency.setValueAtTime(from, start);
  wave.frequency.exponentialRampToValueAtTime(to, start + length * 0.6);
  wave.connect(gain);
  wave.start(start);
  wave.stop(stop);
  return { wave, start };
}
// Like a marimba: a warm note, and two high ones that die at once. Note 0 is C. All the notes of the game go together.
function pluck(note, length = 0.5, volume = 0.4, at = 0) {
  const pitch = 261.6 * 2 ** (note / 12);
  for (const [times, loud, long] of [[1, 1, 1], [3.98, 0.22, 0.32], [9.2, 0.05, 0.12]]) if (pitch * times < 9000) drop(pitch * times, pitch * times, length * long, volume * loud, at);
}
function brush(frequency, end, length, volume = 0.3, q = 1, at = 0) {
  const { gain, start, stop } = envelope(volume, length / 3, length, at);
  const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true });
  const filter = new BiquadFilterNode(audio, { type: "bandpass", frequency, Q: q });
  filter.frequency.setValueAtTime(frequency, start);
  filter.frequency.exponentialRampToValueAtTime(end, start + length);
  source.connect(filter).connect(gain);
  source.start(start, Math.random() * 0.5);
  source.stop(stop);
}
const tune = (notes, every, length, volume) => notes.forEach((note, i) => pluck(note, length, volume, i * every));

const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28]; // every note of it sounds happy after the others
const SOUNDS = {
  drum: (step = 0) => { pluck([0, 4, 7][step], 0.6, 0.55); drop(180, 90, 0.18, 0.35); },
  go: () => { tune([12, 16, 19, 24], 0.035, 0.8, 0.27); drop(200, 100, 0.25, 0.4); },
  paw: (score = 0) => { const pitch = 300 * 2 ** (LADDER[Math.round(score)] / 12); drop(pitch, pitch * 1.7, 0.12, 0.9); pluck(LADDER[Math.round(score)], 0.26, 0.26); },
  caught: () => tune([16, 21, 28], 0.055, 0.5, 0.26),
  came: () => tune([28, 31], 0.07, 0.12, 0.2),
  half: () => { drop(420, 370, 0.18, 0.36); drop(310, 220, 0.38, 0.38, 0.2); }, // "uh-oh"
  scratch: () => [0, 0.09, 0.18].forEach(at => brush(3200, 1300, 0.15, 0.6, 1.1, at)),
  tail: () => { drop(170, 75, 0.3, 0.6); pluck(-5, 0.3, 0.3); },
  win: () => { [[12, 0], [16, 0.11], [19, 0.22], [24, 0.36], [19, 0.5], [24, 0.62], [28, 0.62]].forEach(([note, at]) => pluck(note, at < 0.6 ? 0.45 : 1.3, 0.27, at)); pluck(0, 0.9, 0.3, 0.62); },
  card: () => { brush(900, 2600, 0.14, 0.3, 0.7); pluck(7, 0.22, 0.26, 0.09); },
  press: () => { drop(330, 470, 0.11, 0.8); pluck(0, 0.22, 0.32); },
  note: (n = 0) => pluck([0, 4, 7, 12][n], 1.2, 0.42),
  boing: () => { // a spring: the pitch trembles, less and less
    const { wave, start } = drop(260, 175, 0.6, 0.5), swing = new GainNode(audio, { gain: 70 }), shaking = new OscillatorNode(audio, { type: "triangle", frequency: 15 });
    swing.gain.setValueAtTime(70, start);
    swing.gain.linearRampToValueAtTime(0, start + 0.55);
    shaking.connect(swing).connect(wave.frequency);
    shaking.start(start);
    shaking.stop(start + 0.62);
  },
  clockwork: () => tune([31, 28, 31, 28, 24], 0.055, 0.09, 0.2),
  life: () => { pluck(7, 0.35, 0.32); pluck(4, 0.35, 0.32, 0.13); drop(262, 196, 0.5, 0.36, 0.27); },
  rope: (step = 0) => { const pitch = 190 * 2 ** (step / 8); drop(pitch, pitch * 1.6, 0.2, 0.7); pluck(LADDER[Math.min(6, Math.round(step))], 0.25, 0.25); },
  freeze: () => tune([36, 31, 28, 24, 31], 0.05, 1, 0.19),
  turn: () => tune([7, 12], 0.1, 0.45, 0.34),
  lull: (step = 0) => pluck([0, 7, 4, 9, 7, 2, 4, 0][(step >> 1) % 8], 2.6, 0.2),
};

export function play(name, ...options) {
  if (audio && allowed.sound) SOUNDS[name](...options);
}

export const vibrate = pattern => { if (allowed.vibration) navigator.vibrate?.(pattern); };

// ---------- The voice: one pack of recordings per language ----------
// voice/en.bin holds every sentence, one after the other. voice/en.json says where each one is: [first byte, bytes, seconds].

const packs = {};
let language, pack, sentence = 0, speaking = [], lips, quietAt = 0;

export async function setLanguage(code) {
  hush();
  language = code;
  pack = null;
  packs[code] ??= Promise.all([fetch(`voice/${code}.json`).then(r => r.json()), fetch(`voice/${code}.bin`).then(r => r.arrayBuffer())]).then(([index, bytes]) => ({ index, bytes, ready: {} }));
  try {
    const loaded = await packs[code];
    if (language === code) pack = loaded;
  } catch { delete packs[code]; } // without its recordings, the game stays silent and shows large words
}
function recording(from, id) {
  const [first, length] = from.index[id];
  return from.ready[id] ?? audio.decodeAudioData(from.bytes.slice(first, first + length)).then(sound => from.ready[id] = sound);
}

// Says these sentences at once, instead of what was being said. A number between them is a pause, in seconds.
// Gives the seconds until the end of the last pause, or 0 when nobody can say it.
export function say(...steps) {
  hush();
  if (!audio || !allowed.voice || !pack) return 0;
  const { index } = pack, mine = sentence, lines = [];
  let seconds = 0;
  for (const step of steps.filter(step => typeof step === "number" || index[step])) {
    if (typeof step !== "number") lines.push({ id: step, at: seconds });
    seconds += typeof step === "number" ? step : index[step][2];
  }
  quietAt = performance.now() + seconds * 1000;
  Promise.all(lines.map(({ id }) => recording(pack, id))).then(recordings => {
    if (mine !== sentence) return;
    const start = audio.currentTime + 0.01;
    lips = new GainNode(audio);
    lips.connect(out);
    speaking = recordings.map((buffer, i) => {
      const source = new AudioBufferSourceNode(audio, { buffer });
      source.connect(lips);
      source.start(start + lines[i].at);
      return source;
    });
  }).catch(() => {}); // the sound was closed while he was opening his mouth
  return seconds;
}
// The seconds until he has finished. The clock of the page never stops, even when the phone takes the sound away.
export const stillSaying = () => Math.max(0, (quietAt - performance.now()) / 1000);
export function hush() {
  sentence += 1;
  quietAt = 0;
  lips?.gain.setTargetAtTime(0, audio.currentTime, 0.012); // he closes his mouth, without a click
  for (const node of speaking) node.stop(audio.currentTime + 0.08);
  speaking = [];
}
