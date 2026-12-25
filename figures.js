// figures.js: one skeleton for every animal, moved by key positions.
// First part: pure geometry (also used by the automatic check). Second part: drawing.
// The unit is the height of the head. x grows toward the phone, y grows upward, the floor is y = 0.

export const BONES = { torso: 2.4, upperArm: 1.3, forearm: 1.2, thigh: 1.9, shin: 1.8, foot: 0.6 };
export const LIMB = 0.17;   // half the thickness of a limb: a limb that lies on the floor has its center here
export const TRUNK = 0.27;  // half the thickness of the torso
const HEAD = 0.5, NECK = 0.86;
const LEG = BONES.thigh + BONES.shin, ARM = BONES.upperArm + BONES.forearm;

// ---------- Geometry ----------

const rad = degrees => degrees * Math.PI / 180;
// 0° points up, 90° points toward the phone, 180° points down.
const go = ([x, y], degrees, length) => [x + length * Math.sin(rad(degrees)), y + length * Math.cos(rad(degrees))];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const angleOf = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

// Two-bone inverse kinematics. `side` says which way the joint bends: 1 for a knee, -1 for an elbow.
function bend(from, to, first, second, side) {
  const d = Math.min(distance(from, to), first + second);
  const along = (first * first - second * second + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, first * first - along * along)) * side;
  const ux = (to[0] - from[0]) / d, uy = (to[1] - from[1]) / d;
  return [from[0] + ux * along - uy * out, from[1] + uy * along + ux * out];
}

// A hand never goes further than the arm: it is pulled back toward the shoulder.
function withinReach(shoulder, hand) {
  const d = distance(shoulder, hand), most = ARM * 0.998;
  if (d <= most) return hand;
  return [0, 1].map(i => shoulder[i] + (hand[i] - shoulder[i]) * most / d);
}

// An arm is a point to touch, { at: [x, y] }, or two angles from hanging straight down, { swing: [upper, fore] }.
function handOf(arm, shoulder, face = 1) {
  if (arm.at) return arm.at;
  return go(go(shoulder, face * (180 - arm.swing[0]), BONES.upperArm), face * (180 - arm.swing[1]), BONES.forearm);
}

function skeleton({ hip, torso, head, nearHand, farHand, nearLeg, farLeg }) {
  const shoulder = go(hip, torso, BONES.torso);
  const limb = (hand, leg) => {
    const reached = withinReach(shoulder, hand);
    return {
      arm: [shoulder, bend(shoulder, reached, BONES.upperArm, BONES.forearm, -1), reached],
      leg: [hip, bend(hip, leg.ankle, BONES.thigh, BONES.shin, 1), leg.ankle, leg.toe],
    };
  };
  return { hip, shoulder, head: go(shoulder, torso + head, NECK), near: limb(nearHand, nearLeg), far: limb(farHand, farLeg) };
}

// ---------- Two families of bodies ----------

// Hips, torso, hands and toes are placed, and the rest is calculated. The toes are the fixed point, so a heel can rise without sliding.
function placed(p) {
  const leg = (toe, foot) => ({ toe, ankle: go(toe, foot + 180, BONES.foot) });
  const body = skeleton({ ...p, ...crossedArms(p), nearLeg: leg(p.nearToe, p.nearFoot), farLeg: leg(p.farToe, p.farFoot) });
  return { ...body, face: 1 };
}
// `crossed` goes from 0 to 1: the hands leave their place and rest on the opposite shoulders.
function crossedArms({ hip, torso, crossed = 0, nearHand, farHand }) {
  if (!crossed) return {};
  const shoulder = go(hip, torso, BONES.torso);
  const onChest = (front, down) => go(go(shoulder, torso + 90, front), torso + 180, down);
  return { nearHand: mix(nearHand, onChest(0.5, 0.08), crossed), farHand: mix(farHand, onChest(0.56, 0.25), crossed) };
}

// The same body, but `face: -1` turns its back to the phone: everything is calculated in a mirror.
function turning(p) {
  if (p.face !== -1) return placed(p);
  const mirror = ([x, y]) => [-x, y];
  const seen = { ...p };
  for (const name of ["hip", "nearHand", "farHand", "nearToe", "farToe"]) seen[name] = mirror(p[name]);
  const { hip, shoulder, head, near, far } = placed(seen);
  const limbs = ({ arm, leg }) => ({ arm: arm.map(mirror), leg: leg.map(mirror) });
  return { hip: mirror(hip), shoulder: mirror(shoulder), head: mirror(head), near: limbs(near), far: limbs(far), face: -1 };
}

// Shoulders, hips and heels (or knees) in one straight line. The toes or the knees are fixed on the floor.
function plank(p) {
  const shoulder = p.height ? highShoulder(p) : go(ELBOW, p.sway, BONES.upperArm);
  const line = p.onKnees ? kneeLine(shoulder, p) : toeLine(shoulder, p);
  const torso = Math.atan2(shoulder[0] - line.hip[0], shoulder[1] - line.hip[1]) * 180 / Math.PI;
  return { ...skeleton({ ...p, ...line, torso }), face: 1 };
}
const ELBOW = [0, LIMB];
// On one side, seen from the front: the shoulders and the hips are one above the other, and the upper limbs are the near ones.
const SHOULDERS = 0.42, HIPS = 0.3;
// A bone that points toward you, or away from you, looks shorter: the third number is that depth.
const inDepth = (from, across, length, way) => [from[0] + across, from[1], (from[2] ?? 0) + way * Math.sqrt(length ** 2 - across ** 2)];
const foldedBehind = ([hip, knee]) => {
  const ankle = inDepth(knee, -0.95, BONES.shin, -1);
  return [hip, knee, ankle, inDepth(ankle, -0.25, BONES.foot, -1)];
};
function sideways(p) {
  const low = plank({ ...p, lift: undefined, nearHand: FLOOR_HAND.at, farHand: FLOOR_HAND.at });
  const lying = Math.atan2(low.shoulder[0] - low.hip[0], low.shoulder[1] - low.hip[1]) * 180 / Math.PI;
  const above = (point, distance) => go(point, lying - 90, distance);
  const shoulder = above(low.shoulder, SHOULDERS), hip = above(low.hip, HIPS);
  const upShoulder = above(shoulder, SHOULDERS), upHip = above(hip, HIPS);
  const reached = withinReach(upShoulder, p.nearHand);
  return {
    hip, shoulder, head: go(shoulder, lying, NECK), face: 1,
    trunk: [low.shoulder, upShoulder, upHip, low.hip],
    // The forearm on the floor points toward you, and on the knees the shins are folded behind.
    near: { arm: [upShoulder, bend(upShoulder, reached, BONES.upperArm, BONES.forearm, -1), reached], leg: upperLeg(p, upHip, low.near.leg, above, lying) },
    far: { arm: [low.shoulder, ELBOW, inDepth(ELBOW, 0.42, BONES.forearm, 1)], leg: p.onKnees ? foldedBehind(low.far.leg) : low.far.leg },
  };
}
function upperLeg({ onKnees, lift }, hip, [, knee, ankle, toe], above, lying) {
  if (onKnees) return foldedBehind([hip, go(hip, angleOf(hip, above(knee, 0.3)), BONES.thigh)]); // the upper knee rests on the lower one
  const way = lift ? lying - 180 + lift : angleOf(hip, above(ankle, 0.34));
  const end = go(hip, way, LEG * 0.99999);
  return [hip, bend(hip, end, BONES.thigh, BONES.shin, 1), end, go(end, way - 12, BONES.foot)];
}
// On straight arms, the shoulders turn around the knees or the toes when the body goes down.
function highShoulder({ height, ahead, onKnees }) {
  const length = BONES.torso + BONES.thigh, drop = height - LIMB;
  return onKnees ? [Math.sqrt(length * length - drop * drop) - 3.58, height] : [ahead, height];
}
function toeLine(shoulder, p) {
  const toe = [p.toes, LIMB], ankle = bend(toe, shoulder, BONES.foot, BONES.torso + LEG, 1);
  const hip = shoulder.map((s, i) => s + (ankle[i] - s) * BONES.torso / (BONES.torso + LEG));
  const down = { ankle, toe };
  if (p.lift === undefined) return { hip, nearLeg: down, farLeg: down };
  const up = go(hip, p.lift - 90, LEG * 0.99999);
  return { hip, farLeg: down, nearLeg: { ankle: up, toe: go(up, p.lift - 135, BONES.foot) } };
}
function kneeLine(shoulder, p) {
  const length = BONES.torso + BONES.thigh, drop = shoulder[1] - LIMB;
  const knee = [shoulder[0] - Math.sqrt(length * length - drop * drop), LIMB];
  const hip = shoulder.map((s, i) => s + (knee[i] - s) * BONES.torso / length);
  const shin = angle => {
    const ankle = go(knee, angle - 90, BONES.shin);
    return { ankle, toe: go(ankle, angle - 140, BONES.foot) };
  };
  return { hip, nearLeg: shin(p.shins), farLeg: shin(p.shins - 9) };
}

// ---------- The key positions ----------
// Each step: hold the position for `hold` seconds, then take `move` seconds to reach the next one.
// A step without `hold` is only a place to pass through.

const near = (toe, foot) => ({ nearToe: toe, nearFoot: foot }), far = (toe, foot) => ({ farToe: toe, farFoot: foot });
const feet = (toe, foot) => ({ ...near(toe, foot), ...far([toe[0] + 0.28, toe[1]], foot) });

// Frog: standing → hips back and down → one hand taps → standing. In Beast, a jump after the touch.
const FROG_PHONE = [1.55, 2.6], FROG_TAP = { at: [1.9, 0.33] };
const FLAT = feet([0.6, LIMB], 90);
const STAND = { ...FLAT, hip: [0.03, 3.8], torso: 3, head: 2, near: { swing: [4, 16] }, far: { swing: [10, 24] } };
const HALF_SQUAT = { ...FLAT, hip: [-0.95, 2.85], torso: 34, head: -12, near: { swing: [66, 84] }, far: { swing: [60, 78] } };
const HALF_TAP = { ...FLAT, hip: [-1.12, 1.95], torso: 74, head: -14, near: FROG_TAP, far: { swing: [66, 100] } };
const SQUAT = { ...FLAT, hip: [-1.14, 1.8], torso: 40, head: -16, near: { swing: [70, 88] }, far: { swing: [76, 94] } };
const SQUAT_TAP = { ...FLAT, hip: [-1.0, 1.5], torso: 61, head: -14, near: FROG_TAP, far: { swing: [48, 76] } };
const RISING = { ...FLAT, hip: [-0.62, 2.75], torso: 34, head: -6, near: { swing: [22, 40] }, far: { swing: [28, 52] } };
const TAKE_OFF = { ...feet([0.6, LIMB], 142), hip: [0.24, 4.26], torso: 5, head: -4, near: { swing: [62, 78] }, far: { swing: [72, 90] } };
const IN_THE_AIR = { ...feet([0.6, LIMB + 2], 158), hip: [0.2, 6.38], torso: 7, head: -4, near: { swing: [122, 134] }, far: { swing: [132, 146] } };
const LANDING = { ...feet([0.6, LIMB], 128), hip: [0.12, 3.98], torso: 10, head: -4, near: { swing: [84, 98] }, far: { swing: [92, 108] } };
const SOFT_KNEES = { ...FLAT, hip: [-0.72, 3.0], torso: 30, head: -10, near: { swing: [52, 72] }, far: { swing: [58, 80] } };

// Crocodile: both forearms and toes on the floor → one hand taps → comes back.
// The other hand and the other foot hold the body, like a real plank: in Beast the far hand taps while the near leg is up.
const CROC_PHONE = [1.75, 2.8], CROC_TAP = { at: [2.18, 0.33] };
const FLOOR_HAND = { at: [1.2, LIMB] }, HAND_UP = { at: [2.05, 0.78] };
const moved = (body, part) => Object.fromEntries(Object.entries(body.moving ?? {}).map(([k, v]) => [k, body[k] + v * part]));
const crocodile = (body, tapping) => {
  const resting = tapping === "near" ? "far" : "near";
  const hold = { ...body, toes: -5.95, head: 6, [resting]: FLOOR_HAND };
  return [
    { ...hold, [tapping]: FLOOR_HAND, hold: 0.9, move: 0.45, key: true },
    { ...hold, ...moved(body, 0.8), [tapping]: HAND_UP, head: 0, hold: 0, move: 0.35 },
    { ...hold, ...moved(body, 1), [tapping]: CROC_TAP, head: -4, hold: 0.45, move: 0.35, key: true, tap: true },
    { ...hold, ...moved(body, 0.6), [tapping]: HAND_UP, head: 0, hold: 0, move: 0.5 },
  ];
};

// Starfish, seen from the front: on one forearm, body in one line, free arm straight up → comes down in front of the chest and taps → up again.
const starfish = body => {
  const hold = { ...body, sway: 0, toes: -6.4, head: 0, far: FLOOR_HAND };
  return [
    { ...hold, near: { at: [-0.1, 4.76] }, hold: 0.9, move: 0.45, key: true },
    { ...hold, near: { at: [-2.1, 2.9] }, hold: 0, move: 0.4 },
    { ...hold, near: { at: [-1.45, 0.33] }, hold: 0.45, move: 0.4, key: true, tap: true },
    { ...hold, near: { at: [-2.1, 2.9] }, hold: 0, move: 0.5 },
  ];
};

// Bear: hands under the shoulders, knees under the hips, flat back → one hand taps → comes back.
const bear = (body, tapping) => {
  const resting = tapping === "near" ? "far" : "near", palm = { at: [0.05, LIMB] };
  const hold = { ...body, head: -8, [resting]: palm };
  const forward = part => ({
    hip: [body.hip[0] + 0.24 * part, body.hip[1]], head: -8 - 8 * part,
    ...(body.raised && { nearToe: [body.nearToe[0] + 0.24 * part, body.nearToe[1]] }), // a foot in the air follows the hips
  });
  return [
    { ...hold, [tapping]: palm, hold: 0.9, move: 0.4, key: true },
    { ...hold, ...forward(0.7), [tapping]: { at: [0.85, 0.85] }, hold: 0, move: 0.35 },
    { ...hold, ...forward(1), [tapping]: { at: [1.25, 0.33] }, hold: 0.45, move: 0.35, key: true, tap: true },
    { ...hold, ...forward(0.5), [tapping]: { at: [0.8, 0.85] }, hold: 0, move: 0.6 },
  ];
};

// Hen: feet flat, hips lower than the knees, chest up → leans and taps → comes back up without standing.
const hen = (body, low, lean) => [
  { ...body, ...low, near: { swing: [48, 100] }, hold: 0.9, move: 0.75, key: true },
  { ...body, ...lean, near: FROG_TAP, far: { swing: [58, 96] }, hold: 0.45, move: 0.95, key: true, tap: true },
];
const KNEELING = { ...near([-2.75, LIMB], 172), ...far([0.95, LIMB], 90), far: { at: [0.5, 2.2] } };

// Seal: straight arms → chest close to the floor → straight arms → one hand taps. In Beast, a stop halfway down.
const seal = (body, times, stop) => {
  const palm = { at: [-0.35, LIMB] }, hold = { ...body, toes: -5.75, head: -10, near: palm, far: palm };
  const up = { ...hold, height: 2.52, ahead: 0 }, down = { ...hold, height: 0.86, ahead: 0.3, head: -16 };
  return [
    { ...up, hold: 0.2, move: times.down, key: true },
    ...(stop ? [{ ...hold, height: 1.62, ahead: 0.16, hold: 1, move: 0.4, key: true }] : []),
    { ...down, hold: times.stay, move: times.up, key: true },
    { ...up, hold: 0.1, move: 0.35 },
    { ...up, ahead: 0.06, near: { at: [1.2, 0.33] }, hold: 0.35, move: 0.4, key: true, tap: true },
  ];
};

// Flamingo: on one leg, other knee up → leans from the hips, the free leg goes behind → taps → standing again.
const STANDING_LEG = far([0.45, LIMB], 90);
const freeLeg = (hip, thigh, shin, foot) => near(go(go(go(hip, thigh, BONES.thigh), shin, BONES.shin), foot, BONES.foot), foot);
const flamingo = (up, behind, passing) => [
  { ...STANDING_LEG, hip: [-0.08, 3.8], torso: 2, head: 2, ...up, near: { swing: [12, 30] }, far: { swing: [16, 36] }, hold: 0.5, move: 0.5, key: true },
  { ...STANDING_LEG, hip: [-0.4, 3.52], torso: 40, head: -8, ...passing, near: { swing: [44, 52] }, far: { swing: [-40, -28] }, hold: 0, move: 0.55 },
  { ...STANDING_LEG, hip: [-0.75, 3.25], torso: 106, head: -14, ...behind, near: FROG_TAP, far: { swing: [-106, -102] }, hold: 0.45, move: 0.45, key: true, tap: true },
  { ...STANDING_LEG, hip: [-0.4, 3.52], torso: 40, head: -8, ...passing, near: { swing: [34, 48] }, far: { swing: [-40, -28] }, hold: 0, move: 0.55 },
];
const ON_ONE_LEG = [
  freeLeg([-0.08, 3.8], 82, 176, 100), freeLeg([-0.75, 3.25], 280, 287, 236), freeLeg([-0.4, 3.52], 186, 258, 205),
];
const ON_A_TOE = near([-1.35, LIMB], 152);

// Turtle: on the back, knees bent, feet flat → sits up → reaches forward and taps → goes down slowly.
const turtle = (start, times) => {
  const body = { ...feet([0.6, LIMB], 90), hip: [-2.5, 0.32] };
  const tap = { ...body, torso: 47, head: 4, near: { at: [1.24, 0.33] }, far: { at: [1.2, 0.36] }, crossed: 0 };
  return [
    { ...body, ...start, hold: 0.45, move: times.up, key: true },
    { ...body, torso: 8, head: 6, near: { swing: [72, 82] }, far: { swing: [66, 78] }, crossed: start.crossed, hold: 0, move: 0.4 },
    { ...tap, hold: 0.45, move: 0.45, key: true, tap: true },
    { ...body, torso: 4, head: 8, near: { swing: [62, 76] }, far: { swing: [58, 72] }, crossed: start.crossed, hold: 0, move: times.down },
  ];
};

// Cheetah: taps → turns → 3 strides → touches the wall → turns → runs back → taps.
const WALL = -8.35;
// In the middle of a turn the body is seen from the front, arms and legs a little apart. The near side then becomes the far one:
// two steps at the same moment, one for each direction.
function turn(x, lift, face, move) {
  const hip = [x, LIMB + (BONES.foot + LEG) * Math.cos(rad(9)) + lift], shoulder = go(hip, 0, BONES.torso);
  const side = way => ({
    leg: [go(hip, 180 - way * 9, (BONES.foot + LEG) * 0.99999), 180 - face * way * 9],
    arm: { at: go(shoulder, 180 - way * 24, ARM * 0.997) },
  });
  const pose = (looks, way) => ({
    face: looks, hip, torso: 0, head: 0, hold: 0,
    ...near(side(way).leg[0], 180 - looks * way * 9), ...far(side(-way).leg[0], 180 + looks * way * 9),
    near: side(way).arm, far: side(-way).arm,
  });
  return [{ ...pose(-face, face), move: 0 }, { ...pose(face, -face), move }];
}
const RUN_ARMS = [{ swing: [38, 128] }, { swing: [-52, 34] }], WALK_ARMS = [{ swing: [30, 58] }, { swing: [-30, -8] }];
// Feet land on `places`, one after the other. `first` is the leg of the first place. `face` is the direction.
function strides(places, first, face, walking, arrival) {
  const legs = [near, far], steps = [];
  const at = (place, forward) => place + face * forward;
  places.forEach((place, i) => {
    const down = legs[(first + i) % 2], other = legs[(first + i + 1) % 2];
    const [front, back] = walking ? WALK_ARMS : RUN_ARMS;
    const arms = (first + i) % 2 ? { near: back, far: front } : { near: front, far: back }; // the arm of the leg behind goes forward
    const mirrored = { near: arms.far, far: arms.near };
    const shared = { face, torso: walking ? 7 : 15, head: -5, hold: 0 };
    if (walking) {
      if (i) steps.push({ ...shared, hip: [at(place, -1.3), 3.66], ...down([place, LIMB], 90), ...other([places[i - 1], LIMB], 142), ...mirrored, move: 0.18 });
      steps.push({ ...shared, hip: [at(place, -0.3), 3.78], ...down([place, LIMB], 90), ...other([at(place, -0.35), 0.5], 122), ...arms, near: { swing: [6, 24] }, far: { swing: [2, 20] }, move: 0.18 });
    } else {
      if (i) steps.push({ ...shared, hip: [at(place, -0.95), 3.7], ...down([place, LIMB], 90), ...other([at(place, -2.3), 1.55], 236), ...mirrored, move: 0.17 });
      steps.push({ ...shared, hip: [at(place, 0.45), 3.8], ...down([place, LIMB], 148), ...other([at(place, 1.35), 1.75], 118), ...arms, move: 0.13 });
    }
  });
  steps.at(-1).move = arrival;
  return steps;
}
const LUNGE = {
  face: 1, ...near([0.6, LIMB], 90), ...far([-1.5, LIMB], 142), hip: [-0.6, 2.3], torso: 80, head: -14,
  near: FROG_TAP, far: { swing: [-62, -24] }, key: true, tap: true,
};
const AT_THE_WALL = {
  face: -1, ...far([-6.6, LIMB], 90), ...near([-4.6, LIMB], 146), hip: [-5.85, 3.55], torso: 14, head: -2,
  near: { at: [WALL + 0.16, 5.0] }, far: { swing: [-28, 20] }, key: true,
};
const cheetah = walking => {
  const pace = walking ? 1 : 1.04;
  return [
    { ...LUNGE, hold: 0.3, move: 0.42 },
    ...turn(-0.7, 0.28, -1, 0.24),
    ...strides([-0.6, -2.6, -4.6], 0, -1, walking, 0.24),
    { ...AT_THE_WALL, hold: 0.24, move: 0.36 },
    ...turn(-5.8, 0.28, 1, 0.24),
    ...strides([-5.7, -3.6, -1.5], 1, 1, walking, 0.42),
  ].map(s => ({ ...s, move: s.move * pace }));
};
// The return of the Beast, on hands and feet: one hand and the opposite foot move together.
const crawl = (hip, nearHand, farHand, nearToe, farToe, more) => ({
  face: 1, hip, torso: 88, head: -14, near: { at: nearHand }, far: { at: farHand }, ...near(nearToe, 168), ...far(farToe, 168), hold: 0, ...more,
});
const F = LIMB;
const CRAWL_TAP = crawl([-1.45, 2.6], [1.9, 0.33], [0.55, F], [-3.2, F], [-3.9, F], { hold: 0.3, key: true, tap: true });
const beastCheetah = [
  { ...CRAWL_TAP, move: 0.55 },
  ...turn(-1.3, 0.28, -1, 0.24),
  ...strides([-1.2, -2.9, -4.6], 0, -1, false, 0.24).map(s => ({ ...s, move: s.move * 0.95 })),
  { ...AT_THE_WALL, hold: 0.22, move: 0.34 },
  ...turn(-5.7, 0.28, 1, 0.3),
  crawl([-5.75, 1.75], [-2.55, 0.9], [-2.9, 0.75], [-5.0, F], [-5.4, F], { torso: 52, nearFoot: 145, farFoot: 145, move: 0.22 }),
  crawl([-4.0, 2.62], [-1.4, F], [-1.9, F], [-5.0, F], [-5.4, F], { key: true, move: 0.18 }),
  crawl([-3.35, 2.66], [-1.4, F], [-0.8, 0.62], [-5.0, F], [-4.8, 0.5], { move: 0.18 }),
  crawl([-2.7, 2.6], [-1.4, F], [0.55, F], [-5.0, F], [-3.9, F], { move: 0.18 }),
  crawl([-2.1, 2.66], [0.3, 0.7], [0.55, F], [-4.0, 0.5], [-3.9, F], { move: 0.22 }),
];

export const FIGURES = {
  crocodile: {
    body: plank, phone: CROC_PHONE, box: [-7.0, -0.45, 10.3, 3.6],
    easy: crocodile({ onKnees: true, sway: 0, shins: 36, moving: { shins: 5 } }, "near"),
    normal: crocodile({ sway: 0, moving: { sway: 5 } }, "near"),
    beast: crocodile({ sway: 0, lift: 11, moving: { sway: 4, lift: 1.5 } }, "far"),
  },
  starfish: {
    body: sideways, phone: [-2.0, -0.95], box: [-7.2, -0.45, 9.3, 5.6],
    easy: starfish({ onKnees: true, shins: 34 }),
    normal: starfish({}),
    beast: starfish({ lift: 30 }),
  },
  bear: {
    body: placed, phone: [0.75, 1.8], box: [-7.1, -0.45, 9.5, 4.6],
    easy: bear({ hip: [-2.4, 2.1], torso: 79, ...near([-4.85, F], 270), ...far([-4.7, F], 270) }, "near"),
    normal: bear({ hip: [-2.4, 2.68], torso: 91.5, ...near([-4.2, F], 178), ...far([-4.0, F], 178) }, "near"),
    beast: bear({ hip: [-2.4, 2.68], torso: 91.5, raised: true, ...near([-6.47, 2.55], 225), ...far([-4.1, F], 178) }, "far"),
  },
  hen: {
    body: placed, phone: FROG_PHONE, box: [-3.6, -0.45, 6.8, 6.7],
    easy: hen(KNEELING, { hip: [-0.95, 2.1], torso: 12, head: 0 }, { hip: [-0.75, 2.06], torso: 75, head: -14 }),
    normal: hen({ ...FLAT, far: { swing: [40, 92] } }, { hip: [-1.1, 1.08], torso: 38, head: -14 }, { hip: [-1.05, 1.1], torso: 60, head: -16 }),
    beast: hen({ ...feet([0.6, F], 162), far: { swing: [40, 92] } }, { hip: [-0.42, 1.76], torso: 27, head: -12 }, { hip: [-0.52, 1.7], torso: 65, head: -18 }),
  },
  frog: {
    body: placed, phone: FROG_PHONE, box: [-1.75, -0.45, 5.3, 10.9],
    easy: [
      { ...STAND, hold: 0.4, move: 0.75, key: true },
      { ...HALF_SQUAT, hold: 0.4, move: 0.5, key: true },
      { ...HALF_TAP, hold: 0.4, move: 0.8, key: true, tap: true },
    ],
    normal: [
      { ...STAND, hold: 0.35, move: 0.95, key: true },
      { ...SQUAT, hold: 0.3, move: 0.55, key: true },
      { ...SQUAT_TAP, hold: 0.35, move: 0.4, key: true, tap: true },
      { ...RISING, hold: 0, move: 0.5 },
    ],
    beast: [
      { ...STAND, hold: 0.25, move: 0.95 },
      { ...SQUAT_TAP, hold: 0.35, move: 0.5, key: true, tap: true, ease: "push" },
      { ...TAKE_OFF, hold: 0, move: 0.36, ease: "rise" },
      { ...IN_THE_AIR, hold: 0.06, move: 0.34, key: true, ease: "fall" },
      { ...LANDING, hold: 0, move: 0.24, ease: "rise" },
      { ...SOFT_KNEES, hold: 0.08, move: 0.5, key: true },
    ],
  },
  seal: {
    body: plank, phone: [0.95, 2.0], box: [-6.8, -0.45, 9.2, 4.4],
    easy: seal({ onKnees: true, shins: 34 }, { down: 0.95, stay: 0.2, up: 0.7 }),
    normal: seal({}, { down: 0.95, stay: 0.2, up: 0.7 }),
    beast: seal({}, { down: 0.45, stay: 0.1, up: 0.5 }, true),
  },
  flamingo: {
    body: placed, phone: FROG_PHONE, box: [-5.4, -0.45, 8.4, 8.4], closedEyes: "beast",
    easy: flamingo(ON_A_TOE, ON_A_TOE, ON_A_TOE),
    normal: flamingo(...ON_ONE_LEG),
    beast: flamingo(...ON_ONE_LEG),
  },
  turtle: {
    body: placed, phone: [1.05, 2.1], box: [-6.8, -0.45, 9.2, 5.0],
    easy: turtle({ torso: -42, head: 24, near: { swing: [64, 76] }, far: { swing: [58, 70] }, crossed: 0 }, { up: 0.6, down: 0.75 }),
    normal: turtle({ torso: -88, head: 12, near: { at: [-2.45, 0.66] }, far: { at: [-2.47, 0.52] }, crossed: 0 }, { up: 0.85, down: 1.2 }),
    beast: turtle({ torso: -88, head: 12, near: { at: [-2.45, 0.66] }, far: { at: [-2.47, 0.52] }, crossed: 1 }, { up: 0.85, down: 1.2 }),
  },
  cheetah: {
    body: turning, phone: FROG_PHONE, box: [-8.8, -0.45, 12.2, 8.9], wall: WALL, late: 0,
    easy: cheetah(true),
    normal: cheetah(false),
    beast: beastCheetah,
  },
};
export const FIGURE_STRENGTHS = ["easy", "normal", "beast"];

// ---------- Moving between the positions ----------

const EASES = {
  push: k => k * k * (1.6 - 0.6 * k), // slow at first, then fast: the legs push the floor
  rise: k => 1 - (1 - k) * (1 - k),   // loses speed in the air
  fall: k => k * k,                   // gains speed, like anything that falls
};
// The hips move first and the rest follows, in seconds.
const LATE = { torso: 0.04, head: 0.09, nearHand: 0.06, farHand: 0.07 };
const MOVING = ["hip", "torso", "head", "nearHand", "farHand", "nearToe", "nearFoot", "farToe", "farFoot", "crossed", "sway", "height", "ahead", "lift", "shins"];

export const secondsOf = steps => steps.reduce((sum, s) => sum + s.hold + s.move, 0);

// Which step it is at that moment, and how far it is toward the next one, from 0 to 1.
function placeIn(steps, seconds) {
  const total = secondsOf(steps);
  let t = ((seconds % total) + total) % total;
  for (const [i, step] of steps.entries()) {
    if (t <= step.hold) return [i, 0];
    t -= step.hold;
    if (t < step.move) return [i, t / step.move];
    t -= step.move;
  }
  return [0, 0];
}
const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;

// The speed of one number when it passes step `i`: zero if the body stops there or comes back, otherwise it flows through.
function speedAt(steps, i, read) {
  const step = steps.at(i % steps.length), before = steps.at((i % steps.length) - 1), after = steps[(i + 1) % steps.length];
  if (step.hold || step.ease || before.ease || !step.move || !before.move) return 0;
  const come = (read(step) - read(before)) / before.move, leave = (read(after) - read(step)) / step.move;
  return come * leave > 0 ? 2 * come * leave / (come + leave) : 0;
}
function valueAt(steps, name, seconds) {
  const [i, k] = placeIn(steps, seconds), step = steps[i], next = steps[(i + 1) % steps.length];
  if (step.ease) return mix(step[name], next[name], EASES[step.ease](k));
  const one = read => {
    const a = read(step), b = read(next), from = speedAt(steps, i, read) * step.move, to = speedAt(steps, i + 1, read) * step.move;
    return a + k * (from + k * (3 * (b - a) - 2 * from - to + k * (2 * (a - b) + from + to)));
  };
  return Array.isArray(step[name]) ? step[name].map((_, j) => one(s => s[name][j])) : one(s => s[name]);
}

// The whole body at one moment.
export function poseAt(animal, strength, seconds) {
  const { body, late = 1, [strength]: steps } = FIGURES[animal];
  // The hands of a key position need its shoulder, so each position is first built once.
  for (const step of steps) if (!step.ready) {
    const { shoulder } = body({ ...step, nearHand: [1, 1], farHand: [1, 1], crossed: 0 });
    Object.assign(step, { ready: true, nearHand: handOf(step.near, shoulder, step.face), farHand: handOf(step.far, shoulder, step.face) });
  }
  const { onKnees, face } = steps[placeIn(steps, seconds)[0]], p = { onKnees, face };
  for (const name of MOVING) if (steps[0][name] !== undefined) p[name] = valueAt(steps, name, seconds - late * (LATE[name] ?? 0));
  if (steps[0].toes) p.toes = steps[0].toes;
  return body(p);
}

// The moments of the key positions, in seconds.
export function keyMoments(steps, wanted = s => s.key) {
  const moments = [];
  let t = 0;
  for (const s of steps) {
    if (wanted(s)) moments.push(t + s.hold * 0.8);
    t += s.hold + s.move;
  }
  return moments;
}

export const isBentLikeAHuman = ({ near, far, face }) => [near, far].every(({ arm, leg }) =>
  face * cross(arm[0], arm[2], arm[1]) <= 1e-6 && face * cross(leg[0], leg[2], leg[1]) >= -1e-6);

// ---------- Drawing ----------

const NS = "http://www.w3.org/2000/svg";
const el = (name, attributes, parent) => {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v);
  parent?.append(node);
  return node;
};
const points = list => list.map(([x, y]) => `${x.toFixed(3)},${(-y).toFixed(3)}`).join(" ");

export const isTouching = (p, animal) => [p.near.arm[2], p.far.arm[2]].some(([x, y]) => x > FIGURES[animal].phone[0] && x < FIGURES[animal].phone[1] && y < 0.4);
let lights = 0;
// One body in an SVG group. `move(seconds)` puts it in its position at that moment.
function drawBody(parent, animal, strength) {
  const [from, to] = FIGURES[animal].phone;
  const id = `phone-light-${++lights}`, light = el("radialGradient", { id }, el("defs", {}, parent));
  for (const [offset, opacity] of [[0, 0.85], [0.45, 0.4], [1, 0]]) el("stop", { offset, "stop-opacity": opacity, class: "figure-light" }, light);
  const glow = el("ellipse", { cx: (from + to) / 2, cy: -0.1, rx: 1.15, ry: 1, fill: `url(#${id})`, class: "figure-glow" }, parent);
  el("rect", { x: from, y: -0.16, width: to - from, height: 0.16, rx: 0.08, class: "figure-phone" }, parent);
  const line = (name, width) => el("polyline", { class: name, "stroke-width": width * 2 }, parent);
  const parts = {
    farLeg: line("figure-far", LIMB), farArm: line("figure-far", LIMB),
    neck: line("figure-near", LIMB), torso: line("figure-near figure-trunk", TRUNK),
    legEdge: line("figure-edge", LIMB + 0.07), nearLeg: line("figure-near", LIMB),
    edge: line("figure-edge", LIMB + 0.09), nearArm: line("figure-near", LIMB),
  };
  const head = el("circle", { r: HEAD, class: "figure-head" }, parent);
  const eye = FIGURES[animal].closedEyes === strength && el("path", { d: "M0.06 -0.1h0.32", class: "figure-eye" }, parent);
  return seconds => {
    const p = poseAt(animal, strength, seconds);
    parts.farLeg.setAttribute("points", points(p.far.leg));
    parts.farArm.setAttribute("points", points(p.far.arm));
    parts.neck.setAttribute("points", points([p.shoulder, p.head]));
    parts.torso.setAttribute("points", points(p.trunk ? [...p.trunk, p.trunk[0]] : [p.hip, p.shoulder]));
    parts.legEdge.setAttribute("points", points(p.near.leg));
    parts.nearLeg.setAttribute("points", points(p.near.leg));
    parts.edge.setAttribute("points", points(p.near.arm));
    parts.nearArm.setAttribute("points", points(p.near.arm));
    head.setAttribute("cx", p.head[0]);
    head.setAttribute("cy", -p.head[1]);
    glow.classList.toggle("on", isTouching(p, animal));
    if (!eye) return;
    const looking = Math.atan2(p.head[0] - p.shoulder[0], p.head[1] - p.shoulder[1]) * 180 / Math.PI;
    eye.setAttribute("transform", `translate(${p.head[0]} ${-p.head[1]}) rotate(${looking})`);
  };
}

// The highest point of one loop: a figure shown alone can fill its place, when nobody has to jump.
const highest = (animal, strength) => Math.max(...Array.from({ length: 40 }, (_, i) =>
  poseAt(animal, strength, secondsOf(FIGURES[animal][strength]) * i / 40).head[1])) + HEAD + 0.15;

function emptyFigure(animal, top) {
  let [x, y, width, height] = FIGURES[animal].box;
  if (top) height = Math.min(height, top - y);
  const svg = el("svg", { viewBox: `${x} ${-(y + height)} ${width} ${height}`, class: "figure", "aria-hidden": "true" });
  el("line", { x1: x + 0.2, x2: x + width - 0.2, y1: 0.02, y2: 0.02, class: "figure-floor" }, svg);
  const { wall } = FIGURES[animal];
  if (wall) el("line", { x1: wall, x2: wall, y1: 0.02, y2: -7.4, class: "figure-wall" }, svg);
  return svg;
}

export function stillFigure(animal, strength, seconds) {
  const svg = emptyFigure(animal);
  drawBody(svg, animal, strength)(seconds);
  return svg;
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Plays one loop inside `box` until the box leaves the page. `speed` can be changed while it plays.
// `alone` makes it as large as possible, when no other figure is beside it to compare.
export function playFigure(box, animal, strength, alone = false) {
  const steps = FIGURES[animal][strength];
  if (calm()) {
    box.replaceChildren(...keyMoments(steps).map(t => stillFigure(animal, strength, t)));
    return { speed: 1 };
  }
  const svg = emptyFigure(animal, alone && highest(animal, strength)), move = drawBody(svg, animal, strength);
  const loop = { speed: 1 };
  let seconds = 0, before = performance.now();
  box.replaceChildren(svg);
  move(0);
  requestAnimationFrame(function frame(now) {
    if (!svg.isConnected) return;
    seconds += Math.min(0.1, (now - before) / 1000) * loop.speed;
    before = now;
    move(seconds);
    requestAnimationFrame(frame);
  });
  return loop;
}

// Two bodies face to face, each one with its own half of the phone, for the Rules page.
export function playDuelScene(box, animal, strength = "normal") {
  const svg = el("svg", { viewBox: "-5 -8.6 10 9", class: "figure", "aria-hidden": "true" });
  el("line", { x1: -4.9, x2: 4.9, y1: 0.02, y2: 0.02, class: "figure-floor" }, svg);
  const [, end] = FIGURES[animal].phone;
  const left = drawBody(el("g", { transform: `translate(${-end} 0)` }, svg), animal, strength);
  const right = drawBody(el("g", { transform: `scale(-1 1) translate(${-end} 0)` }, svg), animal, strength);
  const draw = seconds => { left(seconds); right(seconds * 0.93 + 1.4); };
  box.replaceChildren(svg);
  draw(calm() ? keyMoments(FIGURES[animal][strength]).at(-1) : 0);
  if (calm()) return;
  const start = performance.now();
  requestAnimationFrame(function frame(now) {
    if (!svg.isConnected) return;
    draw((now - start) / 1000);
    requestAnimationFrame(frame);
  });
}
