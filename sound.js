// sound.js: short, warm, physical sounds made with Web Audio, and the recorded voice of the referee.

let audio, out, room, noise, purring;
export const allowed = { sound: true, voice: true, character: "purring", vibration: true };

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
  if (audio?.state !== "running") audio?.resume();
}
function noiseOf(seconds, volumeAt) {
  const buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
  buffer.getChannelData(0).forEach((_, i, data) => { data[i] = (Math.random() * 2 - 1) * volumeAt(i / audio.sampleRate); });
  return buffer;
}

// ---------- Three instruments: something you strike, a skin, and a brush ----------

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
function skin(from, to, length, volume = 0.5, type = "sine", at = 0) {
  const { gain, start, stop } = envelope(volume, 0.003, length, at);
  const wave = new OscillatorNode(audio, { type, frequency: from });
  wave.frequency.setValueAtTime(from, start);
  wave.frequency.exponentialRampToValueAtTime(to, start + length * 0.5);
  wave.connect(gain);
  wave.start(start);
  wave.stop(stop);
}
function brush(frequency, end, length, volume = 0.3, q = 1, at = 0) {
  const { gain, start, stop } = envelope(volume, Math.min(0.006, length / 4), length, at);
  const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true });
  const filter = new BiquadFilterNode(audio, { type: "bandpass", frequency, Q: q });
  filter.frequency.setValueAtTime(frequency, start);
  filter.frequency.exponentialRampToValueAtTime(end, start + length);
  source.connect(filter).connect(gain);
  source.start(start, Math.random() * 0.5);
  source.stop(stop);
}
// A real object rings with several notes at once, and the high ones die first. No two strikes are the same.
const MATTER = { wood: [1, 2.57, 4.95, 7.6], bar: [1, 3.93, 9.2], metal: [1, 1.48, 2.09, 2.56, 3.93, 5.2] };
function strike(matter, frequency, length, volume = 0.4, at = 0) {
  const tune = frequency * (1 + (Math.random() - 0.5) * 0.012);
  MATTER[matter].forEach((ratio, i) => skin(tune * ratio, tune * ratio, length / (1 + i * (matter === "metal" ? 0.35 : 1.4)), volume / (1 + i * 1.7), "sine", at));
  brush(Math.min(9000, frequency * 9), frequency * 4, 0.018, volume * 0.5, 0.8, at);
}
const each = (times, sound) => times.forEach(at => sound(at + Math.random() * 0.008));

// A phone has a small speaker and can't play the deepest notes, so each low sound has some wood on top.
const SOUNDS = {
  drum: () => { skin(175, 74, 0.42, 0.75); skin(330, 170, 0.16, 0.35); strike("wood", 460, 0.14, 0.6); },
  go: () => { skin(150, 46, 0.8, 0.95); skin(300, 110, 0.4, 0.45); strike("wood", 370, 0.24, 0.5); brush(1600, 300, 0.16, 0.3, 0.7); },
  paw: (step = 0) => { const up = 2 ** (step / 12); skin(230 * up, 100 * up, 0.15, 0.6); strike("wood", 390 * up, 0.1, 0.55); brush(900, 320, 0.06, 0.5, 0.7); },
  caught: () => { skin(210, 92, 0.16, 0.55); strike("bar", 988, 0.22, 0.2); strike("bar", 1319, 0.3, 0.2, 0.055); },
  came: () => each([0, 0.045, 0.085], at => brush(3400, 4300, 0.02, 0.4, 4, at)),
  half: () => { strike("wood", 196, 0.14, 0.45); strike("wood", 147, 0.2, 0.45, 0.1); },
  scratch: () => each([0, 0.08, 0.16], at => { brush(4600, 1500, 0.13, 0.75, 1.2, at); brush(1500, 520, 0.12, 0.6, 2.4, at); }),
  tail: () => { skin(104, 38, 0.6, 0.95); brush(520, 150, 0.16, 0.9, 0.7); strike("wood", 390, 0.22, 0.85); },
  tap: () => strike("wood", 430, 0.08, 0.24),
  win: () => { [0, 4, 7, 12].forEach((step, i) => strike("bar", 220 * 2 ** (step / 12), 1.3, 0.24, i * 0.1)); skin(110, 55, 0.9, 0.5); },
  card: () => { brush(1100, 3200, 0.1, 0.35, 0.6); brush(600, 260, 0.05, 0.7, 0.7, 0.09); strike("wood", 280, 0.1, 0.36, 0.09); },
  press: () => { strike("wood", 350, 0.09, 0.4); skin(150, 90, 0.09, 0.3); },
  note: (n = 0) => strike("bar", [262, 330, 392, 523][n], 1, 0.5),
  growl: () => each([0, 0.045, 0.09, 0.135, 0.18, 0.225, 0.27, 0.315], at => { skin(110, 70, 0.06, 0.5, "sawtooth", at); brush(520, 300, 0.05, 0.8, 1.6, at); }),
  clockwork: () => each([0, 0.05, 0.1, 0.15, 0.2, 0.25], at => strike("metal", 1900, 0.05, 0.13, at)),
  life: () => { strike("wood", 262, 0.2, 0.45); strike("wood", 175, 0.34, 0.5, 0.11); skin(120, 50, 0.4, 0.5, "sine", 0.11); },
  rope: (step = 0) => { const up = 2 ** (step / 6); each([0, 0.03, 0.055, 0.075, 0.09], at => brush(480 * up, 620 * up, 0.035, 1.3, 6, at)); skin(130 * up, 90 * up, 0.16, 0.4); strike("wood", 420 * up, 0.12, 0.35); },
  freeze: () => { strike("metal", 740, 1.1, 0.34); skin(150, 60, 0.4, 0.6); },
  turn: () => { strike("bar", 392, 0.4, 0.2); strike("bar", 587, 0.5, 0.2, 0.09); },
};

export function play(name, ...options) {
  if (audio && allowed.sound) SOUNDS[name](...options);
}

// A cat purrs about 25 times per second, and a little lower when he breathes in.
function throat() {
  const beat = new OscillatorNode(audio, { type: "sawtooth", frequency: 25 }), breath = new OscillatorNode(audio, { frequency: 0.36 });
  breath.connect(new GainNode(audio, { gain: 3 })).connect(beat.frequency);
  const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true }), chopped = new GainNode(audio, { gain: 0.5 }), gain = new GainNode(audio, { gain: 0.0001 });
  beat.connect(new GainNode(audio, { gain: 0.5 })).connect(chopped.gain);
  source.connect(new BiquadFilterNode(audio, { type: "lowpass", frequency: 420, Q: 2 })).connect(chopped).connect(gain).connect(out);
  const nodes = [source, beat, breath];
  for (const node of nodes) node.start();
  return { beat, breath, gain, nodes };
}
export function purr(on) {
  if (purring) {
    purring.gain.gain.setTargetAtTime(0.0001, audio.currentTime, 0.3);
    for (const node of purring.nodes) node.stop(audio.currentTime + 1.5);
    purring = null;
  }
  if (!on || !audio || !allowed.sound) return;
  purring = throat();
  purring.gain.gain.setTargetAtTime(0.9, audio.currentTime, 0.8);
}

export const vibrate = pattern => { if (allowed.vibration) navigator.vibrate?.(pattern); };

// ---------- The voice: one pack of recordings per language ----------
// voice/en.bin holds every sentence, one after the other. voice/en.json says where each one is: [first byte, bytes, seconds].

const PAUSE = 0.12;
// The same recordings, three moods. A slower voice is also deeper. `purr` is how much he purrs while he speaks.
const CHARACTERS = {
  calm: { speed: 1, warmth: 0, purr: 0, rage: 0 },
  purring: { speed: 0.95, warmth: 1.5, purr: 0.4, rage: 0 },
  beast: { speed: 0.86, warmth: 2, purr: 0.25, rage: 3 },
};
const packs = {};
let language, pack, sentence = 0, speaking = [], lips;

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
  return from.ready[id] ??= audio.decodeAudioData(from.bytes.slice(first, first + length));
}

// The way from a recording to the speaker. Gives where to connect it.
function mouth({ warmth, purr: amount, rage }, seconds) {
  const voice = new BiquadFilterNode(audio, { type: "lowshelf", frequency: 200, gain: warmth });
  const end = rage ? new WaveShaperNode(audio, { curve: Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * rage) * 0.45), oversample: "2x" }) : new GainNode(audio);
  lips = new GainNode(audio);
  voice.connect(end).connect(lips).connect(out);
  if (amount) { // the low half of the voice trembles, and he purrs softly under it
    const { beat, gain, nodes } = throat(), tremble = new GainNode(audio, { gain: -amount / 2 }), now = audio.currentTime;
    beat.connect(new GainNode(audio, { gain: amount / 2 })).connect(tremble.gain);
    voice.connect(new BiquadFilterNode(audio, { type: "lowpass", frequency: 900 })).connect(tremble).connect(end);
    gain.gain.setTargetAtTime(amount * 0.35, now, 0.08);
    gain.gain.setTargetAtTime(0.0001, now + seconds, 0.12);
    for (const node of nodes) node.stop(now + seconds + 0.6);
    speaking.push(...nodes);
  }
  return voice;
}

// Says these sentences at once, instead of what was being said. Gives the seconds it takes, or 0 when nobody can say it.
export function say(...ids) {
  hush();
  if (!audio || !allowed.voice || !pack) return 0;
  const { index } = pack, known = ids.filter(id => index[id]), mine = sentence, character = CHARACTERS[allowed.character];
  const lasts = id => index[id][2] / character.speed + PAUSE, seconds = known.reduce((sum, id) => sum + lasts(id), 0);
  Promise.all(known.map(id => recording(pack, id))).then(recordings => {
    if (mine !== sentence) return;
    const voice = mouth(character, seconds);
    let start = audio.currentTime + 0.01;
    recordings.forEach((buffer, i) => {
      const source = new AudioBufferSourceNode(audio, { buffer, playbackRate: character.speed });
      source.connect(voice);
      source.start(start);
      start += lasts(known[i]);
      speaking.push(source);
    });
  });
  return seconds;
}
export function hush() {
  sentence += 1;
  lips?.gain.setTargetAtTime(0, audio.currentTime, 0.012); // he closes his mouth, without a click
  for (const node of speaking) node.stop(audio.currentTime + 0.08);
  speaking = [];
}
