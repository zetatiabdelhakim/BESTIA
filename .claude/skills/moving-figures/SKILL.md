---
name: moving-figures
description: Use every time a body is drawn, animated, changed or checked in BESTIA - figures.js, figures.html and the 27 exercise loops.
---

# BESTIA: the moving figures

Taken word for word from `bestia-prompt.md`. If the two differ, `bestia-prompt.md` wins.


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

## The three strengths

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

