// duels.js: the games. No page code: a duel only knows seconds, sides, fingers and points on the floor.
// Side 0 is at the bottom of the screen, side 1 at the top. Each side sees its own floor the right way up:
// x goes to its right, y = 0 is the middle line and y grows toward the player.
//
// Every game has the same shape:
//   seconds                    when time is up, or nothing if the game ends by itself
//   start(duel)                prepares the two sides
//   tick(duel, seconds)        called before each frame
//   touch(duel, side, point)   one new touch
//   progress(duel)             from 0 to 1, to know when it is half time (time games don't need it)
//   clear(duel), back(duel)    before and after a break, if something must leave or start again
//   punish(duel, side)         how one point is taken away, if it isn't only a number
//   swap(duel)                 what else changes sides with the players
//
// The duel tells the page what happens with `duel.emit(name, side, data)`.

export const LONGEST = 60;                      // a duel never lasts more than this
export const SHORTEST_MOVE = { frog: 0.9, seal: 1.1, flamingo: 1.3, turtle: 2.5, cheetah: 4 };
const RACE_LENGTH = { frog: 16, seal: 10, flamingo: 12, turtle: 8, cheetah: 6 };
const RACE_STRENGTH = { easy: 0.75, normal: 1, beast: 0.85 };
export const CLOCK_MOVES = { frog: 5, seal: 3, flamingo: 4, turtle: 2, cheetah: 2 };
const FREEZE_LASTS = 2, SWAP_LASTS = 5, NEW_ANIMAL_LASTS = 4, OTHER_LIMB_LASTS = 3, PROVE_READY = 5;

const other = side => 1 - side;
const both = [0, 1];
const between = (duel, low, high) => low + duel.rng() * (high - low);
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- Animals that move: one touch is one movement ----------

export const raceTarget = (animal, strength, help) =>
  Math.round(RACE_LENGTH[animal] * RACE_STRENGTH[strength] * (1 + 0.3 * help));

// Returns true if this touch ends a real movement. A touch that comes too early doesn't count.
function isMovement(duel, side) {
  const s = duel.sides[side];
  if (duel.time - (s.lastMove ?? 0) < SHORTEST_MOVE[duel.animal]) {
    duel.emit("tooEarly", side);
    return false;
  }
  s.lastMove = duel.time;
  return true;
}

const race = {
  start(duel) {
    for (const s of duel.sides) s.target = raceTarget(duel.animal, s.strength, s.help);
  },
  tick() {},
  progress: ({ sides }) => Math.max(...sides.map(s => s.score / s.target)),
  touch(duel, side) {
    if (!isMovement(duel, side)) return;
    duel.score(side);
    if (duel.sides[side].score >= duel.sides[side].target) duel.end(side, "race");
  },
};

// The score of each side is what it has pulled. Six steps ahead wins.
const tug = {
  seconds: 45, steps: 6,
  start() {},
  tick() {},
  lead: ({ sides: [a, b] }) => a.score - b.score, // more than 0: the rope goes toward side 0
  progress(duel) { return Math.max(duel.time / this.seconds, Math.abs(this.lead(duel)) / this.steps); },
  touch(duel, side) {
    if (!isMovement(duel, side)) return;
    duel.score(side, 1 - 0.25 * duel.sides[side].help);
    this.look(duel);
  },
  punish(duel, side) {
    duel.score(side, -1);
    this.look(duel);
  },
  look(duel) {
    const lead = this.lead(duel);
    if (Math.abs(lead) > this.steps - 0.001) duel.end(lead > 0 ? 0 : 1, "tug");
  },
};

const clock = {
  start(duel) {
    duel.goal = Math.round(between(duel, 15, 28));
    duel.changeAt = between(duel, 6, 10); // half of the goal would tell too much
  },
  progress: duel => duel.time / duel.changeAt / 2,
  // A finger that stays 0.6 s stops the clock at the moment when it landed. Fingers from before the last "Go!" don't count.
  tick(duel) {
    for (const side of both) {
      const s = duel.sides[side], finger = duel.fingers[side].find(f => f.age >= 0.6 && f.age < duel.time - duel.goAt);
      if (s.stopped === undefined && finger) this.stop(duel, side, duel.time - finger.age);
    }
    // When the other one can't be closer any more, there is no reason to wait.
    const first = both.find(side => duel.sides[side].stopped !== undefined);
    if (first !== undefined && !duel.result && duel.time > duel.goal + this.miss(duel, first)) this.compare(duel);
  },
  miss: ({ sides, goal }, side) => Math.abs((sides[side].stopped ?? Infinity) - goal),
  stop(duel, side, moment) {
    const s = duel.sides[side];
    s.stopped = moment;
    duel.emit("stopped", side);
    if (s.score < CLOCK_MOVES[duel.animal]) duel.end(other(side), "moves");
    else if (duel.sides[other(side)].stopped !== undefined) this.compare(duel);
  },
  compare(duel) {
    const [a, b] = both.map(side => this.miss(duel, side));
    duel.end(a === b ? Math.round(duel.rng()) : a < b ? 0 : 1, "clock");
  },
  touch(duel, side) {
    if (duel.sides[side].stopped === undefined && isMovement(duel, side)) duel.score(side);
  },
};

// First the offers, then one player alone on the floor.
const prove = {
  start(duel) {
    Object.assign(duel, { offer: duel.animal === "turtle" ? 2 : 4, by: duel.first, proving: false });
    this.next(duel);
  },
  most: duel => Math.floor(30 / SHORTEST_MOVE[duel.animal]),
  next(duel) {
    duel.answerBefore = duel.time + 6;
    duel.emit("offer", other(duel.by), duel.offer);
  },
  // The other side answers 1 or 2 more, or 0 for "Prove it!".
  answer(duel, side, more) {
    if (duel.proving || side === duel.by || duel.result) return;
    if (more && duel.offer < this.most(duel)) {
      Object.assign(duel, { offer: Math.min(this.most(duel), duel.offer + more), by: side });
      return this.next(duel);
    }
    duel.proving = true;
    duel.sides[duel.by].target = duel.offer;
    duel.emit("prove", duel.by, duel.offer);
    duel.breakFor(PROVE_READY);
  },
  back(duel) {
    duel.until = duel.time + 30;
    duel.sides[duel.by].lastMove = duel.time;
  },
  tick(duel) {
    if (!duel.proving) {
      duel.elapsed = 0; // nobody is tired by talking
      if (duel.time >= duel.answerBefore) this.answer(duel, other(duel.by), 0);
    } else if (duel.time >= duel.until) duel.end(other(duel.by), "notProved");
  },
  progress: () => 0,
  timeLeft: duel => duel.until ? (duel.until - duel.time) / 30 : duel.proving ? 1 : (duel.answerBefore - duel.time) / 6,
  touch(duel, side) {
    if (!duel.proving || side !== duel.by || !isMovement(duel, side)) return;
    duel.score(side);
    if (duel.sides[side].score >= duel.offer) duel.end(side, "proved");
  },
  isPlaying: (duel, side) => duel.proving && side === duel.by, // the other one only watches
};

// ---------- Mice ----------

// The same mouse for three games: the real one, the clockwork one that costs a point, and the Zoo.
const mouse = {
  seconds: 30, toys: 0,
  start(duel) {
    duel.mice = [null, null];
    duel.nextMouse = 0.6;
  },
  // The mouse stays 1.2 s at the beginning and 0.75 s at the end. It leaves the stronger player earlier.
  stay(duel, side) {
    const progress = Math.min(1, duel.time / this.seconds);
    return (1.2 - 0.45 * progress) * (1 - 0.25 * duel.sides[side].help);
  },
  tick(duel) {
    for (const side of both) if (duel.mice[side] && duel.time >= duel.mice[side].leaves) {
      duel.mice[side] = null;
      duel.emit("mouseLeft", side);
      this.missed?.(duel, side);
    }
    if (duel.mice.some(Boolean)) duel.nextMouse = duel.time + between(duel, 0.3, 0.8);
    else if (duel.time >= duel.nextMouse && !duel.result) this.come(duel);
  },
  // At the same moment and of the same kind on both sides, in different places.
  come(duel) {
    const toy = duel.rng() < this.toys;
    for (const side of both) {
      duel.mice[side] = { ...freePlace(duel, side), toy, leaves: duel.time + this.stay(duel, side) };
      duel.emit("mouseCame", side, duel.mice[side]);
    }
  },
  touch(duel, side, point) {
    const target = duel.mice[side];
    if (!target || far(point, target) > duel.floor.mouse * 0.75) return;
    duel.mice[side] = null;
    duel.emit("mouseCaught", side, target);
    this.caught(duel, side, target);
  },
  caught(duel, side, { toy }) { duel.score(side, toy ? -1 : 1); },
  clear(duel) {
    for (const side of both) if (duel.mice[side]) duel.emit("mouseLeft", side);
    duel.mice = [null, null];
    duel.nextMouse = duel.time + 0.5;
  },
};
const toy = { ...mouse, toys: 0.38 };

// The final. The score is the number of lives, and the animal changes every 10 seconds.
const zoo = {
  ...mouse, seconds: undefined, lives: 5, changesEvery: 10, change: 4,
  start(duel) {
    mouse.start(duel);
    Object.assign(duel, { turn: 0, changeAt: this.changesEvery });
    for (const s of duel.sides) s.score = this.lives;
    this.become(duel, duel.animals[0]);
  },
  become(duel, animal) {
    duel.animal = animal;
    for (const s of duel.sides) s.help = s.helps?.[animal] ?? 0;
  },
  stay: (duel, side) => 1.2 * 0.88 ** duel.turn * (1 - 0.25 * duel.sides[side].help),
  tick(duel) {
    if (duel.time >= duel.changeAt) {
      this.clear(duel);
      this.become(duel, duel.animals[++duel.turn % duel.animals.length]);
      duel.changeAt += this.changesEvery;
      duel.nextMouse = duel.time + this.change;
      duel.emit("newAnimal", null, duel.animal);
    }
    mouse.tick.call(this, duel);
    this.count(duel);
  },
  // No mouse comes when the animal is about to change.
  come(duel) {
    if (duel.time + 1.2 * 0.88 ** duel.turn < duel.changeAt) mouse.come.call(this, duel);
  },
  caught() {},
  missed(duel, side) { this.lose(duel, side); },
  lose(duel, side) {
    duel.sides[side].score--;
    duel.emit("life", side, duel.sides[side].score);
  },
  // Both lives can end with the same mouse: then a first paw decides.
  count(duel) {
    const [a, b] = duel.sides.map(s => s.score);
    if (a <= 0 && b <= 0) duel.lastPaw();
    else if (a <= 0 || b <= 0) duel.end(a > 0 ? 0 : 1, "zoo");
  },
  progress: () => 0,
  down(duel, side) {
    this.lose(duel, side);
    this.count(duel);
  },
};

// One mouse for both sides. It is described from side 0: on the other side, x and y are turned around.
const hot = {
  toWin: 3,
  start(duel) { this.serve(duel); },
  serve(duel) { Object.assign(duel, { runner: null, returns: 0, serveAt: duel.time + 1 }); },
  clear(duel) { this.serve(duel); },
  back(duel) { this.serve(duel); },
  seenFrom: (duel, side, { x, y }) => side ? { x: duel.floor.width - x, y: -y } : { x, y },
  run(duel, from, side) {
    const { height, mouse: size, edge } = duel.floor;
    const to = this.seenFrom(duel, side, freePlace(duel, side, height - edge - size / 2));
    // 2.2 s to cross the whole floor, then 10% faster with each return.
    const speed = 2 * height / Math.max(0.75, 2.2 * 0.9 ** duel.returns) * (1 + 0.25 * duel.sides[side].help);
    duel.runner = { ...from, from, to, side, k: 0, seconds: far(from, to) / speed };
    duel.emit("runs", side, duel.runner);
  },
  tick(duel, seconds) {
    const r = duel.runner;
    if (!r) {
      if (duel.time >= duel.serveAt) this.run(duel, { x: duel.floor.width / 2, y: 0 }, Math.round(duel.rng()));
      return;
    }
    r.k += seconds / r.seconds;
    for (const c of ["x", "y"]) r[c] = r.from[c] + (r.to[c] - r.from[c]) * Math.min(1, r.k);
    if (r.k < 1) return;
    duel.rounds++;
    this.serve(duel);
    duel.emit("escaped", r.side);
    duel.score(other(r.side));
    if (duel.sides[other(r.side)].score >= this.toWin) duel.end(other(r.side), "hot");
  },
  progress: duel => duel.rounds / 4,
  touch(duel, side, point) {
    const r = duel.runner;
    if (!r || r.side !== side) return;
    const place = this.seenFrom(duel, side, r);
    if (place.y < 0 || far(point, place) > duel.floor.mouse * 0.85) return;
    duel.returns++;
    duel.emit("sentBack", side);
    this.run(duel, { x: r.x, y: r.y }, other(side));
  },
};

// ---------- Boards: six tiles, or four pads, on each side ----------

// The number of the place under a finger, from the middle line to the player, or -1.
export function cellAt({ left, top, width, height }, { columns, rows }, { x, y }) {
  const column = Math.floor((x - left) / width * columns), row = Math.floor((y - top) / height * rows);
  return column >= 0 && column < columns && row >= 0 && row < rows ? row * columns + column : -1;
}

// A tile belongs to a player, not to a side. Each tile that a player takes at home also steals one on the other half,
// so there is always something to touch until one player has everything.
const land = {
  seconds: 30, cells: { columns: 3, rows: 2 }, keep: 3,
  start(duel) {
    const helps = duel.sides.map(s => s.help), stronger = helps[0] >= helps[1] ? 0 : 1, help = helps[stronger];
    // How many tiles of the other color each half begins with: 6-6 tiles, then 7-5 and 8-4 for the weaker player.
    const strange = [help > 0.3 ? 4 : 3, help > 0.7 ? 2 : 3];
    if (stronger) strange.reverse();
    duel.tiles = both.flatMap(side => {
      const half = Array.from({ length: 6 }, (_, i) => i < strange[side] ? other(side) : side);
      for (let i = 5; i > 0; i--) {
        const j = Math.floor(duel.rng() * (i + 1));
        [half[i], half[j]] = [half[j], half[i]];
      }
      return half;
    });
    this.count(duel);
  },
  // All 12 tiles, kept for 3 seconds: there is nothing left to play for. During "Freeze!" nobody can answer, so it doesn't count.
  tick(duel, seconds) {
    const all = both.find(side => duel.sides[side].score === 12);
    duel.kept = all === undefined || duel.time < duel.frozenUntil ? 0 : (duel.kept ?? 0) + seconds;
    if (duel.kept >= this.keep) duel.end(all, "points");
  },
  count(duel) {
    for (const s of duel.sides) s.score = duel.tiles.filter(owner => owner === s.player).length;
  },
  // The numbers of the tiles of this player on one half, or on both.
  tilesOf: (duel, player, half) => duel.tiles.flatMap((owner, i) => owner === player && (half === undefined || (i < 6 ? 0 : 1) === half) ? [i] : []),
  turn(duel, ...tiles) {
    for (const tile of tiles) duel.tiles[tile] = other(duel.tiles[tile]);
    duel.kept = 0;
    this.count(duel);
    for (const tile of tiles) duel.emit("tile", null, tile);
    for (const side of both) duel.emit("score", side, duel.sides[side].score);
    duel.lastPoint();
  },
  touch(duel, side, point) {
    const cell = cellAt(duel.floor.board, this.cells, point), tile = side * 6 + cell;
    if (cell < 0) return;
    if (duel.tiles[tile] === duel.sides[side].player) return this.turn(duel, tile); // given away
    const theirs = this.tilesOf(duel, duel.sides[other(side)].player, other(side));
    this.turn(duel, tile, ...(theirs.length ? [theirs[Math.floor(duel.rng() * theirs.length)]] : []));
  },
  punish(duel, side) {
    const { player } = duel.sides[side], home = this.tilesOf(duel, player, side), mine = home.length ? home : this.tilesOf(duel, player);
    if (mine.length) this.turn(duel, mine[Math.floor(duel.rng() * mine.length)]);
  },
  // The players run around the phone, and their half goes with them.
  swap(duel) { duel.tiles.push(...duel.tiles.splice(0, 6)); },
};

const echo = {
  cells: { columns: 2, rows: 2 },
  start(duel) {
    Object.assign(duel, { notes: [], place: 0, turn: duel.first });
    this.back(duel);
  },
  back(duel) {
    duel.touchBefore = duel.time + 4;
    duel.emit("turn", duel.turn);
  },
  tick(duel) {
    if (duel.time >= duel.touchBefore) duel.end(other(duel.turn), "slow");
  },
  progress: duel => duel.notes.length / 8,
  timeLeft: duel => (duel.touchBefore - duel.time) / 4,
  // Repeat every note, then add one.
  touch(duel, side, point) {
    const note = cellAt(duel.floor.board, this.cells, point);
    if (side !== duel.turn || note < 0) return;
    const { notes, place } = duel, wrong = place < notes.length && notes[place] !== note;
    duel.emit("note", side, { note, wrong });
    if (wrong) return duel.end(other(side), "mistake");
    duel.touchBefore = duel.time + 4;
    if (place < notes.length) return void duel.place++;
    notes.push(note);
    for (const s of duel.sides) s.score = notes.length;
    for (const both of [0, 1]) duel.emit("score", both, notes.length);
    Object.assign(duel, { place: 0, turn: other(side) });
    duel.emit("turn", duel.turn);
  },
};

// ---------- One finger on a spot that moves ----------

const stay = {
  start(duel) {
    duel.spots = both.map(side => ({ ...freePlace(duel, side), toward: 0 }));
    this.back(duel);
  },
  back(duel) {
    for (const spot of duel.spots) Object.assign(spot, { off: 0, found: false, findBefore: duel.time + 3 });
  },
  progress: duel => duel.time / 40,
  // Slowly at first, then faster after 25 s, or up to 10 s earlier for the stronger player.
  speed: (duel, side) => duel.floor.width * (0.05 + 0.03 * Math.max(0, duel.time - 25 + 10 * duel.sides[side].help)),
  tick(duel, seconds) {
    const lost = both.filter(side => this.follow(duel, side, seconds));
    if (lost.length) duel.end(other(lost.length === 2 && duel.rng() < 0.5 ? 1 : lost[0]), "stay");
  },
  follow(duel, side, seconds) {
    const spot = duel.spots[side], on = duel.fingers[side].some(f => far(f, spot) < duel.floor.mouse * 0.75);
    if (on !== spot.on) duel.emit("spot", side, spot.on = on);
    if (on) Object.assign(spot, { found: true, off: 0 });
    if (!spot.found) return duel.time > spot.findBefore;
    this.move(duel, side, seconds);
    spot.off += on ? 0 : seconds;
    return spot.off > 0.2;
  },
  // It turns slowly toward its next place, like something that swims.
  move(duel, side, seconds) {
    const spot = duel.spots[side], size = duel.floor.mouse;
    if (!spot.goal || far(spot, spot.goal) < size * 0.5) spot.goal = clearWay(duel, side, spot);
    const wanted = Math.atan2(spot.goal.y - spot.y, spot.goal.x - spot.x);
    const turn = Math.atan2(Math.sin(wanted - spot.toward), Math.cos(wanted - spot.toward));
    spot.toward += turn * Math.min(1, seconds * 4);
    const step = this.speed(duel, side) * seconds, { x, y } = keepInside(duel, { x: spot.x + Math.cos(spot.toward) * step, y: spot.y + Math.sin(spot.toward) * step });
    Object.assign(spot, { x, y });
  },
  touch() {},
};

// ---------- First paw ----------

// It also decides the duels that are not finished after 60 seconds, with only one point to win.
const paw = {
  start(duel, calm = 2.5) {
    Object.assign(duel, { paws: [0, 0], ahead: null, toWin: duel.toWin ?? 3 });
    this.hide(duel, calm);
  },
  hide(duel, calm) {
    duel.ahead = null;
    duel.pawFrom = duel.time + calm;            // before this moment touches are ignored
    duel.pawAt = duel.pawFrom + between(duel, 2, 6);
    duel.emit("notYet");
  },
  back(duel) { this.hide(duel, 1.5); },
  progress: duel => (duel.paws[0] + duel.paws[1]) / 4,
  tick(duel) {
    if (duel.ahead) { if (duel.time >= duel.ahead.until) this.point(duel, duel.ahead.side, "paw"); }
    else if (!duel.pawOut && duel.time >= duel.pawAt) {
      duel.pawOut = true;
      duel.emit("pawMouse");
    }
  },
  touch(duel, side) {
    if (duel.time < duel.pawFrom) return;
    if (!duel.pawOut) return this.point(duel, other(side), "early");
    if (duel.ahead && duel.ahead.side !== side) return this.point(duel, side, "paw");
    // The stronger player must be a little faster: the other one still has a moment to answer.
    if (!duel.ahead) duel.ahead = { side, until: duel.time + 0.12 * duel.sides[side].help };
    this.tick(duel);
  },
  point(duel, side, why) {
    duel.pawOut = false;
    duel.paws[side]++;
    duel.emit("pawPoint", side, why);
    if (duel.name === "paw") {
      duel.sides[side].score = duel.paws[side];
      duel.emit("score", side, duel.paws[side]);
    }
    if (duel.paws[side] >= duel.toWin) duel.end(side, why);
    else this.hide(duel, 1.5);
  },
};

export const DUELS = { mouse, toy, hot, land, echo, stay, paw, race, tug, clock, prove, zoo };

// ---------- Places on the floor ----------

function keepInside({ floor: { width, height, mouse: size, edge } }, { x, y }) {
  const margin = Math.max(edge + size / 2 - 8, size / 2);
  return { x: Math.max(margin, Math.min(width - margin, x)), y: Math.max(size * 0.75, Math.min(height - margin, y)) };
}
// How much empty space there is around a place, once the buttons and the sleeping cat are avoided.
function spaceAround(duel, place) {
  const size = duel.floor.mouse;
  const buttons = duel.floor.busy.map(b => far(b, place) - b.r - size / 2);
  return Math.min(...buttons, duel.catAngle === undefined ? Infinity : (howFarInCat(duel, place) - 1.15) * size);
}
// A random free place, far enough from the last one. `y` can be fixed.
function freePlace(duel, side, y) {
  const { width, height, mouse: size } = duel.floor, last = duel.lastPlace?.[side];
  let best, bestSpace = -Infinity;
  for (let i = 0; i < 60; i++) {
    const place = keepInside(duel, { x: duel.rng() * width, y: y ?? duel.rng() * height });
    const space = Math.min(spaceAround(duel, place), last && i < 40 ? far(last, place) - size : Infinity);
    if (space > bestSpace) [best, bestSpace] = [place, space];
    if (space > 0) break;
  }
  (duel.lastPlace ??= [])[side] = best;
  return best;
}
// A next place that a spot can reach in a straight line without passing over a button.
function clearWay(duel, side, from) {
  for (let i = 0; i < 40; i++) {
    const to = freePlace(duel, side);
    if ([0.25, 0.5, 0.75].every(k => spaceAround(duel, { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }) > 0)) return to;
  }
  return freePlace(duel, side);
}

// The sleeping cat is an ellipse over a third of the screen, in the middle. Turned around, he looks the same from both sides.
export function catSize({ width, height }) {
  const long = width * 0.46;
  return { long, wide: Math.min(long, 2 * width * height / 3 / Math.PI / long) };
}
// Less than 1: inside the cat.
function howFarInCat(duel, { x, y }) {
  const { long, wide } = catSize(duel.floor), dx = x - duel.floor.width / 2, a = duel.catAngle;
  return Math.hypot((dx * Math.cos(a) + y * Math.sin(a)) / long, (y * Math.cos(a) - dx * Math.sin(a)) / wide);
}

// ---------- One duel ----------

// `sides` is [{ strength, help }, { strength, help }], `floor` describes one half of the screen in pixels.
// `first` is the side of the loser of the last duel. `others` are the animals that "New animal!" can call.
export function createDuel({ animal, game, surprise = null, sides, floor, animals = [], others = [], first = 0, toWin, emit = () => {}, rng = Math.random }) {
  const duel = {
    animal, animals, name: game, surprise, floor, first, toWin, rng, emit,
    time: 0,        // the time of the game, without the breaks
    goAt: 0,        // its time at the last "Go!", which is not 0 after a pause
    elapsed: 0,     // the real time
    rounds: 0, breakLeft: 0, nextPoint: false, result: null, frozenUntil: 0,
    fingers: [[], []], // the fingers that are on each side now: { x, y, age in seconds }
    game: DUELS[game],
    sides: sides.map((s, player) => ({ player, ...s, score: 0 })),

    begin() {
      duel.game.start(duel);
      return duel;
    },
    score(side, points = 1) {
      if (duel.result) return;
      duel.sides[side].score += points;
      emit("score", side, duel.sides[side].score);
      duel.lastPoint();
    },
    // After time is up with equal points, the first difference wins.
    lastPoint() {
      const [a, b] = duel.sides.map(s => s.score);
      if (duel.nextPoint && a !== b) duel.end(a > b ? 0 : 1, "lastPoint");
    },
    end(winner, why) {
      if (duel.result) return;
      duel.result = { winner, why };
      emit("end", winner, why);
    },
    down(side) {
      if (duel.result || duel.game.isPlaying?.(duel, side) === false) return;
      emit("down", side);
      duel.game.down ? duel.game.down(duel, side) : duel.end(other(side), "down");
    },
    punish(side) {
      duel.game.punish ? duel.game.punish(duel, side) : duel.score(side, -1);
    },
    touch(side, point) {
      if (duel.result || duel.breakLeft) return;
      if (duel.catAngle !== undefined && howFarInCat(duel, point) < 1) {
        emit("catTouched", side);
        if (duel.game !== echo) return duel.punish(side);
      }
      if (duel.time < duel.frozenUntil) {
        emit("moved", side);
        return duel.punish(side);
      }
      duel.game.touch(duel, side, point);
    },
    tick(seconds) {
      if (duel.result) return;
      duel.elapsed += seconds;
      if (duel.breakLeft) return duel.waitForEnd(seconds);
      duel.time += seconds;
      duel.game.tick(duel, seconds);
      if (!duel.result) duel.surprises(seconds);
      if (!duel.result && !duel.breakLeft) duel.checkTime();
    },
    checkTime() {
      const [a, b] = duel.sides.map(s => s.score);
      if (duel.elapsed >= LONGEST && duel.game !== paw) duel.lastPaw();
      else if (duel.time >= duel.game.seconds && !duel.nextPoint) {
        if (a !== b) return duel.end(a > b ? 0 : 1, "points");
        duel.nextPoint = true;
        emit("nextPoint");
      }
    },
    // One first paw decides, and every surprise is over.
    lastPaw() {
      duel.game.clear?.(duel);
      Object.assign(duel, { game: paw, toWin: 1, surprise: null, catAngle: undefined, frozenUntil: 0, halfDone: true, freezes: [] });
      emit("lastPaw");
      paw.start(duel);
    },
    // The screen can change its size: a phone hides or shows its own bars. Everything keeps its place on the floor.
    resize(floor) {
      const kx = floor.width / duel.floor.width, ky = floor.height / duel.floor.height, r = duel.runner;
      for (const place of [...(duel.mice ?? []), ...(duel.spots ?? []).flatMap(spot => [spot, spot.goal]), r, r?.from, r?.to])
        if (place) Object.assign(place, { x: place.x * kx, y: place.y * ky });
      duel.floor = floor;
    },
    timeLeft: () => duel.game.timeLeft ? duel.game.timeLeft(duel) : duel.game.seconds ? 1 - duel.time / duel.game.seconds : null,

    // ---------- Half time and surprises ----------

    // Time stops for the game, and nobody can touch.
    breakFor(seconds) {
      duel.breakLeft = Math.max(duel.breakLeft, seconds);
      duel.game.clear?.(duel);
    },
    waitForEnd(seconds) {
      duel.breakLeft = Math.max(0, duel.breakLeft - seconds);
      if (duel.breakLeft) return;
      duel.game.back?.(duel);
      emit("back");
    },
    surprises(seconds) {
      const progress = duel.game.progress ? duel.game.progress(duel) : duel.time / duel.game.seconds;
      if (duel.catAngle !== undefined) duel.catAngle += seconds * 0.16;
      if (progress >= duel.freezes[0] && duel.time > duel.frozenUntil) {
        duel.freezes.shift();
        duel.frozenUntil = duel.time + FREEZE_LASTS;
        emit("freeze");
      }
      if (progress >= 0.5 && !duel.halfDone) duel.halfTime();
    },
    halfTime() {
      duel.halfDone = true;
      if (duel.surprise === "swap") {
        duel.sides.reverse();
        duel.game.swap?.(duel);
        duel.breakFor(SWAP_LASTS);
        emit("swap");
      }
      if (duel.surprise === "newAnimal") {
        duel.animal = others[Math.floor(rng() * others.length)];
        duel.breakFor(NEW_ANIMAL_LASTS);
        emit("newAnimal", null, duel.animal);
      } else if (animal === "starfish" || animal === "flamingo") {
        if (duel.game !== clock) duel.breakFor(OTHER_LIMB_LASTS); // the hidden clock never stops
        emit("otherLimb", null, animal === "starfish" ? "arm" : "leg");
      }
    },
  };
  duel.freezes = surprise === "freeze" ? [between(duel, 0.15, 0.4), between(duel, 0.6, 0.85)] : [];
  if (surprise === "sleepingCat") duel.catAngle = 0;
  return duel;
}
