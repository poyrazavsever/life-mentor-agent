// The library as a place: one long room that goes on to the right, a camera that follows, and the companion walking in it.
import { normalizeLook, paint } from "./companion.js";
import { archiveColumns } from "./library.js";
import { spine } from "./scenery.js";
import { calm, el, iconButton, play } from "./shared.js";

const PIXEL = 2;
/** Walking speeds in pixels a second: strolling, on the arrow keys, and the most when it is in a hurry. */
const STROLL = 110, KEYS = 420, HURRY = 2600, STEP = 40;

export const drawn = (rows, scale = PIXEL, attributes = {}) => {
  const canvas = el("canvas", { "aria-hidden": "true", ...attributes });
  paint(canvas, rows);
  canvas.style.width = `${canvas.width * scale}px`;
  return canvas;
};
export const picture = (rows) => { const canvas = el("canvas"); paint(canvas, rows); return `url("${canvas.toDataURL()}")`; };
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// Keep offscreen archive columns lazy while preserving navigation by area.
export function createWorld({ catalog, look, book, words, areaName, entrance, onCompanion, label, out = null, furnish = null, active = () => true }) {
  const figure = el("div", { class: "figure" }, el("canvas", { width: 48, height: 72, "aria-hidden": "true" }));
  const words_ = el("p", { class: "words", hidden: true }, el("span", { role: "status" }));
  const cases = el("div", { class: "cases" });
  const scene = el("div", { class: "scene" }, cases, figure, words_);
  const node = el("div", { class: "world", tabindex: "0", role: "region", "aria-label": label }, scene);
  const map = el("nav", { class: "map", "aria-label": words().map });
  const tip = el("div", { class: "tip", hidden: true, "aria-hidden": "true" });
  let size = {}, shelves = [], bays = new Map(), gone = false;

  function measure() {
    return { height: node.clientHeight, width: node.clientWidth, zoom: 1 };
  }

  /** A bay gets its books when it comes near the screen, so a library of thousands opens at once. */
  const near = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) if (isIntersecting && bays.has(target)) build(target);
  }, { root: node, rootMargin: "0px 900px" });
  function build(bay) {
    const items = bays.get(bay);
    bays.delete(bay);
    near.unobserve(bay);
    bay.replaceChildren(...items.map(item => book(item)));
  }

  function bookcase({ area, items }) {
    const holders = archiveColumns(items).map(column => {
      const bay = el("div", { class: "bay scrolls" });
      bays.set(bay, column);
      return bay;
    });
    return el("section", { class: "case", "data-area": area, "aria-label": areaName(area) },
      el("div", { class: "crown" }, el("h2", {}, areaName(area), " ", el("small", {}, words().results(items.length)))), el("div", { class: "bays" }, holders));
  }

  function fill(next = shelves) {
    shelves = next;
    size = measure();
    near.disconnect();
    bays = new Map();
    cases.replaceChildren(
      el("section", { class: `entrance${out ? " inner" : ""}`, "data-area": "door", "aria-label": words().entrance },
        out ? el("a", { class: "way-out", href: out.href }, out.label) : null, entrance),
      ...(furnish?.() ?? []),
      ...(shelves.length ? shelves.map(bookcase) : [el("section", { class: "case empty" }, el("p", { class: "blank" }, words().empty))]));
    // What is on the screen now is there at once; the rest as it comes near.
    const view = node.getBoundingClientRect();
    for (const bay of [...bays.keys()]) if (bay.getBoundingClientRect().left < view.right + 900) build(bay); else near.observe(bay);
    drawMap();
    actor.x = Math.min(actor.x, end());
    place();
  }

  // ---- the map: every bookcase by name, and one step to either side ----

  const spots = () => [...cases.querySelectorAll("section[data-area]")];
  function drawMap() {
    const stops = spots().map((spot) => el("button", { type: "button", class: "stop", "data-stop": spot.dataset.area, onclick: () => goTo(spot) }, spot.getAttribute("aria-label")));
    map.replaceChildren(iconButton("left", words().goLeft, () => stride(-1)), el("div", { class: "stops" }, stops), iconButton("right", words().goRight, () => stride(1)));
    here();
  }
  let shown;
  function here() {
    const middle = node.scrollLeft + node.clientWidth / 2;
    const spot = spots().filter(({ offsetLeft }) => offsetLeft <= middle).at(-1);
    const [back, , on] = map.children;
    if (!back) return;
    back.disabled = node.scrollLeft < 2;
    on.disabled = node.scrollLeft > node.scrollWidth - node.clientWidth - 2;
    for (const stop of map.querySelectorAll(".stop")) {
      const current = stop.dataset.stop === spot?.dataset.area;
      stop.toggleAttribute("aria-current", current);
      if (current && shown !== stop) { shown = stop; stop.parentElement.scrollTo({ left: stop.offsetLeft - (stop.parentElement.clientWidth - stop.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" }); }
    }
  }
  const goTo = (spot) => walk(spot.offsetLeft + Math.min(spot.offsetWidth, node.clientWidth) / 2 - wide() / 2, { follow: true });
  const stride = (way) => walk(node.scrollLeft + node.clientWidth * (0.5 + 0.8 * way) - wide() / 2, { follow: true });

  // ---- walking, and the camera ----

  const actor = { x: 60, goal: null, speed: STROLL, follow: false, held: 0, moving: false, done: null, busy: false };
  let camera = 0, frame, last, move = "", idle, free;
  const wide = () => 48 * (size.zoom ?? 3);
  const end = () => Math.max(60, scene.offsetWidth - wide() - 30);
  const clamp = (x, low, high) => Math.max(low, Math.min(high, x));

  function act(next, again = true) {
    if (!again && move === next) return;
    move = next;
    play(figure.querySelector("canvas"), catalog, normalizeLook(catalog, look()), next);
  }
  function place() {
    figure.style.setProperty("transform", `translateX(${Math.round(actor.x)}px)`);
    if (!words_.hidden) placeWords();
  }
  function placeWords() {
    const middle = actor.x + wide() / 2, width = words_.offsetWidth;
    // The words belong to whoever says them, so they leave the page together.
    words_.classList.toggle("away", middle < node.scrollLeft - 10 || middle > node.scrollLeft + node.clientWidth + 10);
    const left = clamp(middle - width / 2, node.scrollLeft + 8, Math.max(node.scrollLeft + 8, node.scrollLeft + node.clientWidth - width - 8));
    words_.style.setProperty("transform", `translateX(${Math.round(left)}px)`);
  }

  /** Walk to a place. `within` bounds the time in milliseconds; `follow` takes the camera along. Resolves on arrival. */
  function walk(x, { within = 0, follow = false } = {}) {
    const goal = clamp(x, 10, end()), distance = Math.abs(goal - actor.x);
    actor.done?.();
    actor.held = 0;
    if (follow) { actor.follow = true; camera = node.scrollLeft; }
    if (calm.matches || gone) {
      actor.x = goal; actor.goal = null; actor.done = null;
      place();
      if (follow) { node.scrollLeft = goal + wide() / 2 - node.clientWidth / 2; actor.follow = false; }
      return Promise.resolve();
    }
    // Far places are reached in about a second and a half, near ones at a walk.
    actor.speed = within ? Math.max(KEYS, distance / (within / 1000)) : follow ? clamp(distance / 1.4, 300, HURRY) : actor.busy ? clamp(distance / 2.5, 260, HURRY) : STROLL;
    actor.goal = goal;
    return new Promise((resolve) => { actor.done = () => { actor.done = null; resolve(); }; start(); });
  }
  function start() { if (frame === undefined) { last = undefined; frame = requestAnimationFrame(step); } }
  function step(now) {
    frame = undefined;
    if (gone) return;
    const time = Math.min(0.25, last === undefined ? 0.016 : (now - last) / 1000);
    last = now;
    let moving = false;
    if (actor.held) {
      const x = clamp(actor.x + actor.held * KEYS * time, 10, end());
      moving = true;
      actor.x = x;
    } else if (actor.goal !== null) {
      const left = actor.goal - actor.x, by = actor.speed * time;
      if (Math.abs(left) <= by) { actor.x = actor.goal; actor.goal = null; } else { actor.x += Math.sign(left) * by; moving = true; }
    }
    if (moving !== actor.moving) { actor.moving = moving; act(moving ? "walk" : "idle"); }
    let settling = false;
    if (actor.follow) {
      const goal = clamp(actor.x + wide() / 2 - node.clientWidth / 2, 0, node.scrollWidth - node.clientWidth), by = (goal - camera) * Math.min(1, time * 7);
      settling = Math.abs(goal - camera) > 1;
      camera = settling ? camera + by : goal;
      node.scrollLeft = camera;
      if (!settling && !moving) actor.follow = false;
    }
    place();
    if (!moving && actor.goal === null) actor.done?.();
    if (moving || settling) start(); else last = undefined;
  }

  /** When the reader looks somewhere else, the companion comes along after a moment. */
  function comeAlong() {
    if (actor.busy || actor.held || actor.goal !== null || gone || !active()) return;
    const left = node.scrollLeft, right = left + node.clientWidth;
    if (actor.x >= left && actor.x + wide() <= right) return;
    const fromLeft = actor.x < left;
    // From far away it does not cross the whole room; it steps in at the edge.
    actor.x = fromLeft ? Math.max(actor.x, left - wide() - 40) : Math.min(actor.x, right + 40);
    actor.speed = 0;
    void walk(fromLeft ? left + node.clientWidth * 0.18 : right - node.clientWidth * 0.18 - wide(), { within: 900 });
  }
  let ticking = false;
  node.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; here(); if (!words_.hidden) placeWords(); }); }
    tip.hidden = true;
    if (actor.follow) return;
    clearTimeout(free);
    free = setTimeout(comeAlong, 450);
  }, { passive: true });
  const letGo = () => { actor.follow = false; };
  node.addEventListener("wheel", (event) => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return void letGo();
    // A long paper on the wall scrolls by itself until its end is reached.
    const long = event.target.closest?.(".scrolls");
    if (long && (event.deltaY > 0 ? long.scrollTop + long.clientHeight < long.scrollHeight - 1 : long.scrollTop > 0)) return;
    event.preventDefault();
    letGo();
    node.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 32 : 1);
  }, { passive: false });
  node.addEventListener("touchstart", letGo, { passive: true });

  // Drag the room with the mouse, as one would drag a map. A drag does not open the book it started on.
  let grab = null, dragged = false;
  node.addEventListener("pointerdown", (event) => { dragged = false; if (event.pointerType === "mouse" && event.button === 0) grab = { x: event.clientX, left: node.scrollLeft }; });
  const drag = (event) => {
    if (!grab) return;
    if (!event.buttons) { grab = null; node.classList.remove("dragging"); return; }
    if (Math.abs(event.clientX - grab.x) > 6) { dragged = true; letGo(); node.classList.add("dragging"); }
    if (dragged) node.scrollLeft = grab.left - (event.clientX - grab.x);
  };
  const drop = () => { grab = null; node.classList.remove("dragging"); };
  node.addEventListener("dragstart", (event) => event.preventDefault());
  node.addEventListener("click", (event) => {
    if (dragged) { event.preventDefault(); event.stopPropagation(); dragged = false; return; }
    const x = event.clientX - node.getBoundingClientRect().left + node.scrollLeft;
    if (event.target.closest("a, button")) return;
    const box = figure.getBoundingClientRect();
    if (event.clientX > box.left + box.width * 0.2 && event.clientX < box.right - box.width * 0.2 && event.clientY > box.top + box.height * 0.1 && event.clientY < box.bottom) return void onCompanion();
    if (!actor.busy) void walk(x - wide() / 2, { within: 900 });
  }, true);

  let heldFrom = 0;
  /** Arrow keys walk while no window is open and nothing is being typed. */
  const keys = (event) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!way || event.ctrlKey || event.metaKey || event.altKey || (!active() && event.type === "keydown")) return;
    if (event.type === "keyup") {
      if (actor.held !== way) return;
      actor.held = 0;
      // A short tap is a step, however few pictures a second the screen draws.
      if (Math.abs(actor.x - heldFrom) < STEP) void walk(heldFrom + way * STEP, { within: 1, follow: true }); else start();
      return;
    }
    if (document.querySelector("dialog[open]") || event.target.closest?.("input, textarea, select") || actor.busy) return;
    event.preventDefault();
    if (calm.matches) return void walk(actor.x + way * 160, { follow: true });
    actor.done?.();
    if (!actor.follow) { actor.follow = true; camera = node.scrollLeft; }
    actor.goal = null;
    if (actor.held !== way) heldFrom = actor.x;
    actor.held = way;
    start();
  };
  const still = () => { actor.held = 0; };

  // ---- a sign with the full title over the book under the pointer ----

  const showTip = (event) => {
    const link = event.target.closest?.("a.spine");
    if (!link) { tip.hidden = true; return; }
    tip.replaceChildren(el("strong", {}, link.dataset.title), el("span", {}, link.dataset.kind));
    tip.hidden = false;
    const at = link.getBoundingClientRect(), around = node.getBoundingClientRect();
    tip.style.setProperty("left", `${clamp(at.left - around.left + at.width / 2 - tip.offsetWidth / 2, 8, around.width - tip.offsetWidth - 8)}px`);
    tip.style.setProperty("top", `${Math.max(8, at.top - around.top - tip.offsetHeight - 10)}px`);
  };
  node.addEventListener("scroll", () => { tip.hidden = true; }, true);
  node.addEventListener("pointerover", (event) => { if (event.pointerType === "mouse") showTip(event); });
  node.addEventListener("focusin", (event) => { if (event.target.matches?.("a.spine:focus-visible")) showTip(event); });
  for (const type of ["pointerleave", "focusout"]) node.addEventListener(type, () => { tip.hidden = true; });

  for (const [type, listener] of [["pointermove", drag], ["pointerup", drop], ["keydown", keys], ["keyup", keys], ["blur", still]]) addEventListener(type, listener);
  let known = "";
  const resized = new ResizeObserver(() => {
    const now = `${node.clientWidth} ${node.clientHeight}`;
    if (!node.isConnected || now === known) return;
    const first = known === "", old = JSON.stringify(size);
    known = now;
    if (first || JSON.stringify(measure()) !== old) fill(); else here();
  });
  resized.observe(node);

  /** Left alone, the companion strolls about the part of the room in view, and reads; at night it mostly reads. */
  function live(night = () => false) {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (gone) return;
      if (!actor.busy && active() && !document.hidden && !calm.matches && !actor.moving && !document.querySelector("dialog[open]")) {
        if (!night() && Math.random() < 0.6) void walk(node.scrollLeft + 20 + Math.random() * Math.max(0, node.clientWidth - wide() - 40));
        else act(Math.random() < 0.75 ? "read" : "idle");
      }
      live(night);
    }, 5000 + Math.random() * 7000);
  }

  function say(...parts) {
    words_.querySelector("span").replaceChildren(...parts);
    words_.hidden = parts.length === 0;
    if (parts.length) placeWords();
  }
  const find = (key) => cases.querySelector(`.case a[data-key="${CSS.escape(key)}"]`);

  /** Take a book to its shelf. `shelved` puts it there and is called when the companion stands in front of the place. */
  async function carry(color, area, shelved) {
    const spot = spots().find((candidate) => candidate.dataset.area === area);
    if (!calm.matches && spot) {
      const carried = drawn(spine({ width: 15, height: 20, color, pattern: 1 }), PIXEL, { class: "carried" });
      figure.append(carried);
      // It stays in sight: when the shelf is far away, the companion walks towards it and is back when it is done.
      await walk(clamp(spot.offsetLeft + 60, node.scrollLeft + 20, Math.max(node.scrollLeft + 20, node.scrollLeft + node.clientWidth - wide() - 20)));
      carried.remove();
    }
    shelved();
  }

  return {
    node, map, tip, actor, fill, walk, act, say, live, find, carry, wait,
    light(phase) { scene.dataset.light = phase; },
    /** While the companion is in a conversation window, it is not in the room as well. */
    absent(away) { figure.hidden = away; if (away) say(); },
    close() {
      gone = true;
      clearTimeout(idle); clearTimeout(free);
      resized.disconnect(); near.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
      actor.done?.();
      for (const [type, listener] of [["pointermove", drag], ["pointerup", drop], ["keydown", keys], ["keyup", keys], ["blur", still]]) removeEventListener(type, listener);
    }
  };
}
