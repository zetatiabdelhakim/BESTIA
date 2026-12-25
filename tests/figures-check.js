// The automatic check of the moving figures. Used by figures.html and by `node tests/figures-check.js`.
import { FIGURES, FIGURE_STRENGTHS, BONES, LIMB, TRUNK, poseAt, secondsOf, isBentLikeAHuman, isTouching } from "../figures.js";

const MOMENTS = 60;
const long = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0)); // some bones have a depth

function wrongAt(p) {
  const wrong = [];
  const bone = (name, a, b) => {
    if (Math.abs(long(a, b) / BONES[name] - 1) > 0.01) wrong.push(`${name} is ${long(a, b).toFixed(3)} long`);
  };
  bone("torso", p.hip, p.shoulder);
  for (const [which, { arm, leg }] of Object.entries({ near: p.near, far: p.far })) {
    bone("upperArm", arm[0], arm[1]); bone("forearm", arm[1], arm[2]);
    bone("thigh", leg[0], leg[1]); bone("shin", leg[1], leg[2]); bone("foot", leg[2], leg[3]);
    for (const [x, y] of [...arm.slice(1), ...leg.slice(1)])
      if (y < LIMB - 0.005) wrong.push(`a ${which} joint is under the floor (${x.toFixed(2)}, ${y.toFixed(2)})`);
  }
  if (p.hip[1] < TRUNK || p.shoulder[1] < TRUNK || p.head[1] < 0.5) wrong.push("the body is under the floor");
  if (!isBentLikeAHuman(p)) wrong.push("a joint bends the wrong way");
  return wrong;
}

// A fast movement is fine, a sudden one is not. Someone who runs is fast, so that figure is looked at in much smaller moments,
// where a body that really jumps still jumps, and a body that is only fast hardly changes its speed.
// In a turn, the near arm and leg become the far ones.
const allPoints = (p, face) => [p.hip, p.shoulder, p.head, ...(p.face === face ? [p.near, p.far] : [p.far, p.near]).flatMap(({ arm, leg }) => [...arm, ...leg])];
function suddenChange(before, now, after) {
  const [a, b, c] = [before, now, after].map(p => allPoints(p, now.face));
  return Math.max(...b.map(([x, y], i) => Math.hypot(c[i][0] - 2 * x + a[i][0], c[i][1] - 2 * y + a[i][1])));
}

// As long as a foot stays on the floor, it must stay at the same place.
function slides(poses, which) {
  const toes = poses.map(p => p[which].leg[3]), onFloor = ([, y]) => y < LIMB + 0.005;
  return toes.some((toe, i) => poses[i].face === poses.at(i - 1).face && onFloor(toe) && onFloor(toes.at(i - 1)) && Math.abs(toe[0] - toes.at(i - 1)[0]) > 0.03);
}

export function checkFigure(animal, strength) {
  const seconds = secondsOf(FIGURES[animal][strength]);
  const poses = Array.from({ length: MOMENTS }, (_, i) => poseAt(animal, strength, seconds * i / MOMENTS));
  const wrong = poses.flatMap((p, i) => wrongAt(p).map(text => `moment ${i}: ${text}`));
  if (seconds < 3 || seconds > 4) wrong.push(`the loop lasts ${seconds.toFixed(2)} s`);
  for (const which of ["near", "far"]) if (slides(poses, which)) wrong.push(`the ${which} foot slides`);
  if (!poses.some(p => isTouching(p, animal))) wrong.push("the hand never touches the phone");
  const { wall } = FIGURES[animal], many = wall ? 600 : MOMENTS;
  const close = Array.from({ length: many }, (_, i) => poseAt(animal, strength, seconds * i / many));
  const jump = Math.max(...close.map((_, i) => suddenChange(close.at(i - 1), close[i], close[(i + 1) % many])));
  if (jump > (wall ? 0.25 : 0.6)) wrong.push(`something jumps: its speed changes by ${jump.toFixed(2)} in one moment`);
  return wrong;
}

export const checkAll = () => Object.keys(FIGURES).flatMap(animal =>
  FIGURE_STRENGTHS.map(strength => ({ animal, strength, wrong: checkFigure(animal, strength) })));

if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("figures-check.js")) {
  const results = checkAll();
  for (const { animal, strength, wrong } of results) console.log(wrong.length ? "WRONG" : "ok   ", animal, strength, wrong.slice(0, 4).join("; "));
  process.exitCode = results.some(r => r.wrong.length) ? 1 : 0;
}
