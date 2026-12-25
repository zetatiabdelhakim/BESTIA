// sound.js: short, warm, physical sounds made with Web Audio, and the voice of the referee.

let audio, out, noise, purring;
export const allowed = { sound: true, voice: true, vibration: true };
let language = "en";

// Browsers let a page speak and play only after the first touch.
export function unlock() {
  if (!audio && window.AudioContext) {
    audio = new AudioContext({ latencyHint: "interactive" });
    out = new DynamicsCompressorNode(audio, { threshold: -14, ratio: 5 });
    out.connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    noise.getChannelData(0).forEach((_, i, data) => { data[i] = Math.random() * 2 - 1; });
    if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(" "));
  }
  if (audio?.state !== "running") audio?.resume();
}

// ---------- Two instruments: a skin and a brush ----------

function envelope(volume, attack, length, at = 0) {
  const start = audio.currentTime + at, gain = new GainNode(audio, { gain: 0.0001 });
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(out);
  return { gain, start, stop: start + length + 0.02 };
}
function skin(from, to, length, volume = 0.5, type = "sine", at = 0) {
  const { gain, start, stop } = envelope(volume, 0.004, length, at);
  const wave = new OscillatorNode(audio, { type, frequency: from });
  wave.frequency.setValueAtTime(from, start);
  wave.frequency.exponentialRampToValueAtTime(to, start + length * 0.7);
  wave.connect(gain);
  wave.start(start);
  wave.stop(stop);
}
function brush(frequency, end, length, volume = 0.3, q = 1, at = 0) {
  const { gain, start, stop } = envelope(volume, 0.006, length, at);
  const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true });
  const filter = new BiquadFilterNode(audio, { type: "bandpass", frequency, Q: q });
  filter.frequency.setValueAtTime(frequency, start);
  filter.frequency.exponentialRampToValueAtTime(end, start + length);
  source.connect(filter).connect(gain);
  source.start(start, Math.random() * 0.5);
  source.stop(stop);
}

const SOUNDS = {
  drum: () => { skin(190, 82, 0.28, 0.7); brush(1900, 700, 0.05, 0.35, 2); },
  go: () => { skin(150, 48, 0.6, 0.95); skin(300, 98, 0.35, 0.4, "triangle"); brush(1500, 400, 0.09, 0.4, 1); },
  paw: (step = 0) => { const up = 2 ** (step / 12); skin(210 * up, 105 * up, 0.13, 0.55); brush(700, 300, 0.05, 0.2); },
  caught: () => { skin(980, 1480, 0.07, 0.16, "triangle"); skin(240, 120, 0.12, 0.5); },
  came: () => brush(3200, 4200, 0.03, 0.05, 6),
  half: () => { skin(120, 92, 0.16, 0.4, "triangle"); skin(80, 60, 0.2, 0.3, "triangle", 0.09); },
  scratch: () => [0, 0.09, 0.18].forEach(at => brush(5200, 1400, 0.12, 0.3, 1.6, at)),
  tail: () => { skin(110, 42, 0.5, 0.95); brush(420, 140, 0.12, 0.5); },
  tap: () => { skin(170, 110, 0.07, 0.16); },
  win: () => [0, 4, 7, 12].forEach((step, i) => skin(196 * 2 ** (step / 12), 194 * 2 ** (step / 12), 0.9 - i * 0.1, 0.2, "triangle", i * 0.11)),
  card: () => { brush(900, 2600, 0.09, 0.16, 0.8); skin(140, 70, 0.1, 0.25, "sine", 0.07); },
  press: () => skin(160, 90, 0.08, 0.3),
  note: (n = 0) => { const f = [262, 330, 392, 523][n]; skin(f, f * 0.995, 0.5, 0.4, "triangle"); skin(f / 2, f / 2.02, 0.3, 0.25); },
  growl: () => [0, 0.07, 0.14, 0.21].forEach(at => skin(74, 58, 0.1, 0.35, "sawtooth", at)),
  clockwork: () => [0, 0.05, 0.1, 0.15, 0.2].forEach(at => brush(3600, 2900, 0.03, 0.28, 5, at)),
  life: () => { skin(260, 70, 0.4, 0.6, "triangle"); brush(900, 200, 0.12, 0.25); },
  rope: (step = 0) => { const up = 2 ** (step / 6); skin(150 * up, 110 * up, 0.16, 0.5, "triangle"); brush(500 * up, 900 * up, 0.12, 0.2, 2); },
  freeze: () => { brush(6500, 5200, 0.35, 0.4, 3); skin(420, 400, 0.4, 0.35, "square"); },
  turn: () => { skin(196, 196, 0.12, 0.2, "triangle"); skin(294, 294, 0.16, 0.2, "triangle", 0.1); },
};

export function play(name, ...options) {
  if (audio && allowed.sound) SOUNDS[name](...options);
}

export function purr(on) {
  if (purring) {
    purring.gain.gain.setTargetAtTime(0.0001, audio.currentTime, 0.3);
    purring.source.stop(audio.currentTime + 1.5);
    purring.beat.stop(audio.currentTime + 1.5);
    purring = null;
  }
  if (!on || !audio || !allowed.sound) return;
  const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true });
  const filter = new BiquadFilterNode(audio, { type: "lowpass", frequency: 170 });
  const beat = new OscillatorNode(audio, { type: "sawtooth", frequency: 23 });
  const depth = new GainNode(audio, { gain: 0.5 }), chopped = new GainNode(audio, { gain: 0.5 });
  const gain = new GainNode(audio, { gain: 0.0001 });
  beat.connect(depth).connect(chopped.gain);
  source.connect(filter).connect(chopped).connect(gain).connect(out);
  gain.gain.setTargetAtTime(0.35, audio.currentTime, 0.8);
  source.start();
  beat.start();
  purring = { source, beat, gain };
}

export const vibrate = pattern => { if (allowed.vibration) navigator.vibrate?.(pattern); };

// ---------- The voice ----------

export function setLanguage(code) { language = code; }

function findVoice() {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  const mine = voices.filter(v => v.lang.toLowerCase().startsWith(language));
  return mine.find(v => v.localService) ?? mine[0];
}
export const hasVoice = () => Boolean(findVoice());

// Says a text at once, instead of what was being said. Returns false when nobody can say it.
export function say(text) {
  const voice = allowed.voice && findVoice();
  if (!voice) return false;
  const line = new SpeechSynthesisUtterance(text);
  Object.assign(line, { voice, lang: voice.lang, rate: 1.05, pitch: 0.8 });
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  speechSynthesis.speak(line);
  return true;
}
export function hush() { window.speechSynthesis?.cancel(); }
