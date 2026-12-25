// touch.js: many fingers of two players on one floor. A finger belongs to the side where it landed.
// Side 0 is the bottom half, side 1 is the top half, and each side reads its own half the right way up.

export function watchFloor(floor, { onTouch, onChange }) {
  const fingers = new Map(); // pointer id → { side, x, y, since }
  const on = side => [...fingers.values()].filter(f => f.side === side);
  const count = () => [0, 1].map(side => on(side).length);
  // The place of a finger, seen by the player of that side: y = 0 is the middle line.
  const placeOf = (event, side) => {
    const box = floor.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top - box.height / 2;
    return side ? { x: box.width - x, y: -y } : { x, y };
  };

  const land = event => {
    if (event.target.closest("[data-control]")) return;
    const side = placeOf(event, 0).y >= 0 ? 0 : 1, place = placeOf(event, side);
    fingers.set(event.pointerId, { side, ...place, since: performance.now() });
    onTouch(side, place);
    onChange(count());
  };
  const move = event => {
    const finger = fingers.get(event.pointerId);
    if (finger) Object.assign(finger, placeOf(event, finger.side));
  };
  const lift = event => {
    if (fingers.delete(event.pointerId)) onChange(count());
  };
  floor.addEventListener("pointerdown", land);
  addEventListener("pointermove", move);
  for (const name of ["pointerup", "pointercancel"]) addEventListener(name, lift);

  // Nothing can zoom, scroll, select or open a menu on the floor.
  const stop = event => { if (event.cancelable) event.preventDefault(); };
  for (const name of ["touchstart", "touchmove", "gesturestart", "gesturechange", "wheel", "contextmenu", "selectstart", "dragstart"])
    floor.addEventListener(name, stop, { passive: false });

  // The fingers of one side now: { x, y, age in seconds }.
  const fingersOf = side => on(side).map(({ x, y, since }) => ({ x, y, age: (performance.now() - since) / 1000 }));
  return { fingersOf, forget: () => { fingers.clear(); onChange(count()); } };
}

// A small button that works only when it is held, so that a knee or an elbow can't press it by accident.
export function holdButton(button, seconds, action) {
  let timer;
  const release = () => { clearTimeout(timer); button.classList.remove("held"); };
  button.style.setProperty("--hold", `${seconds}s`);
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    release();
    button.classList.add("held");
    timer = setTimeout(() => { release(); action(); }, seconds * 1000);
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) button.addEventListener(name, release);
  button.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") action(); });
}

// One element, two gestures: a short touch, or a long one. Works with a finger, a mouse and the Enter key.
export function touchOrHold(element, { touch, hold }) {
  let timer, held = false;
  const start = () => { held = false; clearTimeout(timer); timer = setTimeout(() => { held = true; hold(); }, 500); };
  const stop = () => clearTimeout(timer);
  element.addEventListener("pointerdown", start);
  element.addEventListener("keydown", event => { if (event.key === "Enter" && !event.repeat) start(); });
  for (const name of ["pointerup", "pointercancel", "pointerleave", "keyup"]) element.addEventListener(name, stop);
  element.addEventListener("contextmenu", event => event.preventDefault());
  // The browser clicks once at once with Enter: wait for the key to come back up to know which gesture it was.
  element.addEventListener("keydown", event => { if (event.key === "Enter") event.preventDefault(); });
  element.addEventListener("keyup", event => { if (event.key === "Enter" && !held) touch(); });
  element.addEventListener("click", () => { if (!held) touch(); });
}
