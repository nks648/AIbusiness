// A small company as a model: hall, office, truck, trees and people. There are three sizes: a workshop, a small firm and a company. Pale faces with fine lines, like an architect's model.
import * as THREE from "./lib/three.module.min.js";
import { strip, ink, plain } from "./threads.js";

// Sizes in model units, the same scale for all three. y is up, z points to the viewer. "cube" is the size of the AI cube in the hall.
const PLANS = [
  { cube: .34, plate: [.56, .52], hall: { x0: -.4, x1: .16, z0: -.3, z1: .24, h: .5, roof: .2, teeth: 1 }, trees: [[.38, .06, 1]], people: [[.3, .32, 1, "accent"]] },
  { cube: .42, plate: [.84, .62], hall: { x0: -.68, x1: .14, z0: -.4, z1: .28, h: .53, roof: .2, teeth: 2 }, office: { x0: .24, x1: .62, z0: -.36, z1: .2, h: .68, floors: 3, cols: 3, deep: 4 }, truck: [-.52, .38], trees: [[-.71, .47, .95], [.72, .38, 1.05]], people: [[.3, .36, 1, "main"], [.44, .42, .95, "accent"], [.02, .44, 1.02, "main"]] },
  { cube: .5, plate: [1.16, .72], hall: { x0: -1, x1: .3, z0: -.46, z1: .4, h: .56, roof: .2, teeth: 3 }, office: { x0: .4, x1: .92, z0: -.42, z1: .3, h: 1.2, floors: 6, cols: 4, deep: 5 }, truck: [-.62, .5], trees: [[-1.03, .55, 1], [1.03, .5, 1.15], [1.05, -.1, .85], [.32, -.58, .9]], people: [[.5, .46, 1, "main"], [.6, .52, .94, "accent"], [.8, .5, 1.03, "main"], [.03, .56, .97, "main"]] }
];

function build(plan) {
  const HALL = plan.hall, OFFICE = plan.office;
  const spots = [], ways = [], paints = [], segs = [], glass = [];
  const WHITE = [1, 1, 1], WALL = [.972, .968, .94], DARK = [.08, .325, .235], LEAF = [.62, .77, .67], WIN = [.80, .87, .83], ACC = [.973, .71, 0];
  const line = (a, b, w = 1) => segs.push([...a, w, ...b, Math.min(a[1], b[1])]);
  const face = (list, a, b, c, d, n, paint, lit = 0) => { for (const p of [a, b, c, a, c, d]) { list.push(...p); if (list === spots) { ways.push(...n); paints.push(...paint, lit); } } };
  const box = (x0, y0, z0, x1, y1, z1, paint = WALL, w = 1) => {
    const v = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
    face(spots, v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), [0, 0, 1], paint); face(spots, v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), [0, 0, -1], paint);
    face(spots, v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), [1, 0, 0], paint); face(spots, v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0), [-1, 0, 0], paint);
    face(spots, v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0), [0, 1, 0], paint); face(spots, v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), [0, -1, 0], paint);
    if (w) for (const [a, b] of [[[0, 0, 0], [1, 0, 0]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 0], [0, 0, 1]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [1, 1, 0]], [[0, 1, 1], [1, 1, 1]], [[0, 1, 0], [0, 1, 1]], [[1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[0, 0, 1], [0, 1, 1]], [[1, 0, 1], [1, 1, 1]]]) line(v(...a), v(...b), w);
  };
  // A round body from a list of [radius, height].
  const turn = (x, z, y, list, paint, rings = [], sides = 28) => {
    const at = (r, h, i) => { const a = i / sides * Math.PI * 2; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; };
    for (let k = 0; k < list.length - 1; k++) { const [r, h] = list[k], [q, g] = list[k + 1], up = (r - q) / (Math.hypot(r - q, g - h) || 1), out = (g - h) / (Math.hypot(r - q, g - h) || 1); for (let i = 0; i < sides; i++) { const a = (i + .5) / sides * Math.PI * 2; face(spots, at(r, h, i + 1), at(r, h, i), at(q, g, i), at(q, g, i + 1), [Math.cos(a) * out, up, Math.sin(a) * out], paint); } }
    for (const [r, h, w = .6] of rings) for (let i = 0; i < sides; i++) line(at(r * 1.012, h, i), at(r * 1.012, h, i + 1), w);
  };
  const ball = (r, h, n = 9) => Array.from({ length: n + 1 }, (_, i) => [Math.sin(i / n * Math.PI) * r, h - Math.cos(i / n * Math.PI) * r]);
  const windows = (n, m, x0, x1, y0, y1, at, normal, gap = .22) => { // A grid of windows. Some light up when the cube arrives.
    const w = (x1 - x0) / n, h = (y1 - y0) / m;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = x0 + w * (i + gap / 2), b = x0 + w * (i + 1 - gap / 2), c = y0 + h * (j + gap), d = y0 + h * (j + 1 - gap), P = [at(a, c), at(b, c), at(b, d), at(a, d)];
      face(spots, ...P, normal, WIN, .25 + .75 * ((i * 7 + j * 5 + n) % 11) / 10); for (let k = 0; k < 4; k++) line(P[k], P[(k + 1) % 4], .5);
    }
  };

  // Ground plate with round corners.
  const R = .16, [X, Z] = plan.plate, rim = []; for (const [cx, cz, s] of [[X - R, Z - R, 0], [-X + R, Z - R, 1], [-X + R, -Z + R, 2], [X - R, -Z + R, 3]]) for (let i = 0; i <= 10; i++) { const a = (s + i / 10) * Math.PI / 2; rim.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
  rim.forEach(([x, z], i) => { const [u, w] = rim[(i + 1) % rim.length], l = Math.hypot(w - z, u - x) || 1; for (const p of [[0, 0, 0], [u, 0, w], [x, 0, z]]) { spots.push(...p); ways.push(0, 1, 0); paints.push(...WHITE, 0); } if (l > 1e-6) { face(spots, [u, -.075, w], [x, -.075, z], [x, 0, z], [u, 0, w], [(w - z) / l * -1, 0, (u - x) / l], WALL); for (const [y, k] of [[0, 1.1], [-.025, .4], [-.05, .4], [-.075, 1.1]]) line([x, y, z], [u, y, w], k); } });

  // Hall. The back and left walls are solid, the front, the right side and the roof are glass, so the cube can be seen.
  { const { x0, x1, z0, z1, h, roof, teeth } = HALL, w = (x1 - x0) / teeth;
    face(spots, [x0, .004, z1], [x1, .004, z1], [x1, .004, z0], [x0, .004, z0], [0, 1, 0], WALL); face(spots, [x0, 0, z0], [x1, 0, z0], [x1, h, z0], [x0, h, z0], [0, 0, 1], WALL); face(spots, [x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], [1, 0, 0], WALL);
    for (let y = .07; y < h; y += .07) line([x0, y, z0], [x1, y, z0], .32); // boards on the back wall
    for (let i = 1; i < 8; i++) line([x0 + (x1 - x0) * i / 8, .006, z0], [x0 + (x1 - x0) * i / 8, .006, z1], .25); for (let i = 1; i < 5; i++) line([x0, .006, z0 + (z1 - z0) * i / 5], [x1, .006, z0 + (z1 - z0) * i / 5], .25);
    for (const z of [z0, z1]) for (const x of [x0, x1]) line([x, 0, z], [x, h, z], 1.3); for (const z of [z0, z1]) { line([x0, 0, z], [x1, 0, z], 1.1); line([x0, h, z], [x1, h, z], 1.1); } for (const x of [x0, x1]) { line([x, h, z0], [x, h, z1], 1.1); line([x, 0, z0], [x, 0, z1], 1.1); }
    for (let i = 1; i < 9; i++) line([x0 + (x1 - x0) * i / 9, 0, z1], [x0 + (x1 - x0) * i / 9, h, z1], .5); line([x0, h * .82, z1], [x1, h * .82, z1], .5); for (let i = 1; i < 6; i++) line([x1, 0, z0 + (z1 - z0) * i / 6], [x1, h, z0 + (z1 - z0) * i / 6], .5);
    face(glass, [x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]); face(glass, [x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1]);
    for (let t = 0; t < teeth; t++) { // the saw roof: one steep side, one long slope
      const a = x0 + w * t, b = a + w, top = h + roof;
      for (const z of [z0, z1]) { line([a, h, z], [a, top, z], 1); line([a, top, z], [b, h, z], 1.1); } line([a, top, z0], [a, top, z1], 1.3); line([b, h, z0], [b, h, z1], .9);
      for (let i = 1; i < 6; i++) { const z = z0 + (z1 - z0) * i / 6; line([a, top, z], [b, h, z], .45); line([a, h, z], [a, top, z], .45); } line([a + w / 2, h + roof / 2, z0], [a + w / 2, h + roof / 2, z1], .45);
      face(glass, [a, top, z1], [b, h, z1], [b, h, z0], [a, top, z0]); for (const p of [[a, h, z1], [b, h, z1], [a, top, z1]]) glass.push(...p);
    } }

  // Office with lit windows, a door and a roof edge.
  if (OFFICE) { const { x0, x1, z0, z1, h, floors, cols, deep } = OFFICE; box(x0, 0, z0, x1, h, z1, WHITE, 1.2); windows(cols, floors, x0 + .03, x1 - .03, .2, h - .03, (x, y) => [x, y, z1 + .002], [0, 0, 1]); windows(deep, floors, z0 + .03, z1 - .03, .2, h - .03, (z, y) => [x1 + .002, y, -z + z0 + z1], [1, 0, 0]);
    box(x0 + .035, h, z0 + .035, x1 - .035, h + .03, z1 - .035, WALL, .6); box(x0 + .1, h + .03, z0 + .1, x0 + .27, h + .1, z0 + .3, WALL, .7); for (let i = 1; i < 5; i++) line([x0 + .1, h + .03 + i * .014, z0 + .3], [x0 + .27, h + .03 + i * .014, z0 + .3], .35);
    const d = (x0 + x1) / 2, D = [[d - .07, 0, z1 + .003], [d + .07, 0, z1 + .003], [d + .07, .15, z1 + .003], [d - .07, .15, z1 + .003]]; face(spots, ...D, [0, 0, 1], DARK); line([d, 0, z1 + .005], [d, .15, z1 + .005], .5); box(d - .12, .165, z1, d + .12, .18, z1 + .09, WHITE, .7); }
  // A bridge between hall and office.
  if (OFFICE) box(HALL.x1, .3, -.12, OFFICE.x0, .44, .08, WHITE, .8); if (OFFICE) windows(1, 1, HALL.x1 + .005, OFFICE.x0 - .005, .3, .44, (x, y) => [x, y, .082], [0, 0, 1], .3);

  // Truck at the front of the hall.
  if (plan.truck) { const [x, z] = plan.truck, y = .035; box(x, y, z, x + .3, y + .165, z + .13, WHITE, .9); box(x + .31, y, z + .005, x + .4, y + .115, z + .125, ACC, .9); const c = x + .4015; face(spots, [c, y + .06, z + .118], [c, y + .06, z + .012], [c, y + .105, z + .012], [c, y + .105, z + .118], [1, 0, 0], WIN); face(spots, [x + .335, y + .06, z + .1262], [x + .395, y + .06, z + .1262], [x + .395, y + .105, z + .1262], [x + .335, y + .105, z + .1262], [0, 0, 1], WIN);
    for (const u of [.06, .13, .35]) for (const q of [z + .131, z - .001]) { const m = 18, r = .035, P = i => [x + u + Math.cos(i / m * 6.2832) * r, r + .001 + Math.sin(i / m * 6.2832) * r, q]; for (let i = 0; i < m; i++) { for (const p of [[x + u, r + .001, q], P(i), P(i + 1)]) { spots.push(...p); ways.push(0, 0, 1); paints.push(.12, .13, .11, 0); } } }
    for (let i = 1; i < 7; i++) line([x + .3 * i / 7, y, z + .131], [x + .3 * i / 7, y + .165, z + .131], .3); }
  // Trees and people.
  for (const [x, z, s] of plan.trees) { turn(x, z, 0, [[.008 * s, 0], [.008 * s, .09 * s]], DARK, [], 10); const r = .075 * s, c = .15 * s; turn(x, z, 0, ball(r, c), LEAF, [-.7, -.45, -.2, .05, .3, .55, .78].map(k => [r * Math.sqrt(1 - k * k), c + r * k, .5])); }
  for (const [x, z, s, paint] of plan.people) turn(x, z, 0, [[.002, 0], [.02 * s, .004], [.024 * s, .06 * s], [.017 * s, .082 * s], [.004, .088 * s], ...ball(.0165 * s, .108 * s, 7)], paint === "main" ? DARK : ACC, [], 18);
  return { spots, ways, paints, segs, glass };
}

export function makeCompany(ratio, size = 2) {
  const plan = PLANS[size], { x0, x1, z0, z1 } = plan.hall, heart = new THREE.Vector3((x0 + x1) / 2 + .02, plan.cube / 2 + .04, (z0 + z1) / 2 + .01); // The place for the AI cube.
  // Where things stand on the ground, for soft contact shadows: centre and half size. The first one is the cube.
  const o = plan.office, k = plan.truck, half = plan.cube * .47, pads = [[heart.x, heart.z, half, half], ...(o ? [[(o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, (o.x1 - o.x0) / 2, (o.z1 - o.z0) / 2]] : []), ...(k ? [[k[0] + .2, k[1] + .065, .19, .055]] : []), ...plan.trees.map(([x, z, s]) => [x, z, .012 * s, .012 * s]), ...plan.people.map(([x, z, s]) => [x, z, .01 * s, .01 * s])].map(p => new THREE.Vector4(...p));
  const { spots, ways, paints, segs, glass } = build(plan), look = { ratio, put_: { value: new THREE.Matrix4() }, unit: { value: 100 }, show: { value: 1 }, lit: { value: 1 }, see: { value: 1 }, heart: { value: heart }, pads: { value: pads }, land: { value: 1 }, gold: { value: plain("accent") }, main_: { value: plain("main") } };
  const mesh = (list, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(list, 3)); return Object.assign(new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, side: THREE.DoubleSide, uniforms: look, ...extra })), { frustumCulled: false }); };
  const solid = mesh(spots, { vertexShader: `in vec3 way; in vec4 paint; uniform mat4 put_; uniform float unit; out vec3 vN, vO, vV; out vec4 vP; void main() { vN = way; vO = position; vP = paint; vV = normalize(mat3(put_) * way); vec4 p = put_ * vec4(position, 1.); p.z -= unit * .012; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `precision highp float; in vec3 vN, vO, vV; in vec4 vP; out vec4 put; uniform vec3 gold, heart; uniform float show, lit, see, land; uniform vec4 pads[${pads.length}];
      void main() { if (vO.y > show * 1.5 + .001) discard; vec3 n = normalize(vN), d = heart - vO; float l = length(d), near = exp(-l * l * 3.2) * max(0., dot(n, d / l) * .8 + .2) * lit;
        vec3 c = vP.rgb * mix(vec3(.80, .855, .815), vec3(1.), .5 + .5 * dot(normalize(vV), normalize(vec3(-.35, .8, .5)))); c = mix(c, vec3(1., .87, .5) * (.4 + .6 * vP.rgb), clamp(near * 1.1, 0., .85)); if (vO.y < .01 && n.y > .5) { float s = 0.; for (int i = 0; i < ${pads.length}; i++) { vec2 d = abs(vO.xz - pads[i].xy - vec2(.02, -.012)) - pads[i].zw; float l = length(max(d, 0.)), wide = 26. / (1. + 6. * pads[i].z); s = max(s, (.62 * exp(-l * wide * 2.4) + .38 * exp(-l * wide * .8)) * (i == 0 ? land : 1.)); } c *= mix(vec3(1.), vec3(.60, .70, .63), s * .85); }
        if (vP.a > 0.) c = mix(c, mix(gold, vec3(1., .93, .66), .45), smoothstep(vP.a - .12, vP.a, lit * 1.12) * step(vP.a, .82)); put = vec4(c, see); }` });
  solid.geometry.setAttribute("way", new THREE.Float32BufferAttribute(ways, 3)); solid.geometry.setAttribute("paint", new THREE.Float32BufferAttribute(paints, 4)); solid.renderOrder = -1.5;
  // Glass: a little sheen, drawn after the cube.
  const pane = mesh(glass, { depthWrite: false, vertexShader: "uniform mat4 put_; out vec3 vO; void main() { vO = position; gl_Position = projectionMatrix * viewMatrix * put_ * vec4(position, 1.); }", fragmentShader: "precision highp float; in vec3 vO; out vec4 put; uniform float show, see; void main() { if (vO.y > show * 1.5) discard; float s = vO.x * 1.7 + vO.y * 1.2 + vO.z, band = smoothstep(.0, .02, sin(s * 3.1) - .55) * .1; put = vec4(vec3(.93, .98, .95), (.012 + band) * see); }" }); pane.renderOrder = 4;
  const data = new Float32Array(1024 * Math.ceil(segs.length * 2 / 1024) * 4); segs.forEach((s, i) => data.set(s, i * 8)); const map = new THREE.DataTexture(data, 1024, data.length / 4096, THREE.RGBAFormat, THREE.FloatType); map.needsUpdate = true;
  const lines = mesh([], { depthWrite: false, uniforms: { ...look, map: { value: map } }, fragmentShader: `precision highp float; in vec4 vC; out vec4 put; ${ink} void main() { put = vec4(vC.rgb, vC.a * cover()); }`, vertexShader: `precision highp sampler2D; uniform sampler2D map; uniform mat4 put_; uniform float unit, show, see; uniform vec3 main_; out vec4 vC; ${strip}
    vec4 get(int i) { return texelFetch(map, ivec2(i % 1024, i / 1024), 0); }
    void main() { int c = gl_VertexID % 6, i = gl_VertexID / 6; float side = c == 0 || c == 1 || c == 3 ? -1. : 1., t = c == 1 || c == 2 || c == 4 ? 1. : 0.; vec4 a = get(i * 2), b = get(i * 2 + 1); float top = show * 1.5 + .001, on = step(b.w, top); vec3 q = mix(a.xyz, b.xyz, t), o = mix(b.xyz, a.xyz, t); if (q.y > top && on > 0.) q = mix(o, q, (top - o.y) / (q.y - o.y)); /* cut at the height the building has reached */ vec3 A = (put_ * vec4(a.xyz, 1.)).xyz, B = (put_ * vec4(b.xyz, 1.)).xyz, p = (put_ * vec4(q, 1.)).xyz;
      float w = a.w * clamp(unit / 125., .6, 1.5) * 1.05; vC = vec4(main_, see * on * (a.w < .7 ? .7 : .95)); gl_Position = projectionMatrix * viewMatrix * vec4(p + vec3(edge(B.xy - A.xy, w, side), 0.), 1.); }` });
  lines.geometry.deleteAttribute("position"); lines.geometry.setDrawRange(0, segs.length * 6); lines.renderOrder = 5;
  const company = new THREE.Group(); company.add(solid, pane, lines); return Object.assign(company, { look, heart, cube: plan.cube });
}
