// Plays every game with simulated touches of both players: `node --test tests/*.test.js`
import test from "node:test";
import assert from "node:assert/strict";
import { createDuel, raceTarget, cellAt, catSize, DUELS, LONGEST, SHORTEST_MOVE } from "../duels.js";
import { GAMES, SURPRISES, ANIMALS, STRENGTHS, dealCards, valueOf, edge, learn } from "../game.js";

const FLOOR = {
  width: 320, height: 284, mouse: 84, edge: 40, busy: [{ x: 76, y: 208, r: 36 }, { x: 76, y: 0, r: 36 }],
  board: { left: 40, top: 28, width: 240, height: 194 },
};
const STEP = 1 / 60;
const BIG = { ...FLOOR, width: 768, height: 512, mouse: 150, busy: [{ x: 96, y: 416, r: 56 }], board: { left: 40, top: 60, width: 688, height: 330 } };

// `players` are two functions (duel, side) that may touch at each frame. They sit on a side, and run around with "Change sides".
function play({ animal, game, surprise = null, strengths = ["normal", "normal"], help = [0, 0], players, seed = 7, floor = FLOOR, ...more }) {
  const events = [];
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const duel = createDuel({
    animal, game, surprise, floor, rng, others: ["hen", "bear"], sides: strengths.map((strength, i) => ({ strength, help: help[i] })),
    emit: (name, side, data) => events.push({ name, side, data, time: duel.elapsed }), ...more,
  });
  duel.begin();
  while (!duel.result && duel.elapsed < 200) {
    for (const side of [0, 1]) for (const f of duel.fingers[side]) f.age += STEP;
    duel.tick(STEP);
    for (const side of [0, 1]) if (!duel.result) players[duel.sides[side].player](duel, side);
  }
  const { result } = duel, winner = result && duel.sides[result.winner].player;
  return { duel, events, result, winner, count: name => events.filter(e => e.name === name).length };
}

// ---------- Players ----------

const nobody = () => {};
const every = seconds => { let next = seconds; return (duel, side) => { if (duel.elapsed >= next) { next = duel.elapsed + seconds; duel.touch(side, { x: 0, y: 200 }); } }; };
const catches = (chance = 1, wantsToys = false) => { let seen, wants; return (duel, side) => {
  const m = duel.mice?.[side];
  if (m && m !== seen) { seen = m; wants = duel.rng() < chance && (wantsToys || !m.toy); }
  if (m && wants && m.leaves - duel.time < 0.3) duel.touch(side, { x: m.x + 10, y: m.y + 10 });
}; };
const answersPaw = delay => { let at; return (duel, side) => {
  if (!duel.pawOut) at = undefined;
  else if ((at ??= duel.time + delay) <= duel.time) duel.touch(side, { x: 160, y: 200 });
}; };
const sendsBack = (chance = 1) => { let seen, wants; return (duel, side) => {
  const r = duel.runner;
  if (!r || r.side !== side) return;
  if (r !== seen) { seen = r; wants = duel.rng() < chance; }
  if (wants && r.k > 0.9) duel.touch(side, DUELS.hot.seenFrom(duel, side, r));
}; };
const center = (floor, { columns, rows }, cell) => ({
  x: floor.board.left + (cell % columns + 0.5) * floor.board.width / columns,
  y: floor.board.top + (Math.floor(cell / columns) + 0.5) * floor.board.height / rows,
});
const takesTiles = seconds => { let next = seconds; return (duel, side) => {
  if (!duel.tiles || duel.elapsed < next) return;
  next = duel.elapsed + seconds;
  const cell = duel.tiles.slice(side * 6, side * 6 + 6).findIndex(owner => owner !== duel.sides[side].player);
  if (cell >= 0) duel.touch(side, center(duel.floor, DUELS.land.cells, cell));
}; };
const repeats = (longest = Infinity) => { let next = 0; return (duel, side) => {
  if (!duel.notes || duel.turn !== side || duel.elapsed < next) return;
  next = duel.elapsed + 0.3;
  const right = duel.notes[duel.place] ?? 2, note = duel.notes.length >= longest ? (right + 1) % 4 : right;
  duel.touch(side, center(duel.floor, DUELS.echo.cells, note));
}; };
const follows = (until = Infinity) => (duel, side) => {
  const spot = duel.spots?.[side];
  duel.fingers[side] = spot && duel.elapsed < until ? [{ x: spot.x + 5, y: spot.y, age: 1 }] : [];
};
const stops = (error, pace = 2.6) => { const moves = every(pace); return (duel, side) => {
  moves(duel, side);
  if (duel.time > duel.goal + error && !duel.fingers[side].length) duel.fingers[side] = [{ x: 9, y: 9, age: 0 }];
}; };
const offers = (more, pace) => { let next = 0; return (duel, side) => {
  if (!duel.proving) { if (duel.by !== side && duel.elapsed >= 0) duel.game.answer(duel, side, more()); }
  else if (duel.elapsed >= next) { next = duel.elapsed + pace; duel.touch(side, { x: 1, y: 200 }); }
}; };
const upTo = most => { let left = most; return () => left-- > 0 ? 1 : 0; };

// ---------- The first two games ----------

test("race: each side can win", () => {
  for (const winner of [0, 1]) {
    const players = [every(1.6), every(1.6)];
    players[winner] = every(1.2);
    const { result, duel } = play({ animal: "frog", game: "race", players });
    assert.deepEqual(result, { winner, why: "race" });
    assert.equal(duel.sides[winner].score, 16);
  }
});
test("race: targets for each strength and with help", () => {
  assert.deepEqual(["easy", "normal", "beast"].map(s => raceTarget("frog", s, 0)), [12, 16, 14]);
  assert.equal(raceTarget("frog", "normal", 1), 21);
  assert.equal(raceTarget("cheetah", "easy", 0), 5);
});
test("race: a touch that comes too early doesn't count, for every animal that moves", () => {
  for (const animal of GAMES.race) {
    const { duel, events } = play({ animal, game: "race", players: [every(0.3), nobody] });
    assert.ok(events.some(e => e.name === "tooEarly" && e.side === 0));
    assert.ok(duel.time >= Math.min(LONGEST, raceTarget(animal, "normal", 0) * SHORTEST_MOVE[animal]), animal);
  }
});
test("race: easy against beast in the same duel", () => {
  const { duel, result } = play({ animal: "frog", game: "race", strengths: ["easy", "beast"], players: [every(1.5), every(1.5)] });
  assert.deepEqual(duel.sides.map(s => s.target), [12, 14]);
  assert.equal(result.winner, 0);
});
test("race: nobody finishes in 60 s, one first paw decides", () => {
  for (const fast of [0, 1]) {
    const players = [answersPaw(0.4), answersPaw(0.4)];
    players[fast] = answersPaw(0.2);
    const { result, duel } = play({ animal: "frog", game: "race", players });
    assert.deepEqual(result, { winner: fast, why: "paw" });
    assert.ok(duel.elapsed > LONGEST && duel.elapsed < 72);
  }
});
test("mouse: each side can win, after 30 s", () => {
  for (const winner of [0, 1]) {
    const players = [catches(0.4), catches(0.4)];
    players[winner] = catches(1);
    const { result, duel } = play({ animal: "crocodile", game: "mouse", players });
    assert.deepEqual(result, { winner, why: "points" });
    assert.ok(Math.abs(duel.time - 30) < 0.05);
  }
});
test("mouse: both mice come at the same moment, in different places, far from the edges and buttons", () => {
  const { events } = play({ animal: "crocodile", game: "mouse", players: [catches(1), nobody] });
  const came = events.filter(e => e.name === "mouseCame");
  assert.ok(came.length > 30);
  for (let i = 0; i < came.length; i += 2) {
    const [a, b] = [came[i], came[i + 1]];
    assert.equal(a.time, b.time);
    assert.notDeepEqual([a.data.x, a.data.y], [b.data.x, b.data.y]);
  }
  for (const { data } of came) {
    assert.ok(data.x >= 74 && data.x <= FLOOR.width - 74 && data.y <= FLOOR.height - 74 && data.y >= 60, JSON.stringify(data));
    for (const b of FLOOR.busy) assert.ok(Math.hypot(b.x - data.x, b.y - data.y) > b.r + 40);
  }
});
test("mouse: equal points at 30 s, the next point wins", () => {
  const late = (duel, side) => { if (duel.nextPoint) catches(1)(duel, side); };
  const { result, count } = play({ animal: "crocodile", game: "mouse", players: [late, nobody] });
  assert.equal(count("nextPoint"), 1);
  assert.deepEqual(result, { winner: 0, why: "lastPoint" });
});
test("mouse: the longest duel, still equal at 60 s, ends with a first paw", () => {
  const { result, count } = play({ animal: "crocodile", game: "mouse", players: [nobody, answersPaw(0.3)] });
  assert.equal(count("lastPaw"), 1);
  assert.deepEqual(result, { winner: 1, why: "paw" });
});
test("mouse: it stays less and less, and leaves the stronger player earlier", () => {
  const stay = (time, help) => DUELS.mouse.stay({ time, sides: [{ help }] }, 0);
  assert.equal(stay(0, 0), 1.2);
  assert.equal(stay(30, 0).toFixed(3), "0.750");
  assert.equal(stay(0, 1).toFixed(3), "0.900");
});

// ---------- The other games ----------

test("fake mouse: the clockwork one takes a point away, and both sides see the same kind", () => {
  const { result, events } = play({ animal: "hen", game: "toy", players: [catches(1, true), catches(1)] });
  assert.deepEqual(result, { winner: 1, why: "points" });
  const came = events.filter(e => e.name === "mouseCame");
  assert.ok(came.some(e => e.data.toy) && came.some(e => !e.data.toy));
  for (let i = 0; i < came.length; i += 2) assert.equal(came[i].data.toy, came[i + 1].data.toy);
  assert.equal(play({ animal: "hen", game: "toy", players: [catches(1), catches(1, true)] }).result.winner, 0);
});
test("hot mouse: each side can win 3 points, and it runs faster with each return", () => {
  for (const winner of [0, 1]) {
    const players = [sendsBack(0.4), sendsBack(0.4)];
    players[winner] = sendsBack(1);
    const { result, duel, events } = play({ animal: "bear", game: "hot", players });
    assert.deepEqual(result, { winner, why: "hot" });
    assert.equal(duel.sides[winner].score, 3);
    const runs = events.filter(e => e.name === "runs").map(e => e.data), speed = r => Math.hypot(r.from.x - r.to.x, r.from.y - r.to.y) / r.seconds;
    const third = runs.findIndex((r, i) => i > 1 && r.from.y !== 0 && runs[i - 1].from.y !== 0);
    if (third > 0) assert.ok(speed(runs[third]) > speed(runs[third - 1]));
  }
});
test("hot mouse: it runs faster toward the stronger player", () => {
  const { events } = play({ animal: "bear", game: "hot", help: [1, 0], players: [nobody, nobody], floor: { ...FLOOR, busy: [] } });
  const speeds = [0, 1].map(side => events.filter(e => e.name === "runs" && e.side === side).map(({ data: r }) => Math.hypot(r.from.x - r.to.x, r.from.y - r.to.y) / r.seconds)[0]);
  if (speeds[0] && speeds[1]) assert.equal((speeds[0] / speeds[1]).toFixed(3), "1.250");
});
test("hot mouse: two players who never miss still finish, with a first paw", () => {
  const both = delay => { const [a, b] = [sendsBack(1), answersPaw(delay)]; return (duel, side) => { a(duel, side); b(duel, side); }; };
  assert.deepEqual(play({ animal: "bear", game: "hot", players: [both(0.5), both(0.2)] }).result, { winner: 1, why: "paw" });
});
test("territory: each side can win, tiles start 6-6, 7-5 or 8-4", () => {
  for (const winner of [0, 1]) {
    const players = [takesTiles(3), takesTiles(3)];
    players[winner] = takesTiles(0.6);
    players[1 - winner] = nobody;
    const { result, duel } = play({ animal: "starfish", game: "land", players });
    assert.deepEqual(result, { winner, why: "points" });
    assert.equal(duel.sides[0].score + duel.sides[1].score, 12);
  }
  const start = help => createDuel({ animal: "bear", game: "land", floor: FLOOR, sides: [{ help }, { help: 0 }] }).begin().sides.map(s => s.score);
  assert.deepEqual([start(0), start(0.5), start(0.9)], [[6, 6], [5, 7], [4, 8]]);
});
test("territory: 6-6 after 30 s, the next tile wins", () => {
  const late = (duel, side) => { if (duel.nextPoint) takesTiles(0)(duel, side); };
  assert.deepEqual(play({ animal: "bear", game: "land", players: [nobody, late] }).result, { winner: 1, why: "lastPoint" });
});
test("echo: the first mistake loses, and so do 4 s without a touch", () => {
  assert.deepEqual(play({ animal: "bear", game: "echo", players: [repeats(4), repeats()] }).result, { winner: 1, why: "mistake" });
  assert.deepEqual(play({ animal: "bear", game: "echo", players: [repeats(), repeats(5)] }).result, { winner: 0, why: "mistake" });
  const { result, duel } = play({ animal: "bear", game: "echo", first: 1, players: [nobody, nobody] });
  assert.deepEqual(result, { winner: 0, why: "slow" });
  assert.ok(Math.abs(duel.time - 4) < 0.05);
});
test("don't let go: lifting the finger, or never touching the spot, loses", () => {
  for (const loser of [0, 1]) {
    const players = [follows(), follows()];
    players[loser] = follows(12);
    const { result, duel } = play({ animal: "bear", game: "stay", players });
    assert.deepEqual(result, { winner: 1 - loser, why: "stay" });
    assert.ok(duel.time > 12.15 && duel.time < 12.35, String(duel.time));
  }
  assert.deepEqual(play({ animal: "bear", game: "stay", players: [follows(), nobody] }).result, { winner: 0, why: "stay" });
});
test("don't let go: the spot stays on the floor, far from the buttons, and is faster after 25 s", () => {
  for (const floor of [FLOOR, BIG]) {
    const places = [], watch = (duel, side) => { follows()(duel, side); if (duel.spots) places.push({ ...duel.spots[side], time: duel.time, side }); };
    const { result } = play({ animal: "bear", game: "stay", players: [watch, watch, nobody], floor });
    assert.equal(result, null, "two perfect fingers wait for the first paw");
    for (const p of places) {
      assert.ok(p.x >= floor.edge && p.x <= floor.width - floor.edge && p.y > 0 && p.y <= floor.height - floor.edge);
      for (const b of floor.busy) assert.ok(Math.hypot(b.x - p.x, b.y - p.y) > b.r, JSON.stringify(p));
    }
  }
  const speed = (time, help) => DUELS.stay.speed({ time, floor: FLOOR, sides: [{ help }] }, 0);
  assert.equal(speed(10, 0), speed(25, 0));
  assert.ok(speed(30, 0) > speed(25, 0) && speed(20, 1) > speed(20, 0));
});
test("first paw: three points, a touch that is too early gives the point to the other", () => {
  assert.deepEqual(play({ animal: "turtle", game: "paw", players: [answersPaw(0.2), answersPaw(0.4)] }).result, { winner: 0, why: "paw" });
  let done = false;
  const tooSoon = (duel, side) => { if (!done && duel.pawFrom && duel.time > duel.pawFrom + 0.5) { done = true; duel.touch(side, { x: 1, y: 200 }); } };
  assert.deepEqual(play({ animal: "frog", game: "race", players: [tooSoon, nobody] }).result, { winner: 1, why: "early" });
});
test("first paw: the stronger player must be 0.12 s faster", () => {
  const players = () => [answersPaw(0.2), answersPaw(0.28)];
  assert.equal(play({ animal: "bear", game: "paw", help: [0, 0], players: players() }).result.winner, 0);
  assert.equal(play({ animal: "bear", game: "paw", help: [1, 0], players: players() }).result.winner, 1);
});
test("tug of war: 6 steps ahead, or ahead after 45 s, or the next step", () => {
  assert.deepEqual(play({ animal: "frog", game: "tug", players: [every(1), every(1.6)] }).result, { winner: 0, why: "tug" });
  const slow = play({ animal: "turtle", game: "tug", players: [every(4), every(3.4)] });
  assert.deepEqual(slow.result, { winner: 1, why: "points" });
  assert.ok(Math.abs(slow.duel.time - 45) < 0.05);
  const late = (duel, side) => { if (duel.nextPoint) duel.touch(side, { x: 1, y: 200 }); };
  assert.deepEqual(play({ animal: "frog", game: "tug", players: [late, nobody] }).result, { winner: 0, why: "lastPoint" });
});
test("tug of war: a step of the stronger player is worth less", () => {
  const { duel } = play({ animal: "frog", game: "tug", help: [1, 0], players: [every(1), nobody] });
  assert.equal(duel.sides[0].score, 6);
  assert.ok(duel.time > 7.9, "8 steps of 0.75");
});
test("clock: the closest wins, on each side, and nobody waits for nothing", () => {
  for (const winner of [0, 1]) {
    const players = [stops(4), stops(4)];
    players[winner] = stops(-1);
    const { result, duel } = play({ animal: "frog", game: "clock", players });
    assert.deepEqual(result, { winner, why: "clock" });
    assert.ok(duel.goal >= 15 && duel.goal <= 28 && duel.time < duel.goal + 5.1);
  }
  const alone = play({ animal: "frog", game: "clock", players: [stops(-2), every(2)] });
  assert.equal(alone.result.winner, 0);
  assert.ok(alone.duel.time < alone.duel.goal + 2.6);
});
test("clock: not enough movements loses, and nobody stopping ends with a first paw", () => {
  assert.deepEqual(play({ animal: "frog", game: "clock", players: [stops(0, 9), every(2)] }).result, { winner: 1, why: "moves" });
  assert.equal(play({ animal: "frog", game: "clock", players: [answersPaw(0.2), answersPaw(0.3)] }).result.why, "paw");
});
test("prove it: success wins, failure loses, silence means prove it", () => {
  const good = play({ animal: "frog", game: "prove", first: 0, players: [offers(upTo(2), 1), offers(upTo(2), 1)] });
  assert.equal(good.result.why, "proved");
  assert.equal(good.duel.sides[good.result.winner].score, good.duel.offer);
  assert.equal(good.duel.offer, 8);
  const bad = play({ animal: "frog", game: "prove", first: 0, players: [offers(upTo(9), 9), offers(upTo(9), 9)] });
  assert.equal(bad.result.why, "notProved");
  const silent = play({ animal: "turtle", game: "prove", first: 1, players: [nobody, nobody] });
  assert.deepEqual(silent.result, { winner: 0, why: "notProved" });
  assert.equal(silent.duel.offer, 2);
});
test("prove it: Down is only for the one who does it", () => {
  const leaves = (duel, side) => { if (duel.elapsed > 1) duel.down(side); };
  const { count, duel, result } = play({ animal: "frog", game: "prove", first: 0, players: [leaves, leaves] });
  assert.equal(result.why, "down");
  assert.equal(result.winner, 1 - duel.by);
  assert.equal(count("down"), 1, "a Down without effect isn't counted");
});

test("prove it: nobody can offer the impossible", () => {
  const { duel } = play({ animal: "turtle", game: "prove", first: 0, players: [offers(() => 2, 2.6), offers(() => 2, 2.6)] });
  assert.equal(duel.offer, 12);
});

// ---------- The final ----------

const ZOO = { game: "zoo", animals: ["bear", "hen", "crocodile", "starfish"] };
test("zoo: the last one with lives wins, for each side", () => {
  for (const winner of [0, 1]) {
    const players = [catches(0.3), catches(0.3)];
    players[winner] = catches(1);
    const { result, duel } = play({ ...ZOO, players });
    assert.deepEqual(result, { winner, why: "zoo" });
    assert.ok(duel.sides[winner].score > 0 && duel.sides[1 - winner].score === 0);
  }
});
test("zoo: the animal changes every 10 s, in order, with 4 s without a mouse, and the mouse stays less", () => {
  const { events, duel } = play({ ...ZOO, players: [catches(1), catches(1)] });
  const changes = events.filter(e => e.name === "newAnimal");
  assert.deepEqual(changes.map(e => e.data), ["hen", "crocodile", "starfish", "bear", "hen", "crocodile"].slice(0, changes.length));
  assert.ok(changes.length >= 5);
  changes.forEach((e, i) => assert.ok(Math.abs(e.time - 10 * (i + 1)) < 0.1));
  const came = events.filter(e => e.name === "mouseCame");
  for (const { time } of came) for (const c of changes) assert.ok(time < c.time || time >= c.time + 4 - STEP * 2, `${time} ${c.time}`);
  assert.ok(DUELS.zoo.stay({ turn: 3, sides: [{ help: 0 }] }, 0) < DUELS.zoo.stay({ turn: 0, sides: [{ help: 0 }] }, 0));
  assert.ok(duel.elapsed > LONGEST);
});
test("zoo: Down costs one life and the game continues; losing the last life together calls a first paw", () => {
  let fell = false;
  const falls = (duel, side) => { if (!fell && duel.time > 3) { fell = true; duel.down(side); } else catches(1)(duel, side); };
  const { duel, events } = play({ ...ZOO, players: [falls, nobody] });
  assert.equal(events.find(e => e.name === "life" && e.side === 0).data, 4);
  assert.equal(duel.result.winner, 0);
  assert.deepEqual(play({ ...ZOO, players: [answersPaw(0.4), answersPaw(0.2)] }).result, { winner: 1, why: "paw" });
});

// ---------- Every game ----------

const LOSERS = { land: () => takesTiles(2) }; // alone, a player would have all 12 tiles before half time
const WINNERS = { mouse: () => catches(1), toy: () => catches(1), hot: () => sendsBack(1), land: () => takesTiles(0.7), echo: () => repeats(), stay: () => follows(), paw: () => answersPaw(0.2), race: a => every(SHORTEST_MOVE[a] * 1.1), tug: a => every(SHORTEST_MOVE[a] * 1.1), clock: a => stops(0.5, SHORTEST_MOVE[a] * 1.1), prove: a => offers(() => 0, SHORTEST_MOVE[a] * 1.1) };

test("every game with every animal that it allows: a win for each side", () => {
  for (const [game, animals] of Object.entries(GAMES)) for (const animal of animals) for (const best of [0, 1]) {
    const players = [nobody, nobody];
    players[best] = WINNERS[game](animal);
    const { winner } = play({ game, animal, players, first: game === "prove" ? best : 1 - best });
    assert.equal(winner, best, `${game} ${animal} ${best}`);
  }
});
test("Down loses the duel, for each side and in each game", () => {
  for (const [game, [animal]] of Object.entries(GAMES)) for (const side of [0, 1]) {
    const falls = (duel, me) => { if (duel.elapsed > 1) duel.down(me); };
    const players = [WINNERS[game](animal), WINNERS[game](animal)];
    players[side] = falls;
    const { result } = play({ game, animal, players, first: side });
    assert.deepEqual(result, { winner: 1 - side, why: "down" }, game);
  }
});
test("no duel lasts much more than 60 s, whatever the players do", () => {
  for (const [game, [animal]] of Object.entries(GAMES)) for (const player of [nobody, WINNERS[game](animal)]) {
    const both = delay => { const paws = answersPaw(delay); return (duel, side) => { duel.name !== "paw" && duel.game === DUELS.paw ? paws(duel, side) : player(duel, side); }; };
    const { duel, result } = play({ game, animal, players: [both(0.3), both(0.4)] });
    if (game === "paw" && player === nobody) continue; // nobody ever touches: the mouse waits
    assert.ok(result, game);
    assert.ok(duel.elapsed < 72, `${game}: ${duel.elapsed}`);
  }
});

// ---------- Every surprise with every game that allows it ----------

test("every surprise with every game and animal that allow it ends with the right winner", () => {
  for (const [surprise, games] of Object.entries(SURPRISES)) for (const game of games) for (const animal of GAMES[game]) for (const best of [0, 1]) for (const floor of [FLOOR, BIG]) {
    const players = [0, 1].map(() => LOSERS[game]?.() ?? nobody);
    players[best] = WINNERS[game](animal);
    const { winner, events } = play({ game, animal, surprise, players, floor, first: game === "prove" ? best : 1 - best });
    // Two surprises can punish a good player: there, the duel only has to finish.
    if (["freeze", "sleepingCat"].includes(surprise)) assert.ok(winner === 0 || winner === 1, `${surprise} ${game} ${animal}`);
    else assert.equal(winner, best, `${surprise} ${game} ${animal} ${best}`);
    if (surprise === "swap") assert.equal(events.filter(e => e.name === "swap").length, 1, game);
  }
});
test("change sides: the scores follow the players, and nothing happens for 5 s", () => {
  const { events, duel, winner } = play({ animal: "bear", game: "mouse", surprise: "swap", players: [catches(1), nobody] });
  const swap = events.find(e => e.name === "swap"), back = events.find(e => e.name === "back");
  assert.ok(Math.abs(back.time - swap.time - 5) < 0.05);
  assert.ok(!events.some(e => e.name === "mouseCame" && e.time > swap.time && e.time < back.time));
  assert.equal(winner, 0);
  assert.deepEqual(duel.sides.map(s => s.player), [1, 0]);
  assert.equal(duel.result.winner, 1);
});
test("new animal: another animal at half time, 4 s to change", () => {
  const { events, duel } = play({ animal: "crocodile", game: "mouse", surprise: "newAnimal", players: [catches(1), nobody] });
  const change = events.find(e => e.name === "newAnimal"), back = events.find(e => e.name === "back");
  assert.ok(["hen", "bear"].includes(change.data) && duel.animal === change.data);
  assert.ok(Math.abs(change.time - 15) < 0.1 && Math.abs(back.time - change.time - 4) < 0.05);
});
test("freeze: twice, and a touch in the next 2 s takes a point away", () => {
  const touches = (duel, side) => { if (duel.time < duel.frozenUntil && !duel.moved) { duel.moved = true; duel.touch(side, { x: 1, y: 200 }); } };
  const { count, duel } = play({ animal: "bear", game: "mouse", surprise: "freeze", players: [touches, nobody] });
  assert.equal(count("freeze"), 2);
  assert.equal(duel.sides[0].score, -1);
  const land = play({ animal: "bear", game: "land", surprise: "freeze", players: [touches, nobody] });
  assert.deepEqual(land.duel.sides.map(s => s.score), [5, 7]);
});
test("the sleeping cat: a third of the screen, the same for both sides; touching him costs a point, except in Echo", () => {
  for (const floor of [FLOOR, BIG]) {
    const { long, wide } = catSize(floor);
    assert.ok(Math.abs(Math.PI * long * wide / (2 * floor.width * floor.height) - 1 / 3) < 0.05);
  }
  const pokes = every(5), poker = (duel, side) => { const t = duel.touch; duel.touch = (s, _) => t(s, { x: 160, y: 20 }); pokes(duel, side); duel.touch = t; };
  const { duel, count } = play({ animal: "bear", game: "mouse", surprise: "sleepingCat", players: [poker, nobody] });
  assert.ok(duel.sides[0].score < 0 && count("catTouched") === -duel.sides[0].score);
  const echo = play({ animal: "bear", game: "echo", surprise: "sleepingCat", players: [repeats(), repeats(3)] });
  assert.deepEqual(echo.result, { winner: 0, why: "mistake" });
});
test("Starfish changes arm and Flamingo changes leg at half time, once", () => {
  for (const [animal, limb] of [["starfish", "arm"], ["flamingo", "leg"]]) for (const game of Object.keys(GAMES).filter(g => GAMES[g].includes(animal))) {
    const good = WINNERS[game](animal), lazy = game === "echo" ? repeats(6) : game === "stay" ? follows(30) : LOSERS[game]?.() ?? nobody;
    const { events } = play({ animal, game, players: [good, lazy] });
    const changes = events.filter(e => e.name === "otherLimb");
    assert.equal(changes.length, 1, `${animal} ${game}`);
    assert.equal(changes[0].data, limb);
  }
  assert.ok(!play({ animal: "bear", game: "mouse", players: [catches(1), nobody] }).events.some(e => e.name === "otherLimb"));
});

// ---------- The rules of a match ----------

test("no card ever shows an animal that is off for one of the two, even with three animals off", () => {
  const animals = Object.keys(ANIMALS);
  for (let i = 0; i < 300; i++) {
    const player = shift => ({ rating: {}, strength: Object.fromEntries(animals.map((a, j) => [a, (j * 5 + shift) % 9 < 3 ? "off" : STRENGTHS[1 + (i + j) % 3]])) });
    const players = [player(i), player(i * 7 + 2)], history = [];
    for (let n = 0; n < 8; n++) {
      const cards = dealCards(players, history, "crazy");
      assert.ok(cards.length >= 1);
      for (const c of cards) {
        for (const p of players) assert.notEqual(p.strength[c.animal], "off");
        assert.ok(GAMES[c.game].includes(c.animal) && (!c.surprise || SURPRISES[c.surprise].includes(c.game)));
      }
      history.push(cards[0]);
    }
  }
});
test("the points of a match: 2 for every fifth duel, 3 for the final", () => {
  assert.deepEqual(Array.from({ length: 11 }, (_, i) => valueOf(i + 1, 11)), [1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 3]);
});
test("every game has the same shape and is allowed by game.js", () => {
  assert.deepEqual(Object.keys(GAMES).sort(), Object.keys(DUELS).filter(g => g !== "zoo").sort());
  for (const [name, game] of Object.entries(DUELS)) for (const part of ["start", "tick", "touch"]) assert.equal(typeof game[part], "function", `${name}.${part}`);
});
test("territory: while nobody has everything, both players always have a tile to touch", () => {
  for (let seed = 1; seed < 400; seed++) for (const surprise of [null, ...Object.keys(SURPRISES).filter(s => SURPRISES[s].includes("land"))]) for (const help of [[0, 0], [0.5, 0], [0, 1]]) {
    const sloppy = pace => { let next = 1; return (duel, side) => {
      if (duel.elapsed < next) return;
      next = duel.elapsed + pace;
      const mine = duel.tiles.filter(o => o === duel.sides[side].player).length, home = duel.tiles.slice(side * 6, side * 6 + 6);
      if (mine < 12) assert.ok(home.some(o => o !== duel.sides[side].player) , `seed ${seed} ${surprise} ${help}: side ${side} has ${mine} tiles and nothing to touch`);
      duel.touch(side, center(duel.floor, DUELS.land.cells, duel.rng() < 0.2 ? Math.floor(duel.rng() * 6) : Math.max(0, home.findIndex(o => o !== duel.sides[side].player))));
    }; };
    const { result } = play({ animal: "bear", game: "land", surprise, help, seed, players: [sloppy(0.3 + seed % 5 / 10), sloppy(0.5)] });
    assert.ok(result);
  }
});
test("territory: a player who keeps all 12 tiles for 3 seconds wins at once", () => {
  const { result, duel } = play({ animal: "bear", game: "land", players: [takesTiles(0.5), nobody] });
  assert.deepEqual(result, { winner: 0, why: "points" });
  assert.ok(duel.time < 8 && duel.sides[0].score === 12, `${duel.time}`);
});
test("the sleeping cat never comes in Territory, where he would hide whole tiles", () => {
  assert.ok(!SURPRISES.sleepingCat.includes("land"));
});
test("the screen changes size in the middle of a duel: everything stays under the finger", () => {
  const small = { ...FLOOR, height: 240, board: { ...FLOOR.board, height: 150 }, busy: [] };
  for (const game of ["mouse", "toy", "hot", "stay", "land", "echo"]) {
    const duel = createDuel({ animal: "bear", game, floor: FLOOR, sides: [{ help: 0 }, { help: 0 }] }).begin();
    for (let i = 0; i < 90; i++) duel.tick(STEP);
    const before = structuredClone({ mice: duel.mice, runner: duel.runner, spots: duel.spots });
    duel.resize(small);
    assert.equal(duel.floor, small);
    if (before.mice?.[0]) assert.ok(Math.abs(duel.mice[0].y - before.mice[0].y * 240 / 284) < 0.01);
    if (before.runner) assert.ok(Math.abs(duel.runner.to.y - before.runner.to.y * 240 / 284) < 0.01);
    if (before.spots) assert.ok(Math.abs(duel.spots[1].y - before.spots[1].y * 240 / 284) < 0.01);
  }
});
test("the place under a finger on a board", () => {
  const { board } = FLOOR, cells = DUELS.land.cells;
  for (let i = 0; i < 6; i++) assert.equal(cellAt(board, cells, center(FLOOR, cells, i)), i);
  assert.equal(cellAt(board, cells, { x: 10, y: 100 }), -1);
});
test("the hidden help goes to the weaker player", () => {
  const a = { rating: {} }, b = { rating: {} };
  for (let i = 0; i < 3; i++) learn(a, b, "frog");
  assert.ok(edge(a, b, "frog") > 0 && edge(b, a, "frog") < 0);
});

test("a surprise never contradicts the animal of its card", () => {
  const strength = Object.fromEntries(Object.keys(ANIMALS).map(a => [a, "normal"])), two = [{ strength, rating: {} }, { strength, rating: {} }];
  for (let i = 0; i < 5000; i++) for (const { animal, surprise } of dealCards(two, [], "crazy")) {
    if (animal === "starfish") assert.ok(!["swap", "weakHand"].includes(surprise), "the Starfish changes arm at half time");
    if (animal === "flamingo") assert.notEqual(surprise, "swap", "the Flamingo changes leg at half time");
  }
});
