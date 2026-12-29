// 64 glossy blocks. They rebuild themselves for each step or package.
import * as THREE from "./lib/three.module.min.js";
import { RoundedBoxGeometry } from "./lib/RoundedBoxGeometry.js";
import { makeRenderer, light, pace, steps, hold, resting, smooth, gloss, COLOUR } from "./studio.js";

const home = document.querySelector("[data-blocks]");
if (home && !matchMedia("(prefers-reduced-motion: reduce)").matches) try { start(); } catch (e) { console.info("3D is not available, using the plain version."); }

function start() {
  const N = 64, room = home.querySelector(".room") || home, scrolls = room !== home;
  const renderer = makeRenderer(), scene = new THREE.Scene();
  const sun = light(renderer, scene); sun.shadow.normalBias = .02;
  room.prepend(renderer.domElement);
  const step = scrolls ? steps(home) : null; home.classList.add("live");

  const dice = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const cell = i => [(i % 8 - 3.5) * .3, (Math.floor(i / 8) - 3.5) * .3];
  // Each arrangement gives a block: x, y, z, width, height, depth, turn, accent. The last entry sets the view.
  const field = (height, hot) => i => { const [x, z] = cell(i), h = height(i); return [x, h / 2, z, .25, h, .25, 0, hot(i)]; };
  const HOT = 27, CITY = new Set([9, 13, 20, 27, 30, 41, 44, 50, 54]);
  const sets = {
    field: [field(i => i === HOT ? 1.35 : .12 + dice(i) ** 2 * .62, i => i === HOT), .62, -.7, .3],
    rank: [i => { const sizes = [20, 16, 12, 9, 7]; let col = 0, k = i; while (k >= sizes[col]) k -= sizes[col++]; return [(col - 2) * .5 + (k % 2 ? .1 : -.1), Math.floor(k / 2) * .19 + .09, 0, .18, .17, .4, 0, col === 0]; }, .2, -.5, .85],
    cube: [(i, t) => { const x = i % 4, y = Math.floor(i / 4) % 4, z = Math.floor(i / 16), hot = i === 63, out = hot ? Math.max(0, Math.sin(t * 1.1)) * .75 : 0; return [(x - 1.5) * .42 + out, y * .42 + .2, (z - 1.5) * .42 + out * .3, .39, .39, .39, 0, hot]; }, .42, -.72, .8],
    ring: [(i, t) => { const big = i < 42, k = big ? i / 42 : (i - 42) / 22, a = k * 6.2832 + t * (big ? .22 : -.4), r = big ? 1.12 : .62;
      const run = big && ((i / 42 * 6.2832 + t * .9) % 6.2832) < .6; return [Math.cos(a) * r, 1.05 + Math.sin(a) * r, big ? 0 : Math.sin(a) * .2, big ? .13 : .11, big ? .26 : .2, big ? .34 : .22, a, run]; }, .16, -.55, 1.05],
    one: [field(i => i === HOT ? .34 : .1, i => i === HOT), .66, -.74, .1],
    tower: [field(i => i === HOT ? 1.4 : .1, i => i === HOT), .66, -.74, .32],
    city: [field(i => CITY.has(i) ? .55 + dice(i + 5) * .9 : .14 + dice(i) * .5, i => CITY.has(i)), .66, -.74, .32]
  };
  const order = home.dataset.blocks.split(",").map(n => sets[n]);

  const mesh = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 4, .09), new THREE.MeshPhysicalMaterial(gloss), N);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const world = new THREE.Group(); world.add(mesh); scene.add(world);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: .13 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
  sun.position.set(-3, 6, 4); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .1, far: 20 });
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20, 20);

  let W = 1, H = 1, unit = 1;
  const size = () => {
    W = room.clientWidth || 1; H = room.clientHeight || 1; const wide = W >= 1000;
    renderer.setPixelRatio(speed.ratio(2)); renderer.setSize(W, H, false);
    // The picture sits on the right on wide screens and on top on phones.
    unit = !scrolls ? Math.min(W / 3.7, H / 2.75) : wide ? Math.min(W * .172, H * .29) : Math.min(W * .3, H * .185);
    const cx = !scrolls ? .5 : wide ? .71 : .5, cy = !scrolls ? .5 : wide ? .5 : .33;
    camera.left = -W * cx / unit; camera.right = W * (1 - cx) / unit; camera.top = H * cy / unit; camera.bottom = -H * (1 - cy) / unit;
    camera.updateProjectionMatrix();
  };
  const speed = pace(() => size()); size(); new ResizeObserver(size).observe(room);

  const ink = new THREE.Color(COLOUR.ink), main = new THREE.Color(COLOUR.main), accent = new THREE.Color(COLOUR.accent);
  const shade = [...Array(N).keys()].map(i => ink.clone().lerp(main, dice(i + 90))), lift = new Float32Array(N), heat = new Float32Array(N).fill(-1);
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), K = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1), mix = new THREE.Color();
  const hand = { x: -9e3, y: -9e3, tx: 0, ty: 0, sx: 0, sy: 0 };
  room.addEventListener("pointermove", e => { const r = room.getBoundingClientRect(); hand.x = e.clientX - r.left; hand.y = e.clientY - r.top; hand.tx = hand.x / W - .5; hand.ty = hand.y / H - .5; });
  room.addEventListener("pointerleave", () => { hand.x = hand.y = -9e3; hand.tx = hand.ty = 0; });
  let goal = 0, chosen = !matchMedia("(hover: none)").matches; home.addEventListener("choose", e => { goal = e.detail; chosen = true; });

  let t = 0, clock = 0, last = performance.now(), seen = false, spin = 0;
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(room);
  requestAnimationFrame(function frame(ms) {
    requestAnimationFrame(frame);
    const dt = ms - last; last = ms; if (!seen) return;
    const still = resting(); if (!still) { clock += Math.min(50, dt) / 1000; speed.frame(dt); }
    if (!chosen) goal = Math.floor(clock / 3.5) % order.length; // Touch screens see all three in turn.
    const want = step ? hold(step(), .24) : goal;
    t = still ? want : t + (want - t) * Math.min(1, dt * .0075); if (Math.abs(t - want) < .002) t = want;
    const a = order[Math.floor(t)], b = order[Math.min(order.length - 1, Math.ceil(t))], f = t % 1, all = smooth(f);
    hand.sx += (hand.tx - hand.sx) * .06; hand.sy += (hand.ty - hand.sy) * .06; spin = still ? 0 : Math.sin(clock * .35) * .16;
    world.rotation.set(a[1] + (b[1] - a[1]) * all + hand.sy * .3, a[2] + (b[2] - a[2]) * all + hand.sx * .9 + spin, 0);
    world.position.y = -(a[3] + (b[3] - a[3]) * all); world.updateMatrixWorld();
    for (let i = 0; i < N; i++) {
      const p = a[0](i, clock), q = b[0](i, clock), e = smooth(f * 1.7 - dice(i + 40) * .7), v = p.map((n, k) => n + (q[k] - n) * e), fly = Math.sin(e * Math.PI);
      P.set(v[0], v[1] + fly * (.5 + dice(i) * .8), v[2] + fly * (dice(i + 7) - .5)); K.copy(P).applyMatrix4(world.matrixWorld).project(camera);
      const d = Math.hypot((K.x * .5 + .5) * W - hand.x, (.5 - K.y * .5) * H - hand.y);
      lift[i] += ((still ? 0 : Math.exp(-d * d / 9000)) - lift[i]) * Math.min(1, dt * .008); P.y += lift[i] * .34;
      Q.setFromAxisAngle(UP, v[6] + fly * 2.4 * (dice(i + 3) - .5)); M.compose(P, Q, K.set(v[3], v[4], v[5])); mesh.setMatrixAt(i, M);
      const hot = p[7] + (q[7] - p[7]) * e, now = heat[i] < 0 || still ? +hot : heat[i] + (hot - heat[i]) * Math.min(1, dt * .009);
      if (Math.abs(now - heat[i]) > .002) { heat[i] = now; mesh.setColorAt(i, mix.copy(shade[i]).lerp(accent, now)); mesh.instanceColor.needsUpdate = true; }
    }
    mesh.instanceMatrix.needsUpdate = true; renderer.render(scene, camera); home.dataset.drawn = t;
  });
}
