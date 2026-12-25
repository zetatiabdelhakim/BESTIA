---
name: luxury-game-feel
description: Use for every visual, motion, sound or touch decision in BESTIA - the logo, the cat, screens, cards, duels, buttons and sounds.
---

# BESTIA: luxury game feel

Taken word for word from `bestia-prompt.md`. If the two differ, `bestia-prompt.md` wins.

## Quick check before calling a screen finished
- Can it be understood from 2 meters, by someone who is shaking and laughing?
- Is amber used only for the cat, the mouse, the belt and the winner?
- Does a touch answer in the same frame, and does everything around the duel breathe?
- Is there one bold thing, with quiet around it? Remove one decoration.
- Only `transform` and `opacity` move during a duel.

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

