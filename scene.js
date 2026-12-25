// The 3D rope. It draws on a canvas over the page header and follows the pointer.
import * as THREE from "./lib/three.module.min.js";

const hero = document.querySelector("[data-rope]");
const area = hero && (hero.querySelector(".knot,.space") || hero);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
if (hero) try { start(); } catch (e) { console.info("3D is not available, using the flat drawing."); }

function start() {
  const shape = hero.dataset.rope, RINGS = 620, SIDES = 14, TAU = Math.PI * 2;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = "rope";
  canvas.setAttribute("aria-hidden", "true");
  hero.prepend(canvas);
  hero.classList.add("live");

  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 0, -1, -3000, 3000);

  // A small photo studio gives the rope its shine.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x8d999c);
  for (const [x, y, z, w, h, v] of [[0, 9, 3, 14, 2, 9], [-9, 2, 4, 1.2, 12, 8], [-6, 2, 7, .8, 12, 6], [9, -1, 5, 1.2, 10, 7]]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(w, h, .2), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v) }));
    lamp.position.set(x, y, z); lamp.lookAt(0, 0, 0); studio.add(lamp);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, .03).texture;
  scene.environmentIntensity = .75;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.normalBias = 3;
  scene.add(sun, sun.target);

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
  const gloss = { roughness: .26, metalness: .25, clearcoat: 1, clearcoatRoughness: .06 };
  const rope = new THREE.Mesh(tube, new THREE.MeshPhysicalMaterial({ ...gloss, vertexColors: true, side: THREE.DoubleSide }));
  rope.castShadow = rope.receiveShadow = true; rope.frustumCulled = false;
  scene.add(rope);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: .17 }));
  floor.receiveShadow = true; scene.add(floor);
  const beads = [0, 1, 2, 3].map(() => {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshPhysicalMaterial(gloss));
    bead.castShadow = true; bead.visible = false; scene.add(bead); return bead;
  });

  const smooth = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
  let W = 1, H = 1, box = { x: 0, y: 0, w: 1, h: 1 }, thick = 20, stops = null;
  function measure() {
    const h = hero.getBoundingClientRect(), a = area.getBoundingClientRect();
    if (Math.abs(W - h.width) > .5 || Math.abs(H - h.height) > .5) {
      W = h.width; H = h.height;
      renderer.setPixelRatio(Math.min(devicePixelRatio, W < 700 ? 1.6 : 2));
      renderer.setSize(W, H, false);
      camera.right = W; camera.bottom = -H; camera.updateProjectionMatrix();
      floor.scale.set(W * 1.4, H * 1.4, 1); floor.position.set(W / 2, -H / 2, -190);
      sun.position.set(W / 2 - 350, -H / 2 + 700, 900); sun.target.position.set(W / 2, -H / 2, 0);
      const reach = Math.max(W, H) * .75;
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 3000 });
      sun.shadow.camera.updateProjectionMatrix();
    }
    box = { x: 0, y: a.top - h.top, w: W, h: a.height };
    thick = Math.max(9, Math.min(27, W * .019));
    const dots = [...hero.querySelectorAll(".panel:not([hidden]) .path i")].map(d => {
      const r = d.getBoundingClientRect(); return [r.left - h.left + r.width / 2, r.top - h.top + r.height / 2];
    });
    stops = dots.length ? dots : null;
  }

  // Teal and ink, with one short orange piece.
  function colours() {
    const ink = new THREE.Color(0x0b1f24), teal = new THREE.Color(0x0b7285), orange = new THREE.Color(0xd9480f), mix = new THREE.Color();
    for (let r = 0; r < RINGS; r++) {
      const v = r / (RINGS - 1);
      mix.copy(ink).lerp(teal, .5 + .5 * Math.sin(v * 15)).lerp(orange, smooth((.05 - Math.abs(v - .56)) * 90));
      for (let s = 0; s < SIDES; s++) mix.toArray(paint, (r * SIDES + s) * 3);
    }
    tube.attributes.color.needsUpdate = true;
    beads.forEach((b, i) => b.material.color.copy(i === 2 ? orange : ink));
    dirty = true;
  }

  let turn = .4, tilt = .15, turnTo = .4, tiltTo = .15, clock = 0, straight = 0, goal = 0, pull = 1.5, pluck = 0, pluckAt = .5, dirty = true;
  let touch = 0, touchTo = 0; const hand = [0, 0], handTo = [0, 0];
  const line = Array.from({ length: RINGS }, () => new THREE.Vector3());

  function point(u, out) {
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
      const wide = Math.min(W2 * (W2 >= 1000 ? .3 : .37), 560), tall = Math.min(box.h * (W2 >= 1000 ? .5 : .42), 330);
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

  let shown = true, last = performance.now(), seen;
  const resting = () => calm.matches || document.documentElement.classList.contains("still");
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const moving = !resting();
    if (moving) clock += dt;
    if (straight !== goal) { straight = moving ? Math.min(goal, straight + dt / pull) : goal; dirty = true; }
    if (moving && straight < 1) turnTo += dt * .16;
    turn += (turnTo - turn) * .08; tilt += (tiltTo - tilt) * .08;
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
  addEventListener("said", () => { dirty = true; });
  hero.addEventListener("pick", e => { goal = 1; straight = e.detail.first ? 0 : .32; pull = e.detail.first ? 1.9 : 1.6; measure(); dirty = true; });

  hero.addEventListener("pointerleave", () => { touchTo = 0; });
  // Touch to push, move to tilt, drag to spin, brush the straight rope to pluck it.
  let held = null;
  hero.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) held = [e.clientX, turnTo]; });
  addEventListener("pointerup", () => { held = null; }); addEventListener("pointercancel", () => { held = null; });
  hero.addEventListener("pointermove", e => {
    if (resting()) return;
    const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    handTo[0] = x; handTo[1] = y; touchTo = 1;
    if (held) turnTo = held[1] + (e.clientX - held[0]) * .008;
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
