// game.js: which duel, how many points, and the help for the weaker player. No page code.
export const STRENGTHS = ["off", "easy", "normal", "beast"];

// body: the same part of the body never works twice in a row when it can be avoided.
export const ANIMALS = {
  crocodile: { body: "belly", type: "hold" }, starfish: { body: "belly", type: "hold" },
  bear: { body: "arms", type: "hold" },       hen: { body: "legs", type: "hold" },
  seal: { body: "arms", type: "move" },       frog: { body: "legs", type: "move" },
  flamingo: { body: "legs", type: "move" },   turtle: { body: "belly", type: "move" },
  cheetah: { body: "run", type: "move" },
};
const HOLD = ["crocodile", "starfish", "bear", "hen"];
const MOVE = ["seal", "frog", "flamingo", "turtle", "cheetah"];

export const GAMES = {
  mouse: HOLD, toy: HOLD, hot: HOLD, land: HOLD, echo: HOLD, stay: HOLD,
  paw: [...HOLD, "flamingo", "turtle"], race: MOVE,
  tug: ["seal", "frog", "flamingo", "turtle"], clock: MOVE, prove: ["seal", "frog", "turtle"],
};
export const SURPRISES = {
  weakHand: Object.keys(GAMES), serious: Object.keys(GAMES), swap: ["mouse", "toy", "hot", "land", "race", "tug"],
  sleepingCat: ["mouse", "toy", "hot", "echo"], dark: ["paw", "race", "tug"],
  newAnimal: ["mouse", "toy", "hot", "land"], freeze: ["race", "tug", "land", "mouse"],
};
// At half time the Starfish changes arm and the Flamingo changes leg: nobody can also run around the phone, or keep the same hand.
const DOES_NOT_FIT = { starfish: ["swap", "weakHand"], flamingo: ["swap"] };
export const CRAZINESS = { calm: 0.2, funny: 0.5, crazy: 0.85 };

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const canDo = (animal, players) => players.every(p => p.strength[animal] !== "off");

export const allDuels = players => Object.entries(GAMES).flatMap(([game, animals]) =>
  animals.filter(a => canDo(a, players)).map(animal => ({ animal, game })));

// Three cards with different animals, and different games when possible. `history` is the list of duels already played.
export function dealCards(players, history, craziness, rng = Math.random) {
  const last = history.at(-1), cards = [];
  let pool = allDuels(players);
  const fresh = pool.filter(d => !last || ANIMALS[d.animal].body !== ANIMALS[last.animal].body);
  if (new Set(fresh.map(d => d.animal)).size >= 2) pool = fresh;
  const played = d => history.filter(h => h.animal === d.animal).length + 2 * history.filter(h => h.game === d.game).length;
  while (cards.length < 3 && pool.length) {
    const animal = pick([...new Set(pool.map(d => d.animal))], rng);
    const options = pool.filter(d => d.animal === animal);
    const least = Math.min(...options.map(played));
    const card = pick(options.filter(d => played(d) === least), rng);
    const surprises = Object.keys(SURPRISES).filter(s => SURPRISES[s].includes(card.game) && !DOES_NOT_FIT[card.animal]?.includes(s));
    cards.push({ ...card, surprise: rng() < CRAZINESS[craziness] ? pick(surprises, rng) : null });
    pool = pool.filter(d => d.animal !== animal);
    const otherGames = pool.filter(d => !cards.some(c => c.game === d.game));
    if (otherGames.length) pool = otherGames;
  }
  return cards;
}

// Every fifth duel gives 2 points, the final gives 3, the others 1.
export const valueOf = (number, total) => number === total ? 3 : number % 5 === 0 ? 2 : 1;

// The hidden rating learns who is stronger with each animal. `edge` goes from -1 (weaker) to 1 (stronger).
export const edge = (player, other, animal) =>
  Math.max(-1, Math.min(1, ((player.rating[animal] ?? 0) - (other.rating[animal] ?? 0)) / 2));

export function learn(winner, loser, animal) {
  for (const name of Object.keys(ANIMALS)) {
    const step = name === animal ? 0.2 : 0.06;
    winner.rating[name] = (winner.rating[name] ?? 0) + step;
    loser.rating[name] = (loser.rating[name] ?? 0) - step;
  }
}

// An animal grows with every duel: +1, and +1 more for a win. Level 2 needs 3 points, level 10 needs 99.
export const level = xp => Math.min(10, Math.floor(Math.sqrt(xp + 1)));

// Secret missions, about one chance in two each. They read one player's duels in order: { won, animal, surprise }.
const mostly = test => list => {
  const those = list.filter(test);
  return those.length > 0 && those.filter(d => d.won).length > those.length / 2;
};
export const MISSIONS = {
  legs: mostly(d => ANIMALS[d.animal].body === "legs"),
  belly: mostly(d => ANIMALS[d.animal].body === "belly"),
  still: mostly(d => ANIMALS[d.animal].type === "hold"),
  moving: mostly(d => ANIMALS[d.animal].type === "move"),
  surprised: mostly(d => d.surprise),
  loseFirst: list => list.length > 0 && !list[0].won,
  winLast: list => list.length > 0 && list.at(-1).won,
  threeInARow: list => list.some((d, i) => i > 1 && d.won && list[i - 1].won && list[i - 2].won),
};
