// The moving picture at the top of each page: fine threads, on Home with the AI cube and a hand. It also draws the journey on Home.
import * as THREE from "./lib/three.module.min.js";
import { makeRenderer, light, pace, steps, hold, resting, smooth, COLOUR } from "./studio.js";
import { makeThreads, SHAPES } from "./threads.js";
import { makeCube, makeGlow, makeHand, makeSpecks } from "./core.js";
import { makeCompany } from "./company.js";
import { makeHouse, CORE } from "./house.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
for (const el of document.querySelectorAll("[data-rope]")) {
  const trip = el.dataset.rope === "trip";
  if (trip && calm.matches) continue;
  try { start(el, trip); } catch (e) { el.classList.add("plain"); console.info("3D is not available, using the flat drawing.", e.message); }
}

function start(hero, trip) {
  const area = hero.querySelector(".knot,.space") || hero, shape = hero.dataset.rope, home = shape === "knot", hello = shape === "cord", grows = shape === "grow", works = shape === "coil", POINTS = 700, TAU = Math.PI * 2;
  const renderer = makeRenderer(), canvas = renderer.domElement; canvas.className = "rope";
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 0, -1, -3000, 3000), value = v => ({ value: v });
  const U = { box: value(new THREE.Vector4()), pull: value(new THREE.Vector4()), core: value(new THREE.Vector3(0, 0, 1)), full: value(new THREE.Vector2()), finger: value(new THREE.Vector2(-999, -999)), from: value([0, 1, 2, 3, 4].map(() => new THREE.Vector2())),
    clock: value(0), turn: value(.4), tilt: value(.15), straight: value(0), slim: value(2), pluck: value(0), pluckAt: value(.5), touch: value(0), way: value(0), last: value(5), near: value(300), ratio: value(1), lit: value(1), roads: value(null) };
  const small = innerWidth < 700, threads = makeThreads(SHAPES[shape], ...(home ? [small ? 110 : 190, small ? 240 : 340] : trip ? [small ? 28 : 44, small ? 480 : 640] : [small ? 80 : 130, small ? 170 : 260]), U);
  scene.add(threads);

  const broad = () => innerWidth >= 900 || innerWidth > innerHeight * 1.2; // Three rooms side by side, or two on a narrow screen.
  function raise() { const core = house?.core || makeCube(renderer), old = house; house = Object.assign(makeHouse(U.ratio, broad()), { core, broad: broad() }); scene.add(house, core); if (old) { scene.remove(old); for (const m of old.children) { m.geometry.dispose(); m.material.dispose(); m.material.uniforms.map?.value.dispose(); } } }
  let cube, glow, specks, hand, company, firms = [], house, signs = [], hot = -1, beads = [];
  if (home) {
    light(renderer, scene, false);
    cube = makeCube(renderer); glow = makeGlow(); specks = makeSpecks(small ? 40 : 70, U); company = makeCompany(U.ratio); scene.add(glow, specks, company, cube); glow.material.uniforms.full = U.full;
    beads = [0, 1, 2].map(i => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhysicalMaterial({ roughness: .4, clearcoat: 1, clearcoatRoughness: .04, envMap: cube.material.envMap, transparent: true, color: COLOUR[i ? "accent" : "main"] })); b.visible = false; b.renderOrder = 3; scene.add(b); return b; });
  }
  if (grows) { // Three firms from small to large, each with its own cube.
    light(renderer, scene, false); let around;
    firms = [0, 1, 2].map(i => { const firm = makeCompany(U.ratio, i), c = makeCube(renderer, around); around = c.material.envMap; firm.core = c; scene.add(firm, c); return firm; });
  }
  if (works) { // An office with six rooms. Every room has a link in the page.
    light(renderer, scene, false); raise(); signs = [...hero.querySelectorAll(".rooms a")];
    signs.forEach((a, i) => { for (const e of ["pointerenter", "focus"]) a.addEventListener(e, () => { hot = i; dirty = true; }); for (const e of ["pointerleave", "blur"]) a.addEventListener(e, () => { hot = -1; dirty = true; }); });
  }
  if (home || hello) makeHand(hello ? "lib/hello.bin" : "lib/hand.bin", U.ratio).then(h => { hand = h; scene.add(h); dirty = true; }).catch(() => {});
  hero.prepend(canvas); hero.classList.add("live");
  const step = trip ? steps(hero.closest(".show")) : null;

  const speed = pace(() => { drawn = ""; dirty = true; });
  let dirty = true, W = 1, H = 1, box = { x: 0, y: 0, w: 1, h: 1 }, stops = null, faded = "", kept = false;
  // The canvas covers the whole picture. When someone zooms in with two fingers, it covers only the part on screen, at full sharpness.
  let part = [0, 0, 1, 1], drawn = "", zoom = 1, zoomSeen = 1, since = 0;
  function frame(h) {
    const v = window.visualViewport, z = v ? v.scale : 1, sharp = z < 1.05 ? 1 : z, now = performance.now();
    if (Math.abs(z - zoomSeen) > .01) { zoomSeen = z; since = now; dirty = true; if (z < zoom) zoom = 1; } // Zooming out shows the whole picture at once.
    else if (zoom !== sharp) { if (now - since > 150) zoom = sharp; else dirty = true; }
    if (zoom > 1) { const edge = 24, w = Math.min(W, Math.ceil(v.width) + edge * 2), t = Math.min(H, Math.ceil(v.height) + edge * 2); part = [Math.max(0, Math.min(W - w, v.offsetLeft - h.left - edge)), Math.max(0, Math.min(H - t, v.offsetTop - h.top - edge)), w, t]; } else part = [0, 0, W, H];
    const [x, y, w, t] = part, most = Math.sqrt((W < 700 ? 2.4e6 : 5.4e6) / (w * t)), ratio = zoom > 1 ? Math.min(devicePixelRatio * zoom, most) : speed.ratio(Math.min(most, 3)), key = [w, t, ratio.toFixed(3)].join();
    if (key !== drawn) { drawn = key; U.ratio.value = ratio; renderer.setPixelRatio(ratio); renderer.setSize(w, t, false); canvas.style.setProperty("width", w + "px", "important"); canvas.style.setProperty("height", t + "px", "important"); }
    canvas.style.translate = `${x}px ${y}px`; camera.left = x; camera.right = x + w; camera.top = -y; camera.bottom = -y - t; camera.updateProjectionMatrix(); if (glow) glow.material.uniforms.view.value.set(x, y, w, t);
  }
  function measure() {
    const h = hero.getBoundingClientRect(), a = area.getBoundingClientRect();
    W = h.width; H = h.height; U.full.value.set(W, H); frame(h);
    // While the threads are pulled straight, the start stays where it was.
    if (!(home && goal && kept)) {
      box = { x: 0, y: a.top - h.top, w: W, h: a.height, edge: a.left - h.left }; U.box.value.set(0, box.y, W, box.h); U.near.value = box.h; kept = true;
      const wide = W >= 1000;
      if (home) {
        const unit = Math.max(78, Math.min(175, box.h * .36, W * .26)); U.core.value.set(W * (wide ? .7 : .6), box.y + box.h * (wide ? .42 : .36), unit);
        hero.querySelectorAll(".mess li").forEach((li, i) => U.from.value[i].set(li.offsetLeft + li.offsetWidth / 2, box.y + li.offsetTop + li.offsetHeight / 2));
      } else if (grows) {
        const unit = wide ? Math.min(W / 6.7, box.h * .5) : Math.min(W / 4.5, box.h * .23), at = wide ? [[.13, .74], [.4, .6], [.76, .42]] : [[.2, .86], [.42, .57], [.66, .25]]; U.core.value.set(0, 0, unit); at.forEach(([x, y], i) => U.from.value[i].set(W * x, box.y + box.h * y));
      } else if (works) { if (house.broad !== broad()) raise(); const unit = Math.min((W - (wide ? 80 : 34)) / (house.half * 2 + (house.broad ? 1.3 : .12)), box.h / (house.top + .56)); U.core.value.set(W / 2, box.y + box.h * (house.broad ? .465 : .485), Math.min(unit, 340));
      } else if (hello) U.core.value.set(W * (wide ? .74 : .5), box.y + box.h * .43, 100);
    }
    U.slim.value = W < 700 ? 2 : 2.6;
    if (!trip) { const end = Math.round(a.bottom - h.top - part[1]), fade = `linear-gradient(#000 ${end - 30}px,transparent ${end + 30}px)`; if (fade !== faded) { faded = fade; canvas.style.maskImage = canvas.style.webkitMaskImage = fade; } }
    const dots = [...hero.querySelectorAll(".panel:not([hidden]) .path i")].map(d => { const r = d.getBoundingClientRect(); return [r.left - h.left + r.width / 2, r.top - h.top + r.height / 2]; });
    stops = dots.length ? dots : null;
    if (stops) { const a = stops[0], b = stops[stops.length - 1], row = Math.abs(a[1] - b[1]) < 3; U.pull.value.set(a[0], a[1], b[0], b[1]); U.pull.value.z = row ? (stops[1][0] + 40) / (W + 80) : (stops[1][1] - a[1]) / (b[1] - a[1]); }
    if (trip) courses();
  }

  let turnTo = .4, tiltTo = .15, straight = 0, goal = 0, from = 0, pull = 1.5, touchTo = 0, way = 0; const handTo = [0, 0];

  /* The journey: one band takes six shapes. Each shape is a drawn line, cut into equal pieces. */
  let route = [], drawnFor = "";
  function trace(corners, bend) {
    const p = [corners[0]];
    for (let i = 1; i < corners.length - 1; i++) {
      const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
      const ra = Math.min(bend / la, .5), rc = Math.min(bend / lc, .5), from = b.map((v, k) => v + (a[k] - v) * ra), to = b.map((v, k) => v + (c[k] - v) * rc);
      for (let k = 0; k <= 10; k++) { const t = k / 10; p.push(b.map((v, n) => (1 - t) ** 2 * from[n] + 2 * t * (1 - t) * v + t * t * to[n])); }
    }
    p.push(corners[corners.length - 1]);
    const far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(...p[i].map((v, k) => v - p[i - 1][k])));
    const out = new Float32Array(POINTS * 4); let i = 1;
    for (let n = 0; n < POINTS; n++) {
      const want = far[far.length - 1] * n / (POINTS - 1); while (i < p.length - 1 && far[i] < want) i++;
      const t = (want - far[i - 1]) / (far[i] - far[i - 1] || 1); for (let k = 0; k < 3; k++) out[n * 4 + k] = p[i - 1][k] + (p[i][k] - p[i - 1][k]) * t;
    }
    return out;
  }
  function courses() {
    const button = hero.querySelector(".btn"), b = button.getBoundingClientRect(), h = hero.getBoundingClientRect(), wide = W >= 1000;
    const by = b.top - h.top + b.height / 2, key = [W, H, b.left, Math.round(button.offsetHeight + button.offsetTop), document.documentElement.lang].join();
    if (key === drawnFor && Math.abs(route.by - by) < 1) return; drawnFor = key;
    const cx = W * (wide ? .66 : .5), cy = H * (wide ? .4 : .32), s = wide ? Math.min(W * .25, H * .34) : Math.min(W * .4, H * .2); U.core.value.set(cx, cy, s); U.near.value = s;
    const draw = (list, bend = .17) => trace(list.map(([x, y, z = 0]) => [x === "in" ? -80 : x === "out" ? W + 80 : cx + x * s, cy + y * s, z * s]), bend * s);
    const round = [], loops = [];
    for (let i = 0; i <= 700; i++) { const u = i / 700, v = 2 * u - 1, l = (1 - v ** 4) ** 3; round.push([W * (.5 + .56 * v ** 3) + (cx - W / 2) * l + (.6 * Math.sin(u * 47 + 1) + .4 * Math.sin(u * 19 + 2)) * s * 1.25 * l, cy + (.6 * Math.cos(u * 47 + .2) + .4 * Math.sin(u * 29 + .6)) * s * .8 * l, (.7 * Math.sin(u * 38) + .3 * Math.cos(u * 23 + 1)) * s * .7 * l]); }
    // An endless loop: one and a quarter turns through a lying eight.
    for (let i = 0; i <= 150; i++) { const k = i / 150, a = -Math.PI * .75 + k * TAU * 1.25, q = 1 + Math.sin(a) ** 2; loops.push([1.05 * Math.cos(a) / q, -1.25 * Math.sin(a) * Math.cos(a) / q, (k - .5) * .7]); }
    route = [
      trace(round, 1),
      draw([["in", -.1], [-.8, -.1], [-.8, -.6], [.8, -.6], [.8, .36], [-.05, .36], [-.42, .74], [-.42, .36], [-.8, .36, -.1], [-.8, -.1, -.24], ["out", -.1, -.24]], .2),
      draw([["in", .08], [-.72, .08], [-.18, .6], [.78, -.62], ["out", -.62]], .14),
      draw([["in", .36], [-.8, .36], [-.8, .04], [-.27, .04], [-.27, -.28], [.27, -.28], [.27, -.6], [.8, -.6], ["out", -.6]], .13),
      draw([["in", loops[0][1], loops[0][2]], [-1.3, loops[0][1], loops[0][2]], ...loops, ["out", loops[150][1], loops[150][2]]], .08),
      trace([[b.right - h.left, by, 0], [W + 80, by, 0]], 1)
    ];
    route.by = by; const all = [...route, trace([[-80, cy, 0], [W + 80, cy, 0]], 1)];
    if (!U.roads.value) U.roads.value = new THREE.DataTexture(new Float32Array(POINTS * 4 * all.length), POINTS, all.length, THREE.RGBAFormat, THREE.FloatType);
    all.forEach((r, i) => U.roads.value.image.data.set(r, i * POINTS * 4)); U.roads.value.needsUpdate = true; U.last.value = route.length - 1;
  }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), glows = [1, 1, 1, 1, 1, 1], mirror = new THREE.Matrix4();
  function pose(clock, moving) {
    const core = U.core.value, turn = U.turn.value - .4, tilt = U.tilt.value - .15, german = document.documentElement.lang === "de" ? 1 : 0;
    for (const c of [cube, house?.core, ...firms.map(f => f.core)]) if (c) c.look.german.value = german;
    if (home) {
      // First the business, then AI: the company grows, the cube comes down into the hall, the lights go on.
      const t = moving ? clock : 99, show = smooth(t / 1.3), drop = smooth((t - 1.1) / 1.1), lit = smooth((t - 2) / .8), unit = core.z, bob = Math.sin(clock * .9) * unit * .02;
      const first = from === 0, on = goal ? (first ? smooth((straight - .3) / .55) : 1) : 0, gone = goal ? smooth(first ? straight * 2.6 : 1) : 0; U.lit.value = goal ? Math.max(lit, on) : lit;
      E.set(.44 + tilt * .7, -.52 + Math.sin(clock * .4) * .05 + turn, 0); Q.setFromEuler(E); P.set(core.x, -(core.y + unit * .34 + bob + gone * 50), 60);
      const c = company.look; c.put_.value.compose(P, Q, S.setScalar(unit)); c.unit.value = unit; c.show.value = show; c.lit.value[0] = lit * (1 + .04 * Math.sin(clock * 1.7)); c.land.value = drop ** 3 * (1 - on); c.see.value = 1 - gone; company.visible = gone < 1;
      const home3 = S.copy(company.heart).setY(company.heart.y + (1 - drop) * 1.25).applyMatrix4(c.put_.value), size = unit * company.cube * (1 - on) + Math.min(44, W < 700 ? 38 : 44) * on, to = stops ? stops[1] : [core.x, core.y];
      cube.visible = drop > 0 || on > 0; cube.position.set(home3.x + (to[0] - home3.x) * on, home3.y + (-to[1] - home3.y) * on + Math.sin(Math.PI * on) * 60, home3.z + (200 - home3.z) * on); cube.scale.setScalar(size * Math.max(on, Math.min(1, drop * 4))); cube.look.size.value = size;
      cube.rotation.set(E.x * (1 - on) + .3 * on, E.y * (1 - on) - .4 * on + (on + 1 - drop) * TAU, 0); cube.updateMatrix(); cube.look.turned.value.extractRotation(cube.matrix); cube.look.heat.value = 1 + .3 * Math.sin(clock * 1.7);
      glow.material.uniforms.spot.value.set(core.x, core.y, unit * .95); glow.material.uniforms.power.value = lit * (1 - gone); specks.material.uniforms.power.value = lit * (1 - gone); glow.visible = specks.visible = gone < 1;
      if (hand) {
        const big = unit * 1.5; hand.visible = gone < 1; hand.look.unit.value = big; hand.look.see.value = (1 - gone) * smooth(t / .8); hand.look.grip.value = .5 - .5 * Math.cos(clock * .55) + U.touch.value * .25;
        E.set(.62 + tilt * .25, .34 + Math.max(-.5, Math.min(.5, turn)) * .25, -.3 + Math.sin(clock * .45) * .015, "ZXY"); P.set(core.x + big * (W >= 1000 ? .3 : .22), -(core.y + unit * 1.42 + bob * .6 + gone * 60), -160);
        hand.look.put_.value.compose(P, Q.setFromEuler(E), S.setScalar(big)); E.order = "XYZ"; hand.look.lamp.value.set(core.x, -core.y - unit * .3, 40, unit * 1.05 * (.4 + .6 * lit));
      }
      beads.forEach((b, i) => { const at = stops && stops[i ? i + 1 : 0], pop = at && goal ? smooth((straight - .5 - i * .12) * 6) : 0; b.visible = pop > .01; if (b.visible) { b.position.set(at[0], -at[1], 100); b.scale.setScalar(11 * pop * (1 + .35 * Math.sin(pop * Math.PI))); } });
    }
    firms.forEach((firm, i) => {
      const t = moving ? clock - .2 - i * .5 : 99, unit = core.z, at = U.from.value[i], c = firm.look, lit = smooth((t - 1.4) / .7), drop = smooth((t - .6) / 1), cube = firm.core, size = unit * firm.cube;
      E.set(.44 + tilt * .7, -.52 + Math.sin(clock * .4 + i) * .05 + turn, 0); c.put_.value.compose(P.set(at.x, -at.y - unit * .1 + Math.sin(clock * .8 + i * 1.7) * unit * .025, 200 - i * 100), Q.setFromEuler(E), S.setScalar(unit)); c.unit.value = unit; c.show.value = smooth(t / 1.1); c.lit.value[0] = lit; c.land.value = drop ** 3;
      cube.visible = drop > 0; cube.position.copy(firm.heart).setY(firm.heart.y + (1 - drop) * 1.5).applyMatrix4(c.put_.value); cube.scale.setScalar(size * Math.min(1, drop * 3)); cube.look.size.value = size; cube.rotation.set(E.x, E.y + (1 - drop) * TAU, 0); cube.updateMatrix(); cube.look.turned.value.extractRotation(cube.matrix); cube.look.heat.value = 1;
    });
    if (house) { // Monday morning: the house is built, the cube starts, then the lights go on in one room after another.
      const t = moving ? clock : 99, unit = core.z, c = house.look, cube = house.core, size = unit * house.cube, drop = smooth((t - 1) / .7);
      E.set(.2 + tilt * .35, -.3 + Math.sin(clock * .35) * .025 + Math.max(-.42, Math.min(.42, turn)), 0); Q.setFromEuler(E); const middle = V.set(0, house.top / 2 + .06, 0).multiplyScalar(unit).applyQuaternion(Q); c.put_.value.compose(P.set(core.x - middle.x, -core.y - middle.y, 60), Q, S.setScalar(unit));
      c.unit.value = unit; c.clock.value = clock; c.show.value = smooth(t / 1.2); c.land.value = 1; for (let i = 0; i < 6; i++) { const own = i === CORE, go = own ? smooth((t - 1.5) / .5) : smooth((t - 1.9 - i * .32) / .7); c.flow.value[i] = go; const on = own ? go : smooth((t - 2.4 - i * .32) / .45); glows[i] += ((hot < 0 ? 1 : hot === i ? 1.25 : own ? 1 : .3) - glows[i]) * (moving ? .14 : 1); if (Math.abs(glows[i] - 1) > .004) dirty = true; c.lit.value[i] = on * glows[i]; }
      cube.visible = drop > 0; cube.position.copy(house.heart).setY(house.heart.y + (1 - drop) * .16 + Math.sin(clock * 1.1) * .008).applyMatrix4(c.put_.value); cube.scale.setScalar(size * Math.max(.001, drop)); cube.look.size.value = size; cube.rotation.set(E.x, E.y + (1 - drop) * TAU / 2, 0); cube.updateMatrix(); cube.look.turned.value.extractRotation(cube.matrix); cube.look.heat.value = 1 + .25 * Math.sin(clock * 1.7);
      signs.forEach((a, i) => { V.set(...house.signs[i]).applyMatrix4(c.put_.value); a.style.setProperty("--x", (V.x - box.edge).toFixed(1) + "px"); a.style.setProperty("--y", (-V.y - box.y).toFixed(1) + "px"); });
    }
    if (hello && hand) {
      const unit = Math.min(box.h * .37, W * .42), wave = Math.sin(clock * 2.1) * .16 * (.55 + .45 * Math.sin(clock * .5)); hand.look.unit.value = unit; hand.look.warm.value = 0; hand.look.grip.value = .5 + .5 * Math.sin(clock * 2.1 + 1);
      E.set(0, turn * .6, -Math.PI / 2 + wave + tilt * .2, "ZYX"); Q.setFromEuler(E); mirror.makeRotationX(Math.PI / 2); hand.look.fade.value.set(.85, 1.5); M.compose(P.set(core.x, -core.y, 0), Q, S.setScalar(unit)); hand.look.put_.value.copy(M).multiply(mirror); hand.look.lamp.value.set(0, 0, 1e5, 1);
    }
  }

  let went = null, settle = 0, held = null, spin = 0, trail = [], shown = true, last = performance.now(), seen;
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000), u = U, clock = u.clock; last = now;
    const moving = !resting(); if (moving !== went) { went = moving; dirty = true; }
    if (moving) clock.value += dt;
    if (straight !== goal) { straight = moving ? Math.min(goal, straight + dt / pull) : goal; hero.style.setProperty("--pull", straight); dirty = true; }
    // The first pick pulls the mess straight. Later picks only loosen the line for a moment.
    u.straight.value = from === 0 ? straight : 1 - .3 * Math.sin(Math.PI * (straight - from) / (1 - from)) ** 2;
    if (moving && shown) speed.frame(dt * 1000);
    if (trip && shown) { const want = hold(step(), .2); way = moving ? way + (want - way) * Math.min(1, dt * 9) : want; if (Math.abs(way - want) < .001) way = want; if (way !== u.way.value) settle = now + 900; if (now < settle) dirty = true; u.way.value = way; hero.closest(".show").dataset.drawn = way; }
    if (!held) {
      turnTo += spin * dt; spin *= Math.exp(-dt * 1.5);
      if (home || hello || trip || grows || works) { const rest = .4 + (home || grows ? Math.round((turnTo - .4) / TAU) * TAU : 0); if (Math.abs(spin) < 2) turnTo += (rest - turnTo) * Math.min(1, dt * 2.2); } // The cube always comes back to its front.
    }
    u.turn.value += (turnTo - u.turn.value) * (held || Math.abs(spin) > .2 ? .4 : .08); u.tilt.value += (tiltTo - u.tilt.value) * .08;
    u.touch.value += (touchTo - u.touch.value) * .09; u.finger.value.x += (handTo[0] - u.finger.value.x) * .22; u.finger.value.y += (handTo[1] - u.finger.value.y) * .22;
    u.pluck.value *= Math.exp(-dt * 2.4); if (u.pluck.value < .2) u.pluck.value = 0;
    if (shown && (dirty || moving)) {
      dirty = false; measure(); pose(clock.value, moving); renderer.render(scene, camera);
      hero.dataset.drawn = straight === goal ? "rest" : "moving";
    }
    requestAnimationFrame(tick);
  }
  if (hero.querySelector(".knot.clear")) goal = 1;
  measure(); requestAnimationFrame(tick);
  seen = new IntersectionObserver(e => { shown = e[0].isIntersecting; dirty = true; }); seen.observe(hero);
  const sized = new ResizeObserver(() => { dirty = true; }); sized.observe(hero); sized.observe(area);
  if (trip) addEventListener("scroll", () => { dirty = true; }, { passive: true });
  addEventListener("said", () => { dirty = true; });
  if (window.visualViewport) for (const what of ["resize", "scroll"]) visualViewport.addEventListener(what, () => { dirty = true; });
  hero.addEventListener("pick", e => { goal = 1; from = straight = e.detail.first ? 0 : .32; pull = e.detail.first ? 1.9 : 1.6; hero.style.setProperty("--pull", straight); measure(); dirty = true; });

  hero.addEventListener("pointerleave", () => { touchTo = 0; });
  // Touch to push, move to tilt, drag to spin, brush the straight line to pluck it.
  hero.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) { held = [e.clientX, turnTo]; spin = 0; trail = [[e.timeStamp, e.clientX]]; } });
  addEventListener("pointerup", e => { // A flick keeps turning and slows down, like a real object.
    if (held && trail.length > 1 && !resting()) spin = Math.max(-14, Math.min(14, (e.clientX - trail[0][1]) / Math.max(8, e.timeStamp - trail[0][0]) * 8)); held = null;
  }); addEventListener("pointercancel", () => { held = null; });
  hero.addEventListener("pointermove", e => {
    if (resting()) return;
    const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (touchTo === 0 && U.touch.value < .05) U.finger.value.set(x, y);
    handTo[0] = x; handTo[1] = y; touchTo = 1;
    if (held) { turnTo = held[1] + (e.clientX - held[0]) * .008; trail.push([e.timeStamp, e.clientX]); trail = trail.filter(t => e.timeStamp - t[0] < 90); }
    tiltTo = .15 + (y / H - .5) * .7;
    if (straight === 1 && stops) {
      const row = Math.abs(stops[0][1] - stops[stops.length - 1][1]) < 3, off = row ? y - stops[0][1] : x - stops[0][0];
      if (Math.abs(off) < 22 && U.pluck.value < 6) { U.pluck.value = 20; U.pluckAt.value = row ? x / W : (y - stops[0][1]) / (stops[stops.length - 1][1] - stops[0][1]); }
    }
  });
}
