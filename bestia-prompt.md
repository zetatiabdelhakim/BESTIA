# Build BESTIA: a luxury sport duel for one phone

Build BESTIA ("beast" in Italian), a sport game played around one phone. The phone lies on the floor between two players, face to face. Each duel turns them into an animal and gives them a game to win by touching their side of the screen. A lazy cat is the referee.

Tagline: **"Who is the beast?"** / **« Qui est la bête ? »** / **«من الوحش؟»**

It is **always one against one**, for couples, friends, brothers or sisters. The app remembers up to 12 people in the house and saves everybody's progress. Never write or draw anything that says who the players are to each other.

The first version must contain all 9 animals, 11 games and 7 surprises, in **English, French and Arabic**. The rules are finished, so don't change them. The look must be simple, luxurious and **alive**.

## How to work

This folder is empty. Create everything from zero, using only this document.

1. Use the `frontend-design` skill for all visual work.
2. Look for an installed skill about game feel or premium game design. If there is none, create a short one at `.claude/skills/luxury-game-feel/SKILL.md` from "Name and logo", "The cat", "Look and feel" and "Made for a phone on the floor", then follow it. Also create `.claude/skills/moving-figures/SKILL.md` from "The moving figures", and open it every time you draw or change a body.
3. **Checkpoint 1:** Home with the choice of the two players, the House with four saved players, and two complete duels: *Frog + Race* and *Crocodile + Catch the mouse*, with the real look, animation, sound and voice. Also show me `figures.html` with the Frog and the Crocodile in their three strengths. I'll test them on the floor with a real person. Wait for my OK.
4. **Checkpoint 2:** a full match for two players, with every animal, game, surprise and the Zoo, in the three languages. Wait for my OK.
5. **Checkpoint 3:** missions, forfeits, the belt, the growing animals, the history between two players and everything that is saved. Then the last polish.
6. Make small decisions yourself. Ask me only if something would change the rules or the screens.

## Technical limits

- Only HTML, CSS and vanilla JavaScript (ES modules). No framework, library, build step or backend.
- Lean code that a human can easily read: small functions, clear names, no features I didn't ask for.
- Files: `index.html`, `style.css`, `game.js` (given below), `duels.js` (one small object per game, all with the same shape), `figures.js` and `figures.html` (the moving bodies and their test page), `touch.js`, `sound.js`, `app.js`, `data/en.json`, `data/fr.json`, `data/ar.json`, plus the manifest, icons and service worker.
- Installable on the home screen, full screen and playable offline, including fonts and data.
- Save the players, their progress and the settings in `localStorage`. The game must still work if storage is unavailable.

## The players and the House

The app remembers everyone who plays in this house, so nobody types a name twice and nobody loses their progress.

**Choosing the two players happens on Home, and it is a pleasure to use:**
- The two players of tonight stand face to face, as two large engraved seals, with the cat between them. The app remembers the last two.
- Touch a seal and the House opens from below: all saved players as smaller seals on dark velvet. Touch one, and it slides into its place with weight, while the old one goes back. Choosing the person who is already on the other side simply swaps the two.
- Under the two seals, one quiet line tells their story: "Atlas 5 – 3 Dune". For a first meeting, the cat says: "Never met. Good luck to the floor."

**The House** is a list of up to 12 players. It is also open from Settings.
- Each player has a **name, an avatar, a color and a strength**. Adding one takes less than 15 seconds: touch the empty seal with a +. On the first visit, Home shows two empty seals.
- Avatars: 12 noble animal heads drawn as thin-line SVGs, one family, like engraved seals: lion, wolf, eagle, fox, owl, panther, bull, horse, gazelle, falcon, shark, snake. Each avatar belongs to one player only. The cat is not available: "The cat doesn't play."
- Colors: 8 deep, muted tones that stay different from each other on a dark background: ivory, brass, coral, emerald, sapphire, turquoise, plum and olive. If two players with the same color meet, the second one plays in ivory (or in brass, if both are ivory).
- Strength: **Easy, Normal or Beast**, chosen once. Under "Adjust", each of the 9 animals can also be set alone to Off, Easy, Normal or Beast. A player can turn off 3 animals at most, so two players always have at least 3 in common.
- Hold a seal to open the player's page: matches won, times they won the belt, their 9 animals with their levels, and their results against each other player. Here people also change the player or remove them, with a confirmation.

**Everything is saved for each player**, right after every duel: levels, strengths, matches won, belts, hidden ratings and the results of every pair. Closing the app never loses a finished duel. Ask the browser to keep the data with `navigator.storage.persist()` where it exists.

```js
// one player
{ id: "p1", name: "Atlas", avatar: "lion", color: "emerald", wins: 0, belts: 0,
  strength: { crocodile: "normal", starfish: "easy", seal: "off", … }, // the 9 animals
  rating: {}, // hidden, for fairness
  xp: {} }    // visible, the animals that grow
// the house
{ players: […], tonight: ["p1", "p2"], belt: "p1", results: { "p1|p2": { p1: 5, p2: 3 } } }
```

## The match

1. **Secret missions.** Each player gets one mission. "Look away!" says the cat, and the player holds a button to read it. A mission done gives 1 point, counted after the final.
2. **The choice.** Three cards appear: an animal, a game and sometimes a surprise. The loser of the last duel chooses. For the first duel, the cat decides who chooses.
3. **Get ready.** The voice says the animal and the game. A small moving figure shows the position, once for each player if their strengths are different. Both players put a finger on their side and take the position. When both are touching, the cat counts 3, 2, 1.
4. **The duel.** 20 to 60 seconds.
5. **The verdict.** Who won, why, one line from the cat, the points.
6. **REVENGE.** For 6 seconds, the loser may press Revenge. The same duel starts again after 15 seconds, for 2 points. Each player has one Revenge per match. It can't be used on a Revenge or on the final, and it is an extra duel: it doesn't change the numbering.
7. **Rest.** A calm countdown. Both can skip it by touching together.
8. **The final is the Zoo.** Both play *Catch the mouse* while the animal changes every 10 seconds, in the order Bear, Hen, Crocodile, Starfish, then again. During a change there are 4 seconds without a mouse. Each player has 5 lives and loses one for each missed mouse. The mouse stays a little less time after each change. The last one with lives wins. An animal that is off for one player is skipped for both.
9. **The end.** The missions are shown one by one, then the winner is announced. If the match is equal, one last *First paw* decides. There is **only one belt in the House**: the first winner takes it, and wears it on their avatar. To take it, you must beat the person who wears it. A match between two other players doesn't move the belt. If its holder is removed from the House, the next winner takes it.
10. **The loser pays** (can be turned off in Settings): the winner picks 1 of 3 forfeit cards.

Length: 7, 11 or 15 duels, final included. Every fifth duel gives 2 points, the final gives 3, the others 1.

Use this tested code as `game.js`. Don't rewrite its logic:

```js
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
  weakHand: Object.keys(GAMES), noise: Object.keys(GAMES), swap: ["mouse", "toy", "hot", "land", "race", "tug"],
  sleepingCat: ["mouse", "toy", "hot", "land", "echo"], dark: ["paw", "race", "tug"],
  newAnimal: ["mouse", "toy", "hot", "land"], freeze: ["race", "tug", "land", "mouse"],
};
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
    const surprises = Object.keys(SURPRISES).filter(s => SURPRISES[s].includes(card.game));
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
```

- Call `learn(winner, loser, animal)` and add xp (+1 for each player, +1 more for the winner) after every duel, except the Zoo.
- `rating` is a secret of the app. Say openly on the Rules page that the cat helps the weaker player a little, but never show a number.
- When an animal reaches level 5 in Easy or Normal, the cat proposes the next strength: "Your Frog is too good for this. Shall we make it harder?" with Yes and Not now.
- `dealCards` can return only 2 cards if many animals are off. Show those 2.
- For missions, the list of a player contains their normal duels and Revenges, not the final.

## The 9 animals

Each animal is a real exercise in three strengths. In one duel, each player does the version of their own strength.

**Animals that stay (one hand stays on the floor and the other one plays; for the Hen, one hand plays):**

| Animal | Easy | Normal | Beast |
|---|---|---|---|
| Crocodile (plank) | On the knees | Full plank | One foot in the air |
| Starfish (side plank) | Lower knee on the floor | Full side plank | Upper leg in the air |
| Bear (hands and feet) | Knees on the floor | Knees just above the floor | One foot in the air |
| Hen (stay low) | One knee on the floor | Low squat | Low squat on the toes |

**Animals that move (each complete movement ends with one touch on your side):**

| Animal | Easy | Normal | Beast | Shortest time between 2 touches |
|---|---|---|---|---|
| Frog (squat) | Half squat, then touch | Full squat | Jump after each touch | 0.9 s |
| Seal (push-up) | On the knees | Full | Stop one second halfway down | 1.1 s |
| Flamingo (one leg) | The other toe may touch the floor | One leg | Eyes closed between touches | 1.3 s |
| Turtle (sit up from the back) | Start sitting, leaning back | Lie on the back | On the back, arms crossed | 2.5 s |
| Cheetah (touch the wall and come back) | Walk fast | Run | Come back like a Bear | 4 s |

- A touch that comes too early doesn't count. The cat opens one eye: "That was half a frog."
- After half of a *Starfish* duel, players change arm. After half of a *Flamingo* duel, they change leg. The voice says it.
- **The phone sees touches, not knees.** So each side has a small **Down** button. Whoever leaves the position presses it for 0.4 s and loses the duel (in the Zoo: loses one life and continues). The cat trusts everyone: "I saw it. I'm waiting for you to say it."

## The 11 games

All touches are read on your own half of the screen, because the phone can't know whose finger it is. `help` below is `edge(player, other, animal)` of the stronger player, from 0 to 1. Only the stronger player's game becomes harder.

| id | Game | How to win | Help for the weaker player |
|---|---|---|---|
| `mouse` | **Catch the mouse** | 30 s. A mouse appears at the same moment on both sides, in different places, and stays 1.2 s, then less and less, down to 0.75 s. Most mice wins. | The stronger player's mouse leaves 25% × help earlier |
| `toy` | **The fake mouse** | 30 s. Real mice give 1. A clockwork mouse, with a key on its back, takes 1 away. | Same as above |
| `hot` | **Hot mouse** | The mouse runs from one side to the other. Touch it on your side to send it back, faster each time. Missing it gives a point to the other. First to 3. | It runs 25% × help faster toward the stronger player |
| `land` | **Territory** | 30 s. 12 large tiles, 6 in each color. Touching a tile gives it the other color, so touch the enemy tiles and not yours. Most tiles wins. | The weaker player starts with 7 tiles if help > 0.3, or 8 if help > 0.7 |
| `echo` | **Echo** | Each side has 4 large pads with 4 notes. Repeat the sequence, then add one note. The other does the same. The first mistake, or 4 s without a touch, loses. | None |
| `stay` | **Don't let go** | Keep one finger on a spot that moves slowly, then faster after 25 s. The first one who lifts it for more than 0.2 s, or leaves the spot, loses. The cat tries to distract you: "Is your nose itching?" | The stronger player's spot starts moving faster 10 s × help earlier |
| `paw` | **First paw** | The cat says "Not yet… not yet…", then a mouse appears in the middle after 2 to 6 s. First hand on their own side gets the point. Touching too early gives it to the other. First to 3. | The stronger player must be 0.12 s × help faster |
| `race` | **Race** | First to finish the movements: Frog 16, Seal 10, Flamingo 12, Turtle 8, Cheetah 6. In Easy, 25% fewer. In Beast, 15% fewer. Always round to a whole number. | The stronger player does 30% × help more, rounded |
| `tug` | **Tug of war** | Each movement pulls a rope one step. 6 steps ahead wins, or whoever is ahead after 45 s. | Every step of the stronger player is worth 1 − 0.25 × help |
| `clock` | **Clock in your head** | The cat gives a time between 15 and 28 s, then hides the clock. Keep moving, and hold your finger 0.6 s when you think it is time. The closest wins. At least 5 Frogs, 3 Seals, 4 Flamingos, 2 Turtles or 2 Cheetahs, or you lose. | None |
| `prove` | **Prove it!** | "I can do 6 in 30 seconds." The other says +1, +2 or **Prove it!** The last one who made an offer must do it. Success wins, failure loses. The loser of the last duel starts, at 4 (Turtle: 2). After 6 s without an answer, it is Prove it. | None |

- **Small ties are never boring:** after 30 or 45 seconds with equal points, the next point wins.
- A duel never lasts more than 60 s. If it isn't finished, one *First paw* point decides.
- Each side shows its own score upside up for its own player. During a duel, no text needs to be read: only shapes, colors, sound and voice.

## The 7 surprises

| id | Surprise | What happens |
|---|---|---|
| `weakHand` | **The other hand** | Play with your weaker hand. |
| `noise` | **Make the noise** | Make your animal's noise with every touch. It isn't judged, but the cat gives each player a completely random mark out of 10. |
| `swap` | **Change sides** | At half time, players have 5 s to run around the phone. The two sides swap with their scores. |
| `sleepingCat` | **The cat is tired** | The cat lies down over a third of the screen, on both sides equally, and turns over slowly. Touching the cat takes 1 point away (in Echo, it only makes him growl). |
| `dark` | **Lights out** | The screen is black. Only sounds tell you what happens. Never offer it when the sound is off. |
| `newAnimal` | **New animal!** | At half time, the cat calls another animal that stays, allowed for both. 4 s to change. |
| `freeze` | **Freeze!** | The cat shouts it twice in the duel. A touch in the next 2 s takes 1 point away. |

## The Rules page

A full page, opened from Home and from Pause. At the top, a small looping scene shows two figures, the phone between them and the cat, so people understand without reading. Under it, the eight rules, one idea per line, then the 9 animals: touching one shows its movement in the three strengths.

| | English | French | Arabic |
|---|---|---|---|
| 1 | Put the phone on the floor, between two players, face to face. | Posez le téléphone par terre, entre deux joueurs, face à face. | ضعوا الهاتف على الأرض بين لاعبَين متقابلَين. |
| 2 | A card gives you an animal to imitate and a game to win. | Une carte vous donne un animal à imiter et un jeu à gagner. | تعطيكم البطاقة حيوانًا تقلّدونه ولعبة تربحونها. |
| 3 | Lose a duel, and you choose the next card. | Vous perdez un duel ? Vous choisissez la carte suivante. | من يخسر مواجهة يختر البطاقة التالية. |
| 4 | If you leave your animal, press Down. You lose the duel. | Si vous quittez votre animal, appuyez sur « À terre ». Vous perdez le duel. | إذا تركتم وضعية الحيوان فاضغطوا «سقوط»، وتخسرون المواجهة. |
| 5 | Once per match, ask for REVENGE: the same duel again, for 2 points. | Une fois par match, demandez la REVANCHE : le même duel, pour 2 points. | مرة واحدة في المباراة، اطلبوا «الثأر»: المواجهة نفسها مقابل نقطتين. |
| 6 | Everyone has a secret mission. It is worth 1 point. | Chacun a une mission secrète. Elle vaut 1 point. | لكل لاعب مهمة سرية تساوي نقطة واحدة. |
| 7 | The final is the Zoo: the animal changes every 10 seconds. | La finale, c'est le Zoo : l'animal change toutes les 10 secondes. | النهائي هو «حديقة الحيوان»: يتغيّر الحيوان كل 10 ثوانٍ. |
| 8 | Clear the floor. Stop if something hurts. The cat won't help you. | Dégagez le sol. Arrêtez si vous avez mal. Le chat ne vous aidera pas. | أخلوا المكان حولكم، وتوقفوا إذا شعرتم بألم. القط لن يساعدكم. |

## Screens

**1. Home**
- The BESTIA wordmark, the tagline, the two players face to face with their history (see "The players and the House"), the cat asleep on a thin line between them, the length (7, 11 or 15) and one clear **Play** button. The cat opens one eye when someone touches him, then goes back to sleep.
- The belt is visible on the seal of the person who has it.
- Small links to Rules and Settings.
- A footer that is always visible on this screen: **"Made by Abdelhakim Zetati"** (French: **« Créé par Abdelhakim Zetati »**, Arabic: **«من إنجاز Abdelhakim Zetati»**) with an elegant, thin gray infinity sign (∞), drawn as an SVG. A slow light may travel along its line.

**2. The House** and **3. A player's page:** as described in "The players and the House".

**4. Mission, 5. Cards, 6. Get ready, 7. Duel, 8. Verdict and rest, 9. Result:** as described in "The match".
- Cards and Verdict are read by two people face to face. Everything that one player must read is turned toward that player.
- During a duel: only the two halves, the two scores, the two small Down buttons, a thin line in the middle with **the cat's two eyes on it**, looking at whoever plays, and a small Pause button at the side that needs a 0.5 s press.
- The result shows the winner, both scores, the belt, the new history of the pair, the animals that grew tonight, and one funny fact from the match, such as "Atlas pressed Down 4 times. Honest, at least." Then a large Play again and a small Home.

**10. Rules** and **11. Settings:**
- The House, to add, change or remove players.
- Language, craziness (Calm, Funny, Crazy: `CRAZINESS` in the code), rest (short 20 s, normal 40 s, long 60 s), forfeits on or off, voice, sound, and vibration where the phone supports it.
- **Quiet for the neighbors:** the Cheetah is off for everyone, and the Beast version of the Frog has no jump.
- Delete everything, with two confirmations, because it erases the progress of the whole House.
- Defaults: Funny, normal rest, forfeits on, voice and sound on. A match is then about 15, 21 or 27 minutes. Show the estimate next to the length, calculated from the real settings.

## Made for a phone on the floor

This is not a normal app. People are 50 cm to 2 m away, moving, shaking and laughing. Test it in that situation.

- Upright, for 375 × 667 first, then 320 × 568, 430 × 932 and tablets (768 × 1024, 1024 × 1366). A tablet is even better, so use its space.
- The top half is turned around, so each player sees their own side correctly. Targets are at least 72 px on a phone, bigger when possible, and never closer than 40 px to the edges.
- Several fingers of both players work at the same time. A finger belongs to the side where it landed. React on `pointerdown`, never on click. A hand or an arm resting on the screen must not block anything: only new touches count.
- During a duel, nothing can zoom, scroll, select text, open a menu or leave the game: `position: fixed`, `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none`, `overscroll-behavior: none`, and `preventDefault` on `touchstart`, `touchmove` and `gesturestart` with `{ passive: false }`.
- **The voice** calls the animals, the changes and the countdown, because nobody can read while doing a plank. Use the Web Speech API when a voice exists for the language, and unlock it with the first touch. Without a voice, use a clear sound for each call and very large words on both sides.
- Keep the screen awake with the Wake Lock API where it exists. Pause automatically when the page is hidden.
- Before the first match of the evening: "Put me on something that doesn't slip. Clear 2 meters around me."
- **On a computer,** Home, the House, Rules and Settings must be beautiful and complete, with keyboard and mouse. A computer can't lie on the floor, so Play explains in one sentence, with the cat, that the match needs a phone or a tablet. On a touch laptop, Play works. Check 1366 × 768 and 1920 × 1080.

## Languages

- **Every** visible or spoken text comes from `data/en.json`, `data/fr.json` and `data/ar.json`, which have the same structure. No text is written in the code.
- The language is changed **only in Settings**, immediately and without losing the match. First visit: use the browser's language if it is French or Arabic, otherwise English.
- **Never guess if a player is a man or a woman, in any language.** Use names, and sentences that work for everyone. In Arabic, use nouns, the plural or the dual instead of a singular verb in the masculine.
- In French, use correct accents and œ, and a non-breaking space before ? ! : ;.
- Only Arabic changes the reading direction: `lang="ar" dir="rtl"`. English and French use `dir="ltr"`. Use CSS logical properties everywhere. The logo, numbers, the two halves of a duel and the ∞ sign never turn or mirror.
- Put `<bdi>` around every name or number inside a sentence. Use the digits 0 to 9 in all languages, and Arabic punctuation: ، ؛ ؟
- Simple Modern Standard Arabic. **No Moroccan Arabic (Darija) and no Tamazight words.** Correct hamzas, dual forms and agreement matter: I teach Arabic grammar, and I will notice.
- Bundle one beautiful Arabic typeface that matches the Latin one. Never use letter-spacing, fake bold or fake italic on Arabic.
- The wordmark stays **BESTIA**. In Arabic, show **بِسْتِيا** under it.

| id | English | French | Arabic |
|---|---|---|---|
| crocodile | Crocodile | Crocodile | التمساح |
| starfish | Starfish | Étoile de mer | نجمة البحر |
| bear | Bear | Ours | الدب |
| hen | Hen | Poule | الدجاجة |
| frog | Frog | Grenouille | الضفدع |
| seal | Seal | Phoque | الفقمة |
| flamingo | Flamingo | Flamant rose | الفلامنغو |
| turtle | Turtle | Tortue | السلحفاة |
| cheetah | Cheetah | Guépard | الفهد |
| mouse | Catch the mouse | Attrape la souris | صيد الفأر |
| toy | The fake mouse | La fausse souris | الفأر المزيّف |
| hot | Hot mouse | La souris brûlante | الفأر الساخن |
| land | Territory | Territoire | الأرض لمن؟ |
| echo | Echo | Écho | الصدى |
| stay | Don't let go | Ne lâche pas | الإصبع الثابت |
| paw | First paw | Première patte | أول مخلب |
| race | Race | Course | السباق |
| tug | Tug of war | Tir à la corde | شد الحبل |
| clock | Clock in your head | L'horloge dans la tête | الساعة الخفية |
| prove | Prove it! | Prouve-le ! | القول والفعل |
| weakHand | The other hand | L'autre main | اليد الأخرى |
| noise | Make the noise | Fais le cri | صوت الحيوان |
| swap | Change sides | Changez de côté | تبادُل الأماكن |
| sleepingCat | The cat is tired | Le chat est fatigué | القط متعب |
| dark | Lights out | Dans le noir | في الظلام |
| newAnimal | New animal! | Nouvel animal ! | حيوان جديد! |
| freeze | Freeze! | Plus un geste ! | لا حركة! |

**Missions:**

| id | English | French | Arabic |
|---|---|---|---|
| legs | Win most of your duels as a Hen, Frog or Flamingo | Gagner la plupart de ses duels en Poule, Grenouille ou Flamant rose | الفوز في أغلب المواجهات بالدجاجة والضفدع والفلامنغو |
| belly | Win most of your duels as a Crocodile, Starfish or Turtle | Gagner la plupart de ses duels en Crocodile, Étoile de mer ou Tortue | الفوز في أغلب المواجهات بالتمساح ونجمة البحر والسلحفاة |
| still | Win most of your duels with animals that stay | Gagner la plupart de ses duels avec les animaux immobiles | الفوز في أغلب المواجهات بالحيوانات الثابتة |
| moving | Win most of your duels with animals that move | Gagner la plupart de ses duels avec les animaux qui bougent | الفوز في أغلب المواجهات بالحيوانات المتحركة |
| surprised | Win most of your duels with a surprise | Gagner la plupart de ses duels avec une surprise | الفوز في أغلب المواجهات التي فيها مفاجأة |
| loseFirst | Lose your first duel. Nobody must notice. | Perdre son premier duel. Personne ne doit s'en rendre compte. | خسارة المواجهة الأولى دون أن يلاحظ أحد |
| winLast | Win your last duel before the final | Gagner son dernier duel avant la finale | الفوز في آخر مواجهة قبل النهائي |
| threeInARow | Win three duels in a row | Gagner trois duels de suite | الفوز في ثلاث مواجهات متتالية |

**Forfeits.** Write 24 in each language. They are kind, free, funny for everyone and take less than 10 minutes, except the "for an hour" ones. Never humiliating, no touching, no alcohol, no money, nothing that supposes a couple or a family. Examples:

| English | French | Arabic |
|---|---|---|
| Make the tea for everyone | Préparer le thé pour tout le monde | إعداد الشاي للجميع |
| Give three sincere compliments | Faire trois compliments sincères | قول ثلاث كلمات طيبة وصادقة |
| Call the winner "Your Majesty" for an hour | Dire « Votre Majesté » pendant une heure à la personne qui a gagné | مخاطبة الطرف الفائز بلقب «جلالتك» لمدة ساعة |
| Go to the kitchen and back like a Hen | Aller à la cuisine et revenir en Poule | الذهاب إلى المطبخ والعودة مثل الدجاجة |
| Tell the story of the match like a sports commentator | Raconter le match comme un commentateur sportif | رواية المباراة بأسلوب معلّق رياضي |
| Do the next dishes | Faire la prochaine vaisselle | غسل الأواني في المرة القادمة |

## Name and logo

The logo is the referee: a cat's head in one thin line, with two half-closed amber eyes that are not impressed. In the wordmark, the E is three scratches of his claws. Use these exact drawings. Don't redesign them.

`icon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" role="img" aria-label="BESTIA">
  <rect width="240" height="240" fill="#1A0F13"/>
  <path d="M58 190V74L92 100Q120 92 148 100L182 74V190" fill="none" stroke="#F2ECE0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M80 138h28a14 14 0 0 1-28 0z" fill="#E3AE45"/>
  <path d="M132 138h28a14 14 0 0 1-28 0z" fill="#E3AE45"/>
</svg>
```

`wordmark.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 372 80" role="img" aria-label="BESTIA">
  <g fill="none" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M8 8h20a15.500 15.500 0 0 1 0 31h-20zM8 39h24a16.500 16.500 0 0 1 0 33h-24z"/>
    <path d="M182 17C172 4 142 6 142 24C142 43 184 37 184 56C184 77 150 77 139 62"/>
    <path d="M210 8h46M233 8v64"/>
    <path d="M284 8v64"/>
    <path d="M312 72l25-64l25 64M321 50h32"/>
  </g>
  <g fill="#E3AE45">
    <path d="M72 11Q94 3 118 5Q94 13 72 11Z"/>
    <path d="M70 42Q92 34 114 36Q92 44 70 42Z"/>
    <path d="M72 74Q94 66 118 68Q94 76 72 74Z"/>
  </g>
</svg>
```

- Make the favicon and the app icons (180, 192 and 512 px PNG) from `icon.svg`. Keep the background square.
- When the app opens, a claw draws the three lines of the E in three quick scratches, then the two eyes open slowly, look at you, and half close again. Under 1.5 seconds, and skippable.

## The cat

He is the referee, he has never done any sport, and he is the reason people laugh. Keep exactly this style: one thin ivory line, two amber eyes, no mouth, no whiskers, no clothes.

`cat.svg`, with four of his moods:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 175">
  <rect width="1000" height="175" fill="#1A0F13"/>
  <g id="asleep" transform="translate(0 0)"><path d="M214 150C238 150 236 132 222 134" fill="none" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round"/><path d="M60 150C66 96 128 78 170 88C206 96 218 122 214 150" fill="#1A0F13" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(0 26)"><path d="M36 124V56L58 74Q78 69 98 74L120 56V124" fill="#1A0F13" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 98q7 5 14 0" fill="none" stroke="#E3AE45" stroke-width="3" stroke-linecap="round"/><path d="M88 98q7 5 14 0" fill="none" stroke="#E3AE45" stroke-width="3" stroke-linecap="round"/></g><path d="M36 150h178" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round"/></g>
  <g id="bored" transform="translate(250 0)"><path d="M214 150C240 148 236 116 224 108" fill="none" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round"/><path d="M60 150C66 96 128 78 170 88C206 96 218 122 214 150" fill="#1A0F13" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(0 10)"><path d="M36 140V56L58 74Q78 69 98 74L120 56V140" fill="#1A0F13" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 98h18a9 9 0 0 1-18 0z" fill="#E3AE45"/><path d="M86 98h18a9 9 0 0 1-18 0z" fill="#E3AE45"/></g><path d="M36 150h178" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round"/></g>
  <g id="awake" transform="translate(500 0)"><path d="M212 148C236 130 214 84 230 60" fill="none" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round"/><path d="M60 150C66 96 128 78 170 88C206 96 218 122 214 150" fill="#1A0F13" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(0 -8)"><path d="M36 158V56L58 74Q78 69 98 74L120 56V158" fill="#1A0F13" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="61" cy="100" r="10" fill="#E3AE45"/><ellipse cx="61" cy="100" rx="2.500" ry="7" fill="#1A0F13"/><circle cx="95" cy="100" r="10" fill="#E3AE45"/><ellipse cx="95" cy="100" rx="2.500" ry="7" fill="#1A0F13"/></g><path d="M36 150h178" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round"/></g>
  <g id="offended" transform="translate(750 0)"><path d="M62 150C52 96 76 78 92 74L88 40L112 56Q124 53 136 56L160 40L156 74C172 78 196 96 186 150" fill="#1A0F13" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M124 150C128 122 150 128 146 108C143 94 128 98 132 108" fill="none" stroke="#F2ECE0" stroke-width="5" stroke-linecap="round"/></g>
</svg>
```

- **asleep:** on Home, during a pause and in long rests. His back rises and falls slowly.
- **bored:** his normal face. He judges with half-closed eyes.
- **awake:** for a false start, a touch that is too early, the word Freeze and the final. He was not ready for this.
- **offended:** when the player he believed in loses, he turns his back on both.
- **His tail is alive.** It taps the seconds of the countdown, stops when he is interested and hits the floor once for the verdict.
- Before each duel he quietly chooses a favorite: his eyes stay on that player. It is random and changes nothing, but people will believe it matters.
- He hardly moves. A small pause before one eye opens is funnier than a big movement.
- He says short lines, dry, tired and never about someone's body, weight, age or sex. Write about 40 in each language, natural in each one: some for false starts, for each animal, for a Revenge, for a very close duel, for a big defeat and for the end. Examples:

| English | French | Arabic |
|---|---|---|
| I've seen furniture move faster. | J'ai vu des meubles bouger plus vite. | رأيت أثاثًا يتحرك أسرع من هذا. |
| That was half a frog. | C'était une demi-grenouille. | كان ذلك نصف ضفدع. |
| I could do that. I don't want to. | Je pourrais le faire. Je n'en ai pas envie. | أستطيع فعل ذلك، لكن لا رغبة لي. |
| Wake me up when it gets good. | Réveillez-moi quand ça deviendra intéressant. | أيقظوني عندما يصبح الأمر ممتعًا. |
| The floor needed cleaning anyway. | Le sol avait besoin d'être nettoyé, de toute façon. | كانت الأرض تحتاج إلى التنظيف على كل حال. |
| I saw nothing. My eyes were closed. | Je n'ai rien vu. J'avais les yeux fermés. | لم أرَ شيئًا، فقد كانت عيناي مغمضتين. |
| Breathe. It's free. | Respirez. C'est gratuit. | تنفّسوا، فالهواء مجاني. |
| A revenge? Again the same pain? Fine. | Une revanche ? La même douleur, encore ? Soit. | ثأر؟ الألم نفسه من جديد؟ حسنًا. |

## The moving figures

People copy these figures with their own body, so a wrong knee is a real mistake, not a detail. There are 27 of them: 9 animals in 3 strengths. Each one must be understood in 3 seconds, without words, from 2 meters away.

**Before drawing an animal,** search for its real exercise and look at several good references of the correct form. Write its key positions in one line each, then draw. Use the references only to understand the body: never copy or include a photo or somebody's drawing.

**How to build them**

1. **One skeleton for all 27.** Draw them with code in `figures.js`, as SVG, never as 27 separate pictures: head, torso, two arms (upper arm, forearm), two legs (thigh, shin, foot).
2. **Bones never change length.** Keep the same proportions everywhere, with the head as 1: torso 2.4, upper arm 1.3, forearm 1.2, thigh 1.9, shin 1.8, foot 0.6. Place the hips, the torso angle, the hands and the feet, then calculate elbows and knees with two-bone inverse kinematics.
3. **Joints bend like a human.** Knees bend forward, elbows bend backward. Never the opposite, not even for one frame.
4. **What touches the floor stays there.** A supporting hand or foot doesn't slide, float or go through the floor.
5. **The body has weight.** Move the hips first, and let the rest follow. Go down slower than up. Ease in and out, with a short stop in the important position. Nothing moves like a robot at constant speed.
6. **Style:** the same rounded ivory line as the cat, thicker for the torso, with a simple round head and no face, hair, clothes, muscles or sex. The far arm and leg are darker, so the front ones are clear. The floor is one thin line and the phone is a small amber shape. When the hand touches it, it glows.
7. **Seen from the side,** facing the phone. Only the Starfish is seen from the front, because from the side nobody understands it.
8. One loop lasts 3 to 4 seconds and closes without a jump. With `prefers-reduced-motion`, show the 2 or 3 key positions side by side.

**The positions of each animal**

| Animal | Search for | Key positions, in order | The mistake to avoid |
|---|---|---|---|
| Crocodile | forearm plank | Both forearms and toes on the floor, elbows under the shoulders → one hand reaches and taps the phone → comes back | Hips too high or falling down. Shoulders, hips and heels make one straight line. |
| Starfish | side plank on the forearm | On one forearm, elbow under the shoulder, body in one line, free arm straight up → the free hand comes down and taps → goes up again | Hips dropping toward the floor. |
| Bear | bear plank hold | Hands under the shoulders, knees under the hips and just above the floor, flat back → one hand taps → comes back | Hips in the air like an upside-down V. |
| Hen | low squat hold | Feet flat, hips lower than the knees, chest up → leans a little and taps → comes back up without standing | Heels rising (except in Beast), or sitting on the floor. |
| Frog | bodyweight squat | Standing → hips go back and down, thighs level → one hand taps → standing | Knees going inward, round back. |
| Seal | push-up with a hand tap | Straight arms, body in one line → chest close to the floor, elbows near the body → straight arms → one hand taps | Only the head going down, hips falling. |
| Flamingo | single-leg reach, single-leg deadlift | Standing on one leg, other knee up → leans from the hips with a flat back while the free leg goes behind → taps → standing again | Round back, standing leg completely locked. |
| Turtle | sit-up with bent knees | On the back, knees bent, feet flat → sits up → reaches forward and taps → goes down slowly | Pulling the neck with the hands. |
| Cheetah | shuttle run | Taps the phone → turns → runs 3 strides → touches the wall at chest height → turns → runs back → taps | Running in place without showing the wall. |

**The three strengths must look different at once,** using the tables in "The 9 animals":
- **Easy:** the knee, toe or starting position that makes it easier is clearly on the floor or in its place. For the Seal and the Crocodile, the line goes from the shoulders to the knees.
- **Beast:** the harder part is easy to see: the raised leg or foot, the jump, the heels off the floor, the stop halfway down, the crossed arms, or the return like a Bear. For the Flamingo's closed eyes, draw one small closed-eye line on the head. It is the only face detail allowed.

**Check them with your eyes.** `figures.html` shows the 27 figures in a grid: 9 rows and 3 columns, moving, with Pause, slow motion, and a button that shows each loop as 6 still frames.

- Take a real screenshot of the 6 frames of each figure and look at it. Ask: Is it a possible human position? Does it match the references? Do the bones keep their length? Is anything floating? Can I name the exercise in 3 seconds? Is it different from the two other strengths?
- Then give the screenshots, without the names, to a fresh subagent, and ask what the person is doing and what looks wrong. Redraw every figure that it doesn't understand.
- Add an automatic check that goes through 60 moments of each loop: bone lengths change by less than 1%, no joint goes under the floor, and knees and elbows never bend the wrong way.
- Don't continue to the next animal while one is wrong. Then check them inside the real game, on a 320 px wide screen.

## Look and feel

- **The right balance: simple and luxurious, but alive and funny.** It belongs to a collection of my games. One is a board game as calm and precious as a fine watch. Another is a fast duel with a nervous little bomb that has a face. This game must have the beauty of the first and the energy of the second.
- **A private fight club in an old palace:** dark, warm and elegant, with a cat asleep on the most expensive chair. For adults first. Not a children's zoo and not a fitness app.
- Colors come from the logo: deep wine `#1A0F13`, ivory `#F2ECE0` and amber `#E3AE45`, with a few darker and lighter wines for depth. Amber belongs to the cat, the mouse, the belt and the winner. Each half of the duel carries its player's color.
- **The floor of the ring feels like dark velvet or polished leather.** Each touch leaves a soft mark in the player's color for a moment, like a paw on velvet. A strong moment leaves three scratches.
- **One family of drawings:** the 9 animals, the 12 avatars, the cat and the moving figures share the same thin line, the same rounded ends and the same corners. The animals look proud, not cute.
- **The moving figures** follow the section "The moving figures" exactly.
- The cards are beautiful objects: thick, dark, with an amber edge, the animal large in the center and the game's name under it. They turn over with weight. A surprise card has three scratches on it.
- An elegant display typeface with strength for names, numbers and calls, and a quiet one for the rest. Numbers during a duel are huge.
- Lots of empty space, thin lines and precise alignment. No neon, purple gradients, glassmorphism, emoji, confetti, fitness icons or stock illustrations.
- **Instant during the duel, slow around it.** A touch answers in the same frame. Between duels, everything breathes, so people can too.
- **The verdict is a small show:** one second of silence, the tail hits the floor, the winner's half fills with color, and the cat says one line.
- **The final feels bigger:** the lights go down, the scratches cross the whole screen, the voice announces the two names, and the cat stands up for the first time in the evening.
- Sound is short, warm and physical, made with the Web Audio API: a drum on wood for the countdown, a soft paw for each touch, a purr during the rest, a scratch for the surprise. No music during a duel. The game must also work without sound.
- Animate only `transform` and `opacity` during a duel, at 60 frames per second. No flashes faster than 3 per second. Respect `prefers-reduced-motion`.

## Don't build

Group matches, teams, online play, accounts, ads, purchases, calories, weight, body data, camera, step counter, computer opponent, photo avatars, more animals or more games.

## Done means

- Matches of 7, 11 and 15 duels can be played to the end, with no errors in the console.
- A small test page or script plays every game with simulated touches of both players: a normal win for each side, a tie, an early touch, the Down button and the longest possible duel. It also checks every surprise with every game that allows it, and one Revenge.
- After 60 seconds of wild tapping, swiping and pinching with six fingers, the page is still at normal zoom, not scrolled, with nothing selected.
- Easy against Beast, and players with three animals turned off, work in the same duel. No card ever shows an animal that is off for one of the two.
- With 12 saved players: add, change, remove, choose and swap all work, and the House is still beautiful and easy to read at 320 × 568.
- Levels, strengths, results and the belt are still there after closing the app. Closing it during a match offers to continue. The belt only moves when its holder loses.
- Everything is complete in the three languages, with the same keys in the three files. Nothing assumes a player's sex. In Arabic, no text is cut or in the wrong direction.
- The 27 moving figures pass the automatic check, the fresh-eyes check and yours, and I have seen `figures.html`.
- Every screen is checked with real screenshots at the sizes above, in English and in Arabic, before you say it's finished. During a duel nothing scrolls or overlaps, even at 320 × 568.
- You tell me how to run it locally, open it on my phone, add it to the home screen and publish it for free on GitHub Pages.
