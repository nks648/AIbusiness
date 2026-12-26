// The drawing box for all models: faces, fine lines, round bodies and people. Pale faces with fine lines, like an architect's model.
import * as THREE from "./lib/three.module.min.js";
import { strip, ink, plain } from "./threads.js";

export const PAINT = { white: [1, 1, 1], wall: [.972, .968, .94], main: [.08, .325, .235], leaf: [.62, .77, .67], glass: [.80, .87, .83], accent: [.973, .71, 0], ink: [.12, .13, .11], wood: [.90, .84, .72], mist: [.88, .92, .885], sand: [.80, .74, .62], skin1: [.95, .80, .66], skin2: [.72, .50, .35], skin3: [.86, .66, .49], hair1: [.17, .13, .11], hair2: [.46, .29, .16], hair3: [.62, .62, .59] };

// Everything is collected in lists first. "glow" of a face: 0 plain, up to 1 a window that lights up at that moment, 2 a lamp, -1 the shell of a room.
export function sketch() {
  const spots = [], ways = [], paints = [], zones = [], segs = [], glass = [], pads = []; let put = p => p, aim = n => n, zone = 0;
  const { white: WHITE, wall: WALL, glass: WIN } = PAINT;
  const kit = { spots, ways, paints, zones, segs, glass, pads, zone: z => { zone = z; } };
  // Moves and turns everything that is drawn inside.
  kit.inside = (x, y, z, turn, draw, size = 1) => { const p0 = put, a0 = aim, c = Math.cos(turn), s = Math.sin(turn), spin = ([u, v, w]) => [u * c + w * s, v, w * c - u * s]; put = p => { const q = spin(p); return p0([x + q[0] * size, y + q[1] * size, z + q[2] * size]); }; aim = n => a0(spin(n)); draw(); put = p0; aim = a0; };
  const add = (p, n, paint, glow) => { spots.push(...put(p)); ways.push(...aim(n)); paints.push(...paint, glow); zones.push(zone); };
  const line = kit.line = (a, b, w = 1) => { const p = put(a), q = put(b); segs.push([...p, w, ...q, Math.min(p[1], q[1]), zone, 0, 0, 0]); };
  kit.vein = list => { const far = [0]; for (let i = 1; i < list.length; i++) far.push(far[i - 1] + Math.hypot(...list[i].map((v, k) => v - list[i - 1][k]))); for (let i = 1; i < list.length; i++) { const p = put(list[i - 1]), q = put(list[i]); segs.push([...p, 1.15, ...q, Math.min(p[1], q[1]), zone, 1, far[i - 1] / far[far.length - 1], far[i] / far[far.length - 1]]); } };
  kit.pad = (x, z, w, d) => { const p = put([x, 0, z]); pads.push([p[0], p[2], w, d, p[1]]); };
  const face = kit.face = (list, a, b, c, d, n, paint, glow = 0) => { for (const p of [a, b, c, a, c, d]) list === spots ? add(p, n, paint, glow) : list.push(...put(p)); };
  const box = kit.box = (x0, y0, z0, x1, y1, z1, paint = WALL, w = 1, glow = 0) => {
    const v = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
    face(spots, v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), [0, 0, 1], paint, glow); face(spots, v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), [0, 0, -1], paint, glow);
    face(spots, v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), [1, 0, 0], paint, glow); face(spots, v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0), [-1, 0, 0], paint, glow);
    face(spots, v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0), [0, 1, 0], paint, glow); face(spots, v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), [0, -1, 0], paint, glow);
    if (w) for (const [a, b] of [[[0, 0, 0], [1, 0, 0]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 0], [0, 0, 1]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [1, 1, 0]], [[0, 1, 1], [1, 1, 1]], [[0, 1, 0], [0, 1, 1]], [[1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[0, 0, 1], [0, 1, 1]], [[1, 0, 1], [1, 1, 1]]]) line(v(...a), v(...b), w);
  };
  // A flat card that faces the viewer, for sheets, screens and signs.
  kit.card = (x, y, z, w, h, paint = WHITE, edge = .7, glow = 0) => { const P = [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]]; face(spots, ...P, [0, 0, 1], paint, glow); if (edge) for (let k = 0; k < 4; k++) line(P[k], P[(k + 1) % 4], edge); };
  // A round body from rings of [height, half width, half depth, x, z]. Its surface is smooth.
  const body = kit.body = (rings, paint, glow = 0, sides = 24) => {
    const at = ([y, u, w, x = 0, z = 0], i) => { const a = i / sides * Math.PI * 2; return [x + Math.cos(a) * u, y, z + Math.sin(a) * w]; };
    const way = (k, i) => { const a = i / sides * Math.PI * 2, p = rings[Math.max(0, k - 1)], q = rings[Math.min(rings.length - 1, k + 1)], run = q[0] - p[0], fall = ((p[1] + p[2]) - (q[1] + q[2])) / 2, r = rings[k], m = Math.max(r[1], r[2], 1e-6), n = [Math.cos(a) * (r[2] / m || 1) * run, fall, Math.sin(a) * (r[1] / m || 1) * run], l = Math.hypot(...n) || 1; return n.map(v => v / l); };
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < sides; i++) for (const [m, j] of [[k, i + 1], [k, i], [k + 1, i], [k, i + 1], [k + 1, i], [k + 1, i + 1]]) add(at(rings[m], j), way(m, j), paint, glow);
  };
  const ball = kit.ball = (r, h, n = 12, x = 0, z = 0, wide = r, deep = wide) => Array.from({ length: n + 1 }, (_, i) => [h - Math.cos(i / n * Math.PI) * r, Math.sin(i / n * Math.PI) * wide, Math.sin(i / n * Math.PI) * deep, x, z]);
  // An arm or a leg: a round tube along points, with one radius for each point.
  const limb = kit.limb = (P, R, paint, sides = 14) => {
    const minus = (a, b) => a.map((v, i) => v - b[i]), unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const way = P.map((_, i) => unit(minus(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]))), u = way.map(w => unit(cross(w, Math.abs(w[0]) > .9 ? [0, 1, 0] : [1, 0, 0]))), v = way.map((w, i) => cross(w, u[i]));
    const dir = (k, i) => { const a = i / sides * Math.PI * 2; return u[k].map((q, n) => q * Math.cos(a) + v[k][n] * Math.sin(a)); };
    for (let k = 0; k < P.length - 1; k++) for (let i = 0; i < sides; i++) for (const [m, j] of [[k, i + 1], [k, i], [k + 1, i], [k, i + 1], [k + 1, i], [k + 1, i + 1]]) { const n = dir(m, j); add(P[m].map((p, q) => p + n[q] * R[m]), n, paint, 0); }
  };
  const bend = (a, b, c, n = 7) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), s = .5 - Math.abs(t - .5), k = t < .5 ? a.map((v, q) => v + (b[q] - v) * t * 2) : b.map((v, q) => v + (c[q] - v) * (t * 2 - 1)); return k.map((v, q) => v + ((a[q] + c[q]) / 2 - b[q]) * s * .22); });
  // A person, about .3 high, looking along z. Poses: stand, walk, sit, type, point, carry.
  kit.person = (x, y, z, turn, { size = 1, pose = "stand", top = PAINT.main, legs = PAINT.ink, skin = PAINT.skin1, hair = PAINT.hair1, long = false } = {}) => kit.inside(x, y, z, turn, () => {
    const sit = pose === "sit" || pose === "type", low = sit ? -.057 : 0, step = pose === "walk" || pose === "carry" ? .026 : 0, shoe = PAINT.ink;
    for (const s of [-1, 1]) {
      const hip = [s * .0145, .152 + low, 0], knee = sit ? [s * .02, .092, .066] : [s * .017, .083, .008 + s * step * .6], foot = sit ? [s * .02, .014, .062] : [s * .018, .014, s * step];
      limb(sit ? [[s * .013, .094, -.012], [s * .017, .095, .03], [s * .02, .092, .06], [s * .02, .078, .069], [s * .02, .045, .066], foot] : bend(hip, knee, foot), sit ? [.0185, .018, .0155, .0145, .0125, .010] : [.0185, .018, .0165, .0148, .0135, .012, .0105], legs);
      body(ball(.0095, .0095, 8, foot[0], foot[2] + .009, .0105, .021), shoe, 0, 16);
      const shoulder = [s * .036, .226 + low, 0], reach = pose === "point" && s === 1;
      const elbow = pose === "type" ? [s * .049, .188 + low, .022] : pose === "carry" ? [s * .05, .186 + low, .016] : reach ? [s * .058, .243, .035] : [s * .05, .186 + low, -.006 - s * step * .4], hand = pose === "type" ? [s * .024, .196 + low, .078] : pose === "carry" ? [s * .041, .184 + low, .062] : reach ? [s * .055, .272, .082] : sit ? [s * .026, .158 + low, .05] : [s * .049, .146, .01 - s * step];
      const arm = bend(shoulder, elbow, hand); limb(arm, [.0128, .0122, .0112, .0102, .0094, .0086, .0078], top); body(ball(.0142, shoulder[1] - .001, 8, s * .0345, 0, .0142, .0145), top, 0, 14); const tip = arm[6].map((v, q) => v + (hand[q] - elbow[q]) * .1); body(ball(.0092, tip[1], 8, tip[0], tip[2]), skin, 0, 14);
    }
    body([[.116, .004, .004], [.12, .021, .015], [.132, .0275, .019], [.156, .028, .0195]].map(([h, u, w]) => [h + low, u, w]), legs);
    body([[.146, .0298, .0212], [.156, .0292, .0208], [.17, .0278, .0194], [.19, .0295, .0195], [.212, .034, .0205], [.226, .0365, .0205], [.235, .034, .0185], [.242, .022, .0145], [.247, .0115, .0105]].map(([h, u, w]) => [h + low, u, w]), top);
    body([[.24, .0095, .0095], [.262, .009, .0095]].map(([h, u, w]) => [h + low, u, w]), skin, 0, 14);
    body(ball(.0235, .277 + low, 12, 0, .002, .0182, .0205), skin); body(ball(.004, .273 + low, 6, 0, .0225, .003, .0045), skin, 0, 10);
    const cap = ball(.0245, .2815 + low, 14, 0, -.0035, .0205, .0215); body(cap.slice(long ? 2 : 5), hair); if (long) body(ball(.03, .262 + low, 10, 0, -.0115, .0195, .0125), hair);
  }, size);
  // A round body from a list of [radius, height], with rings drawn as fine lines.
  const turn = kit.turn = (x, z, y, list, paint, rings = [], sides = 28, glow = 0) => { body(list.map(([r, h]) => [y + h, r, r, x, z]), paint, glow, sides); const at = (r, h, i) => { const a = i / sides * Math.PI * 2; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; }; for (const [r, h, w = .6] of rings) for (let i = 0; i < sides; i++) line(at(r * 1.012, h, i), at(r * 1.012, h, i + 1), w); };
  kit.tree = (x, z, s, y = 0) => { turn(x, z, y, [[.008 * s, 0], [.008 * s, .09 * s]], PAINT.main, [], 10); const r = .075 * s, c = .15 * s; body(ball(r, y + c, 14, x, z), PAINT.leaf); turn(x, z, y, [], PAINT.leaf, [-.7, -.45, -.2, .05, .3, .55, .78].map(k => [r * Math.sqrt(1 - k * k), c + r * k, .5])); };
  // A grid of windows. Some light up, one after another.
  kit.windows = (n, m, x0, x1, y0, y1, at, normal, gap = .22) => {
    const w = (x1 - x0) / n, h = (y1 - y0) / m;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + w * (i + gap / 2), b = x0 + w * (i + 1 - gap / 2), c = y0 + h * (j + gap), d = y0 + h * (j + 1 - gap), P = [at(a, c), at(b, c), at(b, d), at(a, d)]; face(spots, ...P, normal, WIN, .25 + .75 * ((i * 7 + j * 5 + n) % 11) / 10); for (let k = 0; k < 4; k++) line(P[k], P[(k + 1) % 4], .5); }
  };
  // The ground plate with round corners.
  kit.plate = (X, Z) => {
    const R = .16, rim = []; for (const [cx, cz, s] of [[X - R, Z - R, 0], [-X + R, Z - R, 1], [-X + R, -Z + R, 2], [X - R, -Z + R, 3]]) for (let i = 0; i <= 10; i++) { const a = (s + i / 10) * Math.PI / 2; rim.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
    rim.forEach(([x, z], i) => { const [u, w] = rim[(i + 1) % rim.length], l = Math.hypot(w - z, u - x) || 1; for (const p of [[0, 0, 0], [u, 0, w], [x, 0, z]]) add(p, [0, 1, 0], WHITE, 0); if (l > 1e-6) { face(spots, [u, -.075, w], [x, -.075, z], [x, 0, z], [u, 0, w], [(w - z) / l * -1, 0, (u - x) / l], WALL); for (const [y, k] of [[0, 1.1], [-.025, .4], [-.05, .4], [-.075, 1.1]]) line([x, y, z], [u, y, w], k); } });
  };
  kit.truck = (x, z) => { const y = .035; box(x, y, z, x + .3, y + .165, z + .13, WHITE, .9); box(x + .31, y, z + .005, x + .4, y + .115, z + .125, PAINT.accent, .9); const c = x + .4015; face(spots, [c, y + .06, z + .118], [c, y + .06, z + .012], [c, y + .105, z + .012], [c, y + .105, z + .118], [1, 0, 0], WIN); face(spots, [x + .335, y + .06, z + .1262], [x + .395, y + .06, z + .1262], [x + .395, y + .105, z + .1262], [x + .335, y + .105, z + .1262], [0, 0, 1], WIN);
    for (const u of [.06, .13, .35]) for (const q of [z + .131, z - .001]) { const m = 18, r = .035, P = i => [x + u + Math.cos(i / m * 6.2832) * r, r + .001 + Math.sin(i / m * 6.2832) * r, q]; for (let i = 0; i < m; i++) { for (const p of [[x + u, r + .001, q], P(i), P(i + 1)]) { add(p, [0, 0, 1], PAINT.ink, 0); } } }
    for (let i = 1; i < 7; i++) line([x + .3 * i / 7, y, z + .131], [x + .3 * i / 7, y + .165, z + .131], .3); };
  return kit;
}

// Turns the lists into something the graphics chip can draw. "hearts" are the lamps, one for each zone. "rooms" are the low corners of the rooms.
export function model(kit, { ratio, hearts, rooms = null, room = [1, 1, 1] }) {
  const { spots, ways, paints, zones, segs, glass } = kit, N = hearts.length, pads = kit.pads.length ? kit.pads : [[99, 99, .1, .1, 0]], v3 = a => new THREE.Vector3(...a);
  const look = { ratio, put_: { value: new THREE.Matrix4() }, unit: { value: 100 }, clock: { value: 0 }, show: { value: 1 }, lit: { value: hearts.map(() => 1) }, flow: { value: hearts.map(() => 1) }, see: { value: 1 }, heart: { value: hearts.map(v3) }, pads: { value: pads.map(p => new THREE.Vector4(p[0], p[1], p[2], p[3])) }, level: { value: pads.map(p => p[4] || 0) }, land: { value: 1 }, low: { value: (rooms || hearts.map(() => [0, 0, 0])).map(v3) }, room: { value: v3(room) }, tall: { value: rooms ? 2.6 : 1.5 }, gold: { value: plain("accent") }, main_: { value: plain("main") } };
  const mesh = (list, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(list, 3)); return Object.assign(new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, side: THREE.DoubleSide, uniforms: look, ...extra })), { frustumCulled: false }); };
  const solid = mesh(spots, { vertexShader: `in vec3 way; in vec4 paint; in float zone; uniform mat4 put_; uniform float unit, lit[${N}]; uniform vec3 heart[${N}], low[${N}]; out vec3 vN, vO, vV, vL; out vec4 vP; out float vG; flat out vec3 vB;
      void main() { int z = int(zone + .5); vN = way; vO = position; vP = paint; vG = lit[z]; vL = heart[z]; vB = low[z]; vV = normalize(mat3(put_) * way); vec4 p = put_ * vec4(position, 1.); p.z -= unit * .012; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `precision highp float; in vec3 vN, vO, vV, vL; in vec4 vP; in float vG; flat in vec3 vB; out vec4 put; uniform vec3 gold, room; uniform float show, see, land, tall; uniform vec4 pads[${pads.length}]; uniform float level[${pads.length}];
      void main() {
        if (vO.y > show * tall + .001) discard; vec3 n = normalize(vN), d = vL - vO; float l = length(d), near = exp(-l * l * 3.2) * max(0., dot(n, d / l) * .8 + .2) * vG;
        vec3 c = vP.rgb * mix(vec3(.80, .855, .815), vec3(1.), .5 + .5 * dot(normalize(vV), normalize(vec3(-.35, .8, .5))));
        if (vP.a < -.5) { // The shell of a room: darker in the corners, cooler while its lamp is off.
          vec3 a = vO - vB, b = room - a, k = 1. - abs(n), s = exp(-max(a, 0.) * 11.) * k, t = exp(-max(b, 0.) * 11.) * k; c *= (1. - .16 * s.x) * (1. - .16 * t.x) * (1. - .2 * s.y) * (1. - .13 * t.y) * (1. - .16 * s.z); c *= mix(vec3(.86, .90, .885), vec3(1.), vG);
        }
        c = mix(c, vec3(1., .87, .5) * (.4 + .6 * vP.rgb), clamp(near * ${rooms ? ".55" : "1.1"}, 0., .85));
        if (n.y > .5) { float s = 0.; for (int i = 0; i < ${pads.length}; i++) if (abs(vO.y - level[i]) < .012) { vec2 q = abs(vO.xz - pads[i].xy - vec2(.02, -.012)) - pads[i].zw; float r = length(max(q, 0.)), wide = 26. / (1. + 6. * pads[i].z); s = max(s, (.62 * exp(-r * wide * 2.4) + .38 * exp(-r * wide * .8)) * (i == 0 ? land : 1.)); } c *= mix(vec3(1.), vec3(.60, .70, .63), s * .85); }
        if (vP.a > 1.5) c = mix(c, mix(gold, vec3(1., .95, .74), .6), vG); else if (vP.a > 0.) c = mix(c, mix(gold, vec3(1., .93, .66), .45), smoothstep(vP.a - .12, vP.a, vG * 1.12) * step(vP.a, .82));
        put = vec4(c, see);
      }` });
  solid.geometry.setAttribute("way", new THREE.Float32BufferAttribute(ways, 3)); solid.geometry.setAttribute("paint", new THREE.Float32BufferAttribute(paints, 4)); solid.geometry.setAttribute("zone", new THREE.Float32BufferAttribute(zones, 1)); solid.renderOrder = -1.5;
  // Glass: a little sheen, drawn after the cube.
  const pane = mesh(glass, { depthWrite: false, vertexShader: "uniform mat4 put_; out vec3 vO; void main() { vO = position; gl_Position = projectionMatrix * viewMatrix * put_ * vec4(position, 1.); }", fragmentShader: "precision highp float; in vec3 vO; out vec4 put; uniform float show, see, tall; void main() { if (vO.y > show * tall) discard; float s = vO.x * 1.7 + vO.y * 1.2 + vO.z, band = smoothstep(.0, .02, sin(s * 3.1) - .55) * .1; put = vec4(vec3(.93, .98, .95), (.012 + band) * see); }" }); pane.renderOrder = 4;
  const data = new Float32Array(1024 * Math.ceil(segs.length * 3 / 1024) * 4); segs.forEach((s, i) => data.set(s, i * 12)); const map = new THREE.DataTexture(data, 1024, data.length / 4096, THREE.RGBAFormat, THREE.FloatType); map.needsUpdate = true;
  const lines = mesh([], { depthWrite: false, uniforms: { ...look, map: { value: map } }, fragmentShader: `precision highp float; in vec4 vC; out vec4 put; ${ink} void main() { put = vec4(vC.rgb, vC.a * cover()); }`, vertexShader: `precision highp float; precision highp sampler2D; uniform sampler2D map; uniform mat4 put_; uniform float unit, show, see, tall, clock, flow[${N}]; uniform vec3 main_, gold; out vec4 vC; ${strip}
    vec4 get(int i) { return texelFetch(map, ivec2(i % 1024, i / 1024), 0); }
    void main() {
      int c = gl_VertexID % 6, i = gl_VertexID / 6; float side = c == 0 || c == 1 || c == 3 ? -1. : 1., t = c == 1 || c == 2 || c == 4 ? 1. : 0.; vec4 a = get(i * 3), b = get(i * 3 + 1), e = get(i * 3 + 2);
      float top = show * tall + .001, on = step(b.w, top); vec3 q = mix(a.xyz, b.xyz, t), o = mix(b.xyz, a.xyz, t); if (q.y > top && on > 0.) q = mix(o, q, (top - o.y) / (q.y - o.y)); // cut at the height the building has reached
      float wide = a.w; vec3 hue = main_; if (e.y > .5) { float f = flow[int(e.x + .5)]; on = step(e.z + .0001, f); q = mix(a.xyz, b.xyz, t * clamp((f - e.z) / (e.w - e.z), 0., 1.)); hue = gold; } // gold wires grow from the cube to their room
      vec3 A = (put_ * vec4(a.xyz, 1.)).xyz, B = (put_ * vec4(b.xyz, 1.)).xyz, p = (put_ * vec4(q, 1.)).xyz;
      float w = e.y > .5 ? max(.55, unit * .0036) : wide * clamp(unit / 125., .6, 1.5) * 1.05; vec2 run = B.xy - A.xy; if (e.y < .5 && wide > .69) p.xy += normalize(run + 1e-5) * w * (t - .5); /* longer by half a line at each end, so corners close */ vC = vec4(hue, see * on * (a.w < .7 ? .7 : .95)); gl_Position = projectionMatrix * viewMatrix * vec4(p + vec3(edge(run, w, side), 0.), 1.); }` });
  lines.geometry.deleteAttribute("position"); lines.geometry.setDrawRange(0, segs.length * 6); lines.renderOrder = 5;
  const group = new THREE.Group(); group.add(solid, pane, lines); return Object.assign(group, { look });
}
