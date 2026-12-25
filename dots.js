// Thousands of dots form one object per service. Scrolling turns one object into the next.
import * as THREE from "./lib/three.module.min.js";

const show = document.querySelector(".show");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
if (show && !calm.matches) try { start(); } catch (e) { console.info("3D is not available, using the plain list."); }

function start() {
  const room = show.querySelector(".room"), panels = [...show.querySelectorAll(".room li")], N = panels.length;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  room.prepend(canvas); show.classList.add("live"); show.style.setProperty("--n", N);

  /* Each object is a list of parts: [share of the dots, function that returns one point, accent]. */
  const R = Math.random, span = v => (R() - .5) * v, pick = list => list[Math.floor(R() * list.length)];
  const box = (x, y, z, w, h, d, edge = .5) => () => {
    const p = [span(w), span(h), span(d)], size = [w, h, d], one = Math.floor(R() * 3), flip = () => (R() < .5 ? -.5 : .5);
    p[one] = size[one] * flip();
    if (R() < edge) { const two = (one + 1 + Math.floor(R() * 2)) % 3; p[two] = size[two] * flip(); }
    return [x + p[0], y + p[1], z + p[2]];
  };
  const ball = (x, y, z, r, solid = 0) => () => {
    const a = R() * 6.2832, c = R() * 2 - 1, q = Math.sqrt(1 - c * c), k = r * (solid ? Math.cbrt(R()) : 1);
    return [x + Math.cos(a) * q * k, y + c * k, z + Math.sin(a) * q * k];
  };
  const ring = (x, y, z, r, thick) => () => { const a = R() * 6.2832, b = R() * 6.2832, k = r + Math.cos(b) * thick; return [x + Math.cos(a) * k, y + Math.sin(a) * k, z + Math.sin(b) * thick]; };
  const line = (from, to, thick) => () => { const t = R(); return from.map((v, i) => v + (to[i] - v) * t + span(thick)); };
  // A sheet of paper: rows of text, a light surface and a clear edge.
  const paper = (x, y, z, w, h, rows = 11) => () => {
    const k = R();
    if (k < .3) return [x + span(w), y + span(h), z];
    if (k < .5) return R() < .5 ? [x + pick([-.5, .5]) * w, y + span(h), z] : [x + span(w), y + pick([-.5, .5]) * h, z];
    const row = Math.floor(R() * rows), far = .45 + .4 * (((row * 7) % 5) / 5), right = R() < .22;
    return [x + (right ? .3 + R() * .13 : -.42 + R() * (far - .1)) * w, y + (.4 - row / rows * .84) * h + span(4), z + span(2)];
  };
  const objects = {
    ask: () => [...[0, 1, 2, 3, 4, 5, 6].map(i => [i === 0 ? 2 : 1, paper(-20 + i * 9, i * 7 - 20, 130 - i * 46, 220, 300)]), [1.5, ring(70, -40, 200, 66, 7), 1], [.5, line([118, -88, 200], [172, -146, 200], 15), 1], [.35, ball(70, -40, 200, 58, 1), 1]],
    offer: () => [
      [2.2, () => { const p = ball(-168, 20, 60, 46)(), n = 1 + .28 * Math.sin(p[0] * .19) * Math.cos(p[1] * .16 + p[2] * .1); return [-168 + (p[0] + 168) * n, 20 + (p[1] - 20) * n, 60 + (p[2] - 60) * n]; }],
      [1.3, () => { const t = R(), a = t * 7 + pick([0, 2.1, 4.2]), k = 34 * (1 - t) + 5; return [-122 + t * 150, 20 + Math.sin(a) * k, 60 + Math.cos(a) * k - t * 50]; }, 1],
      [5, paper(110, 0, 0, 220, 310)], [.7, () => [110 + span(180), -128 + span(9), 6 + span(10)], 1]],
    check: () => [[4, paper(-80, 0, 130, 200, 290)], [4, paper(80, 0, -130, 200, 290)], [1.1, box(-80, -20, 134, 180, 26, 8, .8), 1], [1.1, box(80, -20, -126, 180, 26, 8, .8), 1],
      [1.6, () => { const t = R(), e = pick([[-1, -1], [1, -1], [-1, 1], [1, 1]]); return [-80 + 160 * t + e[0] * 90, -20 + e[1] * 13, 134 - 260 * t]; }, 1]],
    stock: () => { const list = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const hot = r === 1 && i === 2; list.push([hot ? 1.5 : 1, box(-129 + i * 86, 105 - r * 105, hot ? 130 : 0, 66, 66, 86, .62), hot]); }
      for (let r = 0; r < 4; r++) list.push([.7, box(0, 156 - r * 105, 0, 362, 5, 112, .7)]); for (const x of [-181, 181]) for (const z of [-56, 56]) list.push([.4, box(x, 0, z, 6, 330, 6)]); return list; },
    house: () => { const roof = side => () => { const t = R(), z = R() < .35 ? pick([-1, 1]) * 120 : span(240); return [side * 185 * t, 170 - 125 * t, z]; };
      return [[2.6, roof(1)], [2.6, roof(-1)], [3.2, box(0, -55, 0, 300, 190, 210, .72)], [1.2, () => [span(420), -152, span(360)]],
        ...[0, 1, 2].map(i => [1, box(0, -112 + i * 52, 0, 130, 36, 110, .7), 1])]; }
  };
  const COUNT = innerWidth < 760 ? 18000 : 42000;
  const geo = new THREE.BufferGeometry(), seed = new Float32Array(COUNT * 3).map(() => Math.random());
  geo.setAttribute("position", new THREE.BufferAttribute(seed, 3));
  panels.forEach((p, n) => {
    const parts = objects[p.dataset.object](), all = parts.reduce((s, q) => s + q[0], 0), at = new Float32Array(COUNT * 4);
    for (let k = 0; k < COUNT; k++) {
      let left = R() * all, i = 0; while (i < parts.length - 1 && (left -= parts[i][0]) > 0) i++;
      at.set([...parts[i][1](), parts[i][2] ? 1 : 0], k * 4);
    }
    geo.setAttribute("s" + n, new THREE.BufferAttribute(at, 4));
  });
  const u = { t: { value: 0 }, clock: { value: 0 }, size: { value: 2 }, far: { value: 1 }, deep: { value: 1 }, hand: { value: new THREE.Vector3(0, 0, 0) }, cool: { value: new THREE.Color(0x0b1f24).convertLinearToSRGB() }, warm: { value: new THREE.Color(0xd9480f).convertLinearToSRGB() } };
  const list = [...panels.keys()];
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `uniform float t,clock,size; uniform float far,deep; uniform vec3 hand; varying float hot; varying float fade; varying float tint;
      ${list.map(n => `attribute vec4 s${n};`).join("")}
      float w(float n){return clamp(1.-abs(t-n),0.,1.);}
      void main(){
        vec4 p=${list.map(n => `s${n}*w(${n}.)`).join("+")};
        float loose=sin((1.-abs(fract(t)*2.-1.))*1.5708);
        vec3 r=position*2.-1.;
        p.xyz+=vec3(sin(r.x*9.+p.y*.02),cos(r.y*9.+p.x*.02),r.z)*(90.+140.*position.x)*loose;
        p.xyz+=vec3(sin(clock+r.x*20.),cos(clock*.9+r.y*20.),0.)*1.1;
        vec2 d=p.xy-hand.xy; float f=exp(-dot(d,d)/2600.)*hand.z; p.xy+=normalize(d+.001)*f*46.; p.z+=f*90.*r.z;
        hot=p.w; tint=position.x;
        vec4 v=modelViewMatrix*vec4(p.xyz,1.); fade=clamp(.62+(v.z+far)/deep,.16,1.); gl_Position=projectionMatrix*v; gl_PointSize=size*(1.+.5*position.y)*(1.+hot*.35);
      }`,
    fragmentShader: `uniform vec3 cool,warm; varying float hot,fade,tint; void main(){ if(length(gl_PointCoord-.5)>.5) discard; gl_FragColor=vec4(mix(mix(cool,vec3(.043,.447,.522),step(.55,tint)),warm,hot),fade); }`
  });
  const cloud = new THREE.Points(geo, mat); cloud.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(cloud);
  const camera = new THREE.PerspectiveCamera(28, 1, 10, 9000);
  let W = 0, H = 0, scale = 1, cx = 0, cy = 0;
  const size = () => {
    W = room.clientWidth; H = room.clientHeight;
    const wide = W >= 1000, far = H / 2 / Math.tan(14 * Math.PI / 180);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.position.z = far; camera.updateProjectionMatrix();
    scale = (wide ? Math.min(H * .8, W * .5) : Math.min(W * .84, H * .5)) / 400;
    cx = wide ? W * .2 : 0; cy = wide ? 0 : H * .17;
    cloud.scale.setScalar(scale); cloud.position.set(cx, cy, 0);
    u.far.value = far; u.deep.value = 520 * scale;
    u.size.value = Math.max(1.25, 1.15 * scale) * renderer.getPixelRatio();
  };
  size(); new ResizeObserver(size).observe(room);
  let mx = 0, my = 0, near = 0, tx = 0, ty = 0, seen = true, now = -1, last = 0;
  room.addEventListener("pointermove", e => {
    const r = room.getBoundingClientRect(); near = 1;
    mx = (e.clientX - r.left - W / 2 - cx) / scale; my = (H / 2 - (e.clientY - r.top) - cy) / scale;
    tx = (e.clientX - r.left) / W - .5; ty = (e.clientY - r.top) / H - .5;
  });
  room.addEventListener("pointerleave", () => { near = 0; });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(room);
  const still = () => calm.matches || document.documentElement.classList.contains("still");
  const frame = ms => {
    requestAnimationFrame(frame);
    if (!seen) return;
    const box = show.getBoundingClientRect(), way = Math.max(0, Math.min(1, -box.top / (box.height - innerHeight))) * (N - 1);
    const base = Math.floor(way), f = Math.max(0, Math.min(1, (way - base - .28) / .44)), goal = base + (still() ? Math.round(f) : f * f * (3 - 2 * f));
    u.t.value = still() ? goal : u.t.value + (goal - u.t.value) * .14;
    if (Math.abs(u.t.value - goal) < .0015) u.t.value = goal;
    const at = Math.round(way);
    if (at !== now) { now = at; panels.forEach((p, i) => p.classList.toggle("on", i === at)); show.style.setProperty("--at", at); }
    if (!still()) {
      u.clock.value += Math.min(.05, (ms - last) / 1000) * 1.4;
      u.hand.value.x += (mx - u.hand.value.x) * .2; u.hand.value.y += (my - u.hand.value.y) * .2; u.hand.value.z += (near - u.hand.value.z) * .08;
      cloud.rotation.y += (-.62 + tx * .9 + Math.sin(ms * .0004) * .08 - cloud.rotation.y) * .06; cloud.rotation.x += (.2 + ty * .4 - cloud.rotation.x) * .06;
    }
    last = ms; renderer.render(scene, camera); show.dataset.drawn = u.t.value;
  };
  requestAnimationFrame(frame);
}
