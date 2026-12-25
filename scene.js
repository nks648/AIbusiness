// The 3D rope. It draws on a canvas over the page header and follows the pointer.
import * as THREE from "./lib/three.module.min.js";
import { makeRenderer, light, pace, steps, hold, resting, smooth, gloss, COLOUR } from "./studio.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
for (const el of document.querySelectorAll("[data-rope]")) {
  const trip = el.dataset.rope === "trip";
  if (trip && calm.matches) continue;
  try { start(el, trip); } catch (e) { console.info("3D is not available, using the flat drawing."); }
}

function start(hero, trip) {
  const area = hero.querySelector(".knot,.space") || hero;
  const shape = hero.dataset.rope, RINGS = trip ? 760 : 620, SIDES = 14, TAU = Math.PI * 2;
  const renderer = makeRenderer();
  const canvas = renderer.domElement;
  canvas.className = "rope";
  hero.prepend(canvas);
  hero.classList.add("live");
  const step = trip ? steps(hero.closest(".show")) : null;

  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 0, -1, -3000, 3000);

  const sun = light(renderer, scene);

  const place = new Float32Array(RINGS * SIDES * 3), facing = new Float32Array(place.length), paint = new Float32Array(place.length);
  const faces = [];
  for (let r = 0; r < RINGS - 1; r++) for (let s = 0; s < SIDES; s++) {
    const a = r * SIDES + s, b = r * SIDES + (s + 1) % SIDES;
    faces.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
  }
  const tube = new THREE.BufferGeometry();
  tube.setAttribute("position", new THREE.BufferAttribute(place, 3).setUsage(THREE.DynamicDrawUsage));
  tube.setAttribute("normal", new THREE.BufferAttribute(facing, 3).setUsage(THREE.DynamicDrawUsage));
  tube.setAttribute("color", new THREE.BufferAttribute(paint, 3));
  tube.setIndex(faces);
  const rope = new THREE.Mesh(tube, new THREE.MeshPhysicalMaterial({ ...gloss, vertexColors: true, side: THREE.DoubleSide }));
  rope.castShadow = rope.receiveShadow = true; rope.frustumCulled = false;
  scene.add(rope);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: .17 }));
  floor.receiveShadow = true; scene.add(floor);
  const beads = [0, 1, 2, 3].map(() => {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshPhysicalMaterial(gloss));
    bead.castShadow = true; bead.visible = false; scene.add(bead); return bead;
  });

  const speed = pace(() => { W = 1; dirty = true; });
  let dirty = true, W = 1, H = 1, box = { x: 0, y: 0, w: 1, h: 1 }, thick = 20, stops = null;
  let faded = "";
  function measure() {
    const h = hero.getBoundingClientRect(), a = area.getBoundingClientRect();
    if (Math.abs(W - h.width) > .5 || Math.abs(H - h.height) > .5) {
      W = h.width; H = h.height;
      renderer.setPixelRatio(speed.ratio(W < 700 ? 1.6 : 2));
      renderer.setSize(W, H, false);
      camera.right = W; camera.bottom = -H; camera.updateProjectionMatrix();
      floor.scale.set(W * 1.4, H * 1.4, 1); floor.position.set(W / 2, -H / 2, trip ? -105 : -190);
      sun.position.set(W / 2 - 350, -H / 2 + 700, 900); sun.target.position.set(W / 2, -H / 2, 0);
      const reach = Math.max(W, H) * .75;
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 3000 });
      sun.shadow.camera.updateProjectionMatrix();
    }
    box = { x: 0, y: a.top - h.top, w: W, h: a.height };
    // The picture fades out below its own area, so no shadow runs behind the text.
    if (!trip) { const end = Math.round(box.y + box.h), fade = `linear-gradient(#000 ${end - 24}px,transparent ${end + 26}px)`; if (fade !== faded) { faded = fade; canvas.style.maskImage = canvas.style.webkitMaskImage = fade; } }
    thick = Math.max(9, Math.min(trip ? 24 : 27, W * (trip && W < 700 ? .026 : .019)));
    const dots = [...hero.querySelectorAll(".panel:not([hidden]) .path i")].map(d => {
      const r = d.getBoundingClientRect(); return [r.left - h.left + r.width / 2, r.top - h.top + r.height / 2];
    });
    stops = dots.length ? dots : null;
    if (trip) courses();
  }

  // Blue and ink, with one short accent piece.
  function colours() {
    const ink = new THREE.Color(COLOUR.ink), main = new THREE.Color(COLOUR.main), accent = new THREE.Color(COLOUR.accent), mix = new THREE.Color();
    for (let r = 0; r < RINGS; r++) {
      const v = r / (RINGS - 1);
      mix.copy(ink).lerp(main, .5 + .5 * Math.sin(v * 15)).lerp(accent, smooth((.05 - Math.abs(v - .56)) * 90));
      for (let s = 0; s < SIDES; s++) mix.toArray(paint, (r * SIDES + s) * 3);
    }
    tube.attributes.color.needsUpdate = true;
    beads.forEach((b, i) => b.material.color.copy(i === 2 ? accent : ink));
    dirty = true;
  }

  let turn = .4, tilt = .15, turnTo = .4, tiltTo = .15, clock = 0, straight = 0, goal = 0, pull = 1.5, pluck = 0, pluckAt = .5;
  let touch = 0, touchTo = 0; const hand = [0, 0], handTo = [0, 0];
  const line = Array.from({ length: RINGS }, () => new THREE.Vector3());

  /* The journey: one rope takes six shapes. Each shape is a drawn line, cut into equal pieces. */
  let route = [], straightWay, middle = [0, 0, 1], drawnFor = "", way = 0;
  function trace(corners, bend) {
    const p = [corners[0]];
    for (let i = 1; i < corners.length - 1; i++) {
      const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
      const ra = Math.min(bend / la, .5), rc = Math.min(bend / lc, .5), from = b.map((v, k) => v + (a[k] - v) * ra), to = b.map((v, k) => v + (c[k] - v) * rc);
      for (let k = 0; k <= 10; k++) { const t = k / 10; p.push(b.map((v, n) => (1 - t) ** 2 * from[n] + 2 * t * (1 - t) * v + t * t * to[n])); }
    }
    p.push(corners[corners.length - 1]);
    const far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(...p[i].map((v, k) => v - p[i - 1][k])));
    const out = new Float32Array(RINGS * 3); let i = 1;
    for (let n = 0; n < RINGS; n++) {
      const want = far[far.length - 1] * n / (RINGS - 1); while (i < p.length - 1 && far[i] < want) i++;
      const t = (want - far[i - 1]) / (far[i] - far[i - 1] || 1); for (let k = 0; k < 3; k++) out[n * 3 + k] = p[i - 1][k] + (p[i][k] - p[i - 1][k]) * t;
    }
    return out;
  }
  function courses() {
    const button = hero.querySelector(".btn"), b = button.getBoundingClientRect(), h = hero.getBoundingClientRect(), wide = W >= 1000;
    const by = b.top - h.top + b.height / 2, key = [W, H, b.left, Math.round(button.offsetHeight + button.offsetTop), document.documentElement.lang].join();
    if (key === drawnFor && Math.abs(route.by - by) < 1) return; drawnFor = key;
    const cx = W * (wide ? .66 : .5), cy = H * (wide ? .4 : .32), s = wide ? Math.min(W * .25, H * .34) : Math.min(W * .4, H * .2); middle = [cx, cy, s];
    const draw = (list, bend = .17) => trace(list.map(([x, y, z = 0]) => [x === "in" ? -80 : x === "out" ? W + 80 : cx + x * s, cy + y * s, z * s]), bend * s);
    const round = [], loops = [];
    for (let i = 0; i <= 700; i++) { const u = i / 700, v = 2 * u - 1, l = (1 - v ** 4) ** 3; round.push([W * (.5 + .56 * v ** 3) + (cx - W / 2) * l + (.6 * Math.sin(u * 47 + 1) + .4 * Math.sin(u * 19 + 2)) * s * 1.25 * l, cy + (.6 * Math.cos(u * 47 + .2) + .4 * Math.sin(u * 29 + .6)) * s * .8 * l, (.7 * Math.sin(u * 38) + .3 * Math.cos(u * 23 + 1)) * s * .7 * l]); }
    // An endless loop: one and a quarter turns through a lying eight.
    for (let i = 0; i <= 150; i++) { const k = i / 150, a = -Math.PI * .75 + k * TAU * 1.25, q = 1 + Math.sin(a) ** 2; loops.push([1.05 * Math.cos(a) / q, -1.25 * Math.sin(a) * Math.cos(a) / q, (k - .5) * .7]); }
    route = [
      trace(round, 1),
      draw([["in", -.1], [-.8, -.1], [-.8, -.6], [.8, -.6], [.8, .36], [-.05, .36], [-.42, .74], [-.42, .36], [-.8, .36, -.1], [-.8, -.1, -.24], ["out", -.1, -.24]], .16),
      draw([["in", .08], [-.72, .08], [-.18, .6], [.78, -.62], ["out", -.62]], .14),
      draw([["in", .36], [-.8, .36], [-.8, .04], [-.27, .04], [-.27, -.28], [.27, -.28], [.27, -.6], [.8, -.6], ["out", -.6]], .1),
      draw([["in", loops[0][1], loops[0][2]], [-1.3, loops[0][1], loops[0][2]], ...loops, ["out", loops[150][1], loops[150][2]]], .08),
      trace([[b.right - h.left, by, 0], [W + 80, by, 0]], 1)
    ];
    route.by = by; straightWay = trace([[-80, cy, 0], [W + 80, cy, 0]], 1);
  }
  function journey(u, out) {
    const n = Math.round(u * (RINGS - 1)) * 3, base = Math.min(route.length - 1, Math.floor(way)), f = way - base, a = route[base], b = route[Math.min(route.length - 1, base + 1)], c = straightWay;
    // Between two shapes the rope is pulled straight, starting at the left.
    const e1 = smooth(f * 3 - u), e2 = smooth(f * 3 - 1 - u);
    let x = a[n] + (c[n] - a[n]) * e1, y = a[n + 1] + (c[n + 1] - a[n + 1]) * e1, z = a[n + 2] * (1 - e1);
    x += (b[n] - x) * e2; y += (b[n + 1] - y) * e2; z += (b[n + 2] - z) * e2;
    const dx = x - middle[0], near = Math.exp(-((dx / (middle[2] * 1.7)) ** 4)) * smooth(route.length - 1 - way), yaw = (Math.sin(clock * .55) * .22 + (tilt - .15) * .3 + (turnTo - .4) * .5) * near;
    out.set(x - dx * (1 - Math.cos(yaw)) + z * Math.sin(yaw), y + Math.sin(clock * 1.1 + u * 9) * 5 * near, Math.max(-80, z * Math.cos(yaw) - dx * Math.sin(yaw) * .8));
  }

  function point(u, out) {
    if (trip) { journey(u, out); return nudge(out); }
    const v = 2 * u - 1, W2 = box.w, mid = box.y + box.h / 2;
    let x, y, z, loose = (1 - v ** 4) ** 3, bx;
    if (shape === "coil") {
      const a = u * TAU * 9 + clock * .9; loose = 1; bx = W2 * (u * 1.2 - .1);
      x = 0; y = Math.cos(a) * box.h * .27; z = Math.sin(a) * 130;
    } else if (shape === "grow") {
      const a = u * TAU * 8 - clock * .8; loose = 1; bx = W2 * (u * 1.2 - .1);
      const size = .05 + .3 * u * u; x = 0; y = Math.cos(a) * box.h * size; z = Math.sin(a) * 420 * size;
    } else if (shape === "wave") {
      const a = u * TAU * 2.4 - clock * .8; loose = 1; bx = W2 * (u * 1.2 - .1);
      x = 0; y = Math.sin(a) * box.h * .27; z = Math.cos(a * 1.5) * 90;
    } else if (shape === "cord") {
      const a = u * TAU * Math.max(4, Math.min(9, W2 / 150)) - clock * .7, size = Math.min(box.h * .3, 110); loose = 1;
      bx = W2 * (u * 1.3 - .15); x = -Math.sin(a) * size * 1.15; y = Math.cos(a) * size + Math.sin(u * 5 + clock * .5) * 26; z = Math.sin(a) * 60;
    } else if (shape === "loop") {
      const a = u * TAU * 3 + .6; loose = (1 - v ** 4) ** 2; bx = W2 * (.5 + .5 * v ** 3) + W2 * .16 * loose;
      const size = Math.min(box.h * .33, W2 * .32); x = Math.sin(a) * size; y = Math.cos(a) * size; z = Math.sin(a * 1.34) * 110;
    } else {
      bx = W2 * (.5 + .56 * v ** 3);
      if (W2 >= 1000) bx += W2 * .19 * loose;
      const wide = Math.min(W2 * (W2 >= 1000 ? .3 : .37), 560), tall = Math.min(box.h * (W2 >= 1000 ? .4 : .4), 330);
      x = (.6 * Math.sin(u * 47 + 1) + .4 * Math.sin(u * 19 + 2)) * wide;
      y = (.6 * Math.cos(u * 47 + .2) + .4 * Math.sin(u * 29 + .6)) * tall;
      z = (.7 * Math.sin(u * 38) + .3 * Math.cos(u * 23 + 1)) * Math.min(wide, 300);
    }
    if (shape === "knot" || shape === "loop") {
      const cy = Math.cos(turn), sy = Math.sin(turn), cx = Math.cos(tilt), sx = Math.sin(tilt);
      const x1 = x * cy + z * sy, z1 = z * cy - x * sy;
      x = x1; const y1 = y * cx - z1 * sx; z = y * sx + z1 * cx; y = y1;
      z = Math.max(-165, Math.min(700, z));
    } else { y += Math.sin(turn + u * 3) * 14; }
    out.set(box.x + bx + x * loose, mid + y * loose, z * loose);
    if (stops && straight > 0) {
      const a = stops[0], b = stops[stops.length - 1], row = Math.abs(a[1] - b[1]) < 3;
      const e = smooth(straight * 1.7 - u * .7);
      const tx = row ? -40 + (W + 80) * u : a[0], ty = row ? a[1] : a[1] + (b[1] - a[1]) * u;
      const swing = pluck * Math.sin(clock * 26) * Math.exp(-((u - pluckAt) ** 2) * 60);
      out.x += (tx + (row ? 0 : swing) - out.x) * e;
      out.y += (ty + (row ? swing : 0) - out.y) * e;
      out.z += (0 - out.z) * e;
    }
    return nudge(out);
  }
  function nudge(out) {
    if (touch > .01 && straight < 1) {
      const dx = out.x - hand[0], dy = out.y - hand[1], d = Math.hypot(dx, dy) + .01, push = Math.exp(-d * d / 26000) * 95 * touch * (1 - straight);
      out.x += dx / d * push; out.y += dy / d * push; out.z += push * .8;
    }
    out.y = -out.y;
    return out;
  }

  const T = new THREE.Vector3(), Nrm = new THREE.Vector3(), B = new THREE.Vector3();
  function build() {
    for (let r = 0; r < RINGS; r++) point(r / (RINGS - 1), line[r]);
    Nrm.set(0, 0, 1);
    const size = thick * (1 - .45 * smooth(straight));
    for (let r = 0; r < RINGS; r++) {
      T.subVectors(line[Math.min(RINGS - 1, r + 1)], line[Math.max(0, r - 1)]).normalize();
      Nrm.addScaledVector(T, -Nrm.dot(T));
      if (Nrm.lengthSq() < 1e-6) Nrm.set(T.y, -T.x, 0);
      Nrm.normalize(); B.crossVectors(T, Nrm);
      for (let s = 0; s < SIDES; s++) {
        const a = s / SIDES * TAU, c = Math.cos(a), d = Math.sin(a), k = (r * SIDES + s) * 3;
        const nx = Nrm.x * c + B.x * d, ny = Nrm.y * c + B.y * d, nz = Nrm.z * c + B.z * d;
        facing[k] = nx; facing[k + 1] = ny; facing[k + 2] = nz;
        place[k] = line[r].x + nx * size; place[k + 1] = line[r].y + ny * size; place[k + 2] = line[r].z + nz * size;
      }
    }
    tube.attributes.position.needsUpdate = tube.attributes.normal.needsUpdate = true;
    floor.material.opacity = .075 * (1 - smooth(straight));
    beads.forEach((b, i) => {
      const on = stops && stops[i] && straight > 0, pop = on ? smooth((straight - .42 - i * .12) * 6) : 0;
      b.visible = pop > .01;
      if (b.visible) { b.position.set(stops[i][0], -stops[i][1], 10); b.scale.setScalar(Math.max(13, thick * 1.05) * pop * (1 + .35 * Math.sin(pop * Math.PI))); }
    });
  }

  let held = null, spin = 0, trail = [];
  let shown = true, last = performance.now(), seen;
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const moving = !resting();
    if (moving) clock += dt;
    if (straight !== goal) { straight = moving ? Math.min(goal, straight + dt / pull) : goal; hero.style.setProperty("--pull", straight); dirty = true; }
    if (moving) speed.frame(dt * 1000);
    if (trip && shown) { const want = hold(step(), .2); way = moving ? way + (want - way) * Math.min(1, dt * 9) : want; if (Math.abs(way - want) < .001) way = want; hero.closest(".show").dataset.drawn = way; }
    if (!trip && moving && straight < 1) turnTo += dt * .16;
    if (!held) { turnTo += spin * dt; spin *= Math.exp(-dt * 1.5); if (trip) turnTo += (.4 - turnTo) * Math.min(1, dt * 1.8); }
    turn += (turnTo - turn) * (held || Math.abs(spin) > .2 ? .4 : .08); tilt += (tiltTo - tilt) * .08;
    touch += (touchTo - touch) * .09; hand[0] += (handTo[0] - hand[0]) * .22; hand[1] += (handTo[1] - hand[1]) * .22;
    pluck *= Math.exp(-dt * 2.4); if (pluck < .2) pluck = 0;
    if (shown && (dirty || (moving && (straight < 1 || pluck)))) {
      measure(); build(); renderer.render(scene, camera); dirty = false;
      hero.dataset.drawn = straight === goal ? "rest" : "moving";
    }
    requestAnimationFrame(tick);
  }
  if (hero.querySelector(".knot.clear")) goal = 1;
  measure(); colours(); requestAnimationFrame(tick);
  seen = new IntersectionObserver(e => { shown = e[0].isIntersecting; dirty = true; }); seen.observe(hero);
  const sized = new ResizeObserver(() => { dirty = true; }); sized.observe(hero); sized.observe(area);
  if (trip) addEventListener("scroll", () => { dirty = true; }, { passive: true });
  addEventListener("said", () => { dirty = true; });
  hero.addEventListener("pick", e => { goal = 1; straight = e.detail.first ? 0 : .32; pull = e.detail.first ? 1.9 : 1.6; hero.style.setProperty("--pull", straight); measure(); dirty = true; });

  hero.addEventListener("pointerleave", () => { touchTo = 0; });
  // Touch to push, move to tilt, drag to spin, brush the straight rope to pluck it.
  hero.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) { held = [e.clientX, turnTo]; spin = 0; trail = [[e.timeStamp, e.clientX]]; } });
  addEventListener("pointerup", e => { // A flick keeps turning and slows down, like a real object.
    if (held && trail.length > 1 && !resting()) spin = Math.max(-14, Math.min(14, (e.clientX - trail[0][1]) / Math.max(8, e.timeStamp - trail[0][0]) * 8)); held = null;
  }); addEventListener("pointercancel", () => { held = null; });
  hero.addEventListener("pointermove", e => {
    if (resting()) return;
    const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    handTo[0] = x; handTo[1] = y; touchTo = 1;
    if (held) { turnTo = held[1] + (e.clientX - held[0]) * .008; trail.push([e.timeStamp, e.clientX]); trail = trail.filter(t => e.timeStamp - t[0] < 90); }
    tiltTo = .15 + (y / H - .5) * .7;
    if (straight === 1 && stops) {
      const row = Math.abs(stops[0][1] - stops[stops.length - 1][1]) < 3;
      const off = row ? y - stops[0][1] : x - stops[0][0];
      if (Math.abs(off) < 22 && pluck < 6) {
        pluck = 20; pluckAt = row ? x / W : (y - stops[0][1]) / (stops[stops.length - 1][1] - stops[0][1]);
      }
    }
  });
}
