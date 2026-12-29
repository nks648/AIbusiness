// The AI cube (dark lacquer with gold inlay), its glow, and the hand drawn with fine lines.
import * as THREE from "./lib/three.module.min.js";
import { RoundedBoxGeometry } from "./lib/RoundedBoxGeometry.js";
import { COLOUR } from "./studio.js";
import { strip, ink, plain } from "./threads.js";

// All patterns are formulas, not pictures. They stay sharp however close you look.
const inlay = `
varying vec3 vSpot, vWay;
float cell(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bar(vec2 p, vec2 a, vec2 b) { vec2 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float ring(vec2 p, float s, float r) { vec2 q = abs(p) - s + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
// The letters A and I, in German K and I.
uniform float german;
float letters(vec2 p) {
  p /= .47; const float w = .15; float y = abs(p.y) - .72;
  vec2 a = p + vec2(.37, 0.); float lean = .4 / 1.44, x = abs(a.x) - (.72 - a.y) * lean, legs = max((abs(x) - w) * .964, y), inside = max(abs(a.y + .27) - w * .82, abs(a.x) - (.72 - a.y) * lean);
  if (german > .5) {
    float stem = max(abs(p.x + .7) - w * .98, y), arm = dot(p - vec2(-.5, -.1), vec2(.871, -.49)), leg = dot(p - vec2(-.3, .2), vec2(.951, .31));
    legs = inside = min(stem, min(max(max(abs(arm) - w * .95, y), -.68 - p.x), max(max(abs(leg) - w * .97, y), -arm)));
  }
  float i = max(abs(p.x - .52) - w * .98, y); return min(min(legs, inside), i) * .47;
}
// Hemp leaf, an old Japanese pattern.
float leaf(vec2 p) {
  p *= 3.2; const vec2 s = vec2(1., 1.7320508); vec2 a = mod(p, s) - s * .5, b = mod(p + s * .5, s) - s * .5, q = dot(a, a) < dot(b, b) ? a : b; q = abs(q); float d = min(q.y, abs(q.y - q.x * 1.7320508) * .5);
  d = min(d, min(abs(q.x - .5), abs(q.x * .5 + q.y * .8660254 - .5))); vec2 m = vec2(.5, .2886751); d = min(d, min(bar(q, m, vec2(1., 0.)), bar(q, m, vec2(.5, .8660254)))); vec2 n = vec2(0., .5773503); return min(d, bar(q, n, vec2(.5, .8660254))) / 3.2;
}
float gold(vec3 s) {
  vec3 a = abs(s); vec2 p; float d;
  if (a.z >= a.x && a.z >= a.y) { p = vec2(s.x * sign(s.z), s.y) * 2.; d = letters(p); }
  else { p = a.x > a.y ? vec2(s.z, s.y) * 2. : vec2(s.x, s.z) * 2.; d = max(leaf(p) - .0085, ring(p, .755, .135)); }
  return min(d, abs(ring(p, .76, .14)) - .011);
}`;

// A small photo studio only for the cube: a dark room, one large soft lamp and two narrow ones.
function room(renderer) {
  const studio = new THREE.Scene(); studio.background = new THREE.Color("#16241d");
  const lamp = (x, y, z, w, h, inner, outer) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { a: { value: inner }, b: { value: outer } }, vertexShader: "varying vec2 p; void main() { p = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 p; uniform float a, b; void main() { vec2 d = abs(p - .5) * 2.; float e = (1. - smoothstep(.82, 1., d.x)) * (1. - smoothstep(.82, 1., d.y)); gl_FragColor = vec4(vec3(1., .985, .95) * mix(b, a, p.y) * e + vec3(.09, .14, .115) * (1. - e), 1.); }" }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  lamp(-5, 6, 7, 7, 5, 9, 3); lamp(0, 10, 0, 9, 6, 6, 4); lamp(9, 1.5, 3, 1.6, 9, 9, 4); lamp(-9, -1, 2, 1.2, 8, 5, 3); lamp(-7.4, .9, 4.6, 5, 5.4, 2.6, .5);
  return new THREE.PMREMGenerator(renderer).fromScene(studio, .01).texture;
}

export function makeCube(renderer, around = room(renderer)) {
  const material = new THREE.MeshPhysicalMaterial({ color: "#062a1e", specularIntensity: .25, roughness: .55, metalness: 0, clearcoat: 1, clearcoatRoughness: .035, envMapIntensity: 1, transparent: true, envMap: around }), look = { turned: { value: new THREE.Matrix4() }, size: { value: 100 }, heat: { value: 1 }, german: { value: 0 }, metal: { value: new THREE.Color(COLOUR.accent) } };
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, look);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot, vWay;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position; vWay = objectNormal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float size, heat; uniform vec3 metal; uniform mat4 turned;" + inlay)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float far_ = gold(vSpot), px = max(length(vec2(dFdx(far_), dFdy(far_))), 1e-5), on = clamp(.5 - far_ / px, 0., 1.), glow = exp(-max(far_, 0.) * 26.);
        // Gold dust under the lacquer. Finer dust appears when you look closer.
        float dust = 0., fine = length(fwidth(vSpot)); vec3 q = abs(vSpot); vec2 g = q.z >= q.x && q.z >= q.y ? vSpot.xy : q.x > q.y ? vSpot.zy + 3. : vSpot.xz + 7.;
        for (int i = 0; i < 3; i++) { float n = i == 0 ? 46. : i == 1 ? 105. : 260.; vec2 c = floor(g * n), f = fract(g * n) - .5; float r = cell(c), w = .1 + .22 * cell(c + 9.); vec2 o = (vec2(cell(c + 3.), cell(c + 5.)) - .5) * .5; float d = length(f - o) - w, e = fine * n * .8; dust = max(dust, step(.86, r) * clamp(.5 - d / max(e, .02), 0., 1.) * (1. - smoothstep(.35, 1.1, e)) * (.35 + .65 * cell(c + 13.))); }
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, metal * .8, dust * .75), metal, on);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, .3, max(on, dust * .6));")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = max(on * .92, dust * .8);")
      // The gold sits a little higher than the lacquer, so its edge catches light.
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        // Polished faces are never perfectly flat. A small bulge makes reflections run across them.
        vec3 up0 = normalize(vWay); normal = normalize(normal + mat3(viewMatrix) * mat3(turned) * (vSpot - up0 * dot(vSpot, up0)) * .34);
        float powder = (cell(floor(g * 420.)) - .5) * (1. - smoothstep(.3, 1., fine * 420.)) + (cell(floor(g * 150. + 40.)) - .5) * .5 * (1. - smoothstep(.3, 1., fine * 150.)); normal = normalize(normal + vec3(powder, powder * .7, 0.) * .32 * on);
        float up_ = smoothstep(.012, -.012, far_) * .012 * size; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 grad = sign(det) * (dFdx(up_) * r1 + dFdy(up_) * r2); normal = normalize(abs(det) * normal - grad);`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += metal * (on * .4 + glow * .085) * heat;");
  };
  const cube = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 10, .13), material); cube.look = look; cube.renderOrder = 3; cube.frustumCulled = false; return cube;
}

// Soft gold light behind the cube and along the line that leaves it.
export function makeGlow() {
  const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, uniforms: { gold: { value: plain("accent") }, spot: { value: new THREE.Vector3() }, view: { value: new THREE.Vector4() }, full: { value: new THREE.Vector2() }, power: { value: 1 } },
    vertexShader: "uniform vec4 view; out vec2 p; void main() { p = view.xy + vec2(uv.x, 1. - uv.y) * view.zw; gl_Position = vec4(position.xy * 2., 0., 1.); }",
    fragmentShader: `precision highp float; in vec2 p; out vec4 put; uniform vec3 gold, spot; uniform float power; uniform vec2 full;
      void main() { vec2 d = (p - spot.xy) / spot.z; float r = length(d), a = .62 * exp(-r * r * 1.1) + .13 * exp(-r * r * .3); float x = max(0., d.x), end = 1. - smoothstep(.55, 1., (p.x - spot.x) / (full.x - spot.x + 1.));
        a += step(0., d.x) * (.6 * exp(-d.y * d.y * (26. + x * 30.)) + .14 * exp(-d.y * d.y * 5.)) * mix(end, 1., .35) * smoothstep(0., .5, x);
        float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; put = vec4(mix(gold, vec3(1., .93, .7), .35), clamp(a * power + grain / 255., 0., 1.)); }` });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material); glow.renderOrder = -3; glow.frustumCulled = false; return glow;
}

// Loads a hand and draws it with lines, like the picture on a bank note: darker parts get thicker lines.
export async function makeHand(url, ratio) {
  const raw = await (await fetch(url)).arrayBuffer(), [n, m, f] = new Uint32Array(raw, 0, 3), spots = new Int16Array(raw, 12, n * 6), marks = new Int8Array(raw, 12 + n * 12, n * 4), body = new Int16Array(raw, 12 + n * 16, m * 6), faces = new Uint16Array(raw, 12 + n * 16 + m * 12, f * 3);
  const SMOOTH = 4, WIDE = 1536, data = new Float32Array(WIDE * Math.ceil((n + 1) * 3 / WIDE) * 4), S = 4 / 32767;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { data[i * 12 + k] = spots[i * 6 + k] * S; data[i * 12 + 4 + k] = spots[i * 6 + 3 + k] * S; data[i * 12 + 8 + k] = marks[i * 4 + k] / 127; data[i * 12 + 3] = marks[i * 4 + 3]; }
  const map = new THREE.DataTexture(data, WIDE, data.length / WIDE / 4, THREE.RGBAFormat, THREE.FloatType); map.needsUpdate = true;
  const look = { map: { value: map }, ratio, grip: { value: 0 }, put_: { value: new THREE.Matrix4() }, unit: { value: 100 }, lamp: { value: new THREE.Vector4(0, 0, 0, 1) }, see: { value: 1 }, fade: { value: new THREE.Vector2(1.15, 2.15) }, warm: { value: 1 }, main_: { value: plain("main") }, gold: { value: plain("accent") } };
  const lines = new THREE.BufferGeometry(); lines.setDrawRange(0, (n - 1) * 6 * SMOOTH);
  const drawing = new THREE.Mesh(lines, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: look, vertexShader: `precision highp float; precision highp sampler2D;
    uniform sampler2D map; uniform float grip, unit, see, warm; uniform mat4 put_; uniform vec4 lamp; uniform vec2 fade; uniform vec3 main_, gold; out vec4 vC; ${strip}
    vec4 get(int i, int part) { int k = i * 3 + part; return texelFetch(map, ivec2(k % ${WIDE}, k / ${WIDE}), 0); }
    vec3 spot(int i) { return (put_ * vec4(mix(get(i, 0).xyz, get(i, 1).xyz, grip), 1.)).xyz; }
    void main() {
      int c = gl_VertexID % 6, part = gl_VertexID / 6, i = part / ${SMOOTH}, j = i + 1; float side = c == 0 || c == 1 || c == 3 ? -1. : 1., t = (float(part % ${SMOOTH}) + (c == 1 || c == 2 || c == 4 ? 1. : 0.)) / ${SMOOTH}.;
      // A smooth curve through four neighbours, so a line has no corners when you zoom in.
      int here = int(get(i, 0).w), next = int(get(i + 2, 0).w); vec3 p1 = spot(i), p2 = spot(j), a = (here & 1) == 1 ? spot(i - 1) : p1, b = (next & 1) == 1 ? spot(i + 2) : p2, m1 = (p2 - a) * .5, m2 = (b - p1) * .5, k1 = 3. * (p2 - p1) - 2. * m1 - m2, k2 = 2. * (p1 - p2) + m1 + m2;
      vec3 p = p1 + t * (m1 + t * (k1 + t * k2)), run = m1 + t * (2. * k1 + 3. * t * k2);
      vec3 n = normalize(mat3(put_) * mix(get(i, 2).xyz, get(j, 2).xyz, t)), l = lamp.xyz - p; float d = length(l), lit = max(0., dot(n, l / d)), close = exp(-d * d / (lamp.w * lamp.w)), shade = clamp(1. - (.35 + .45 * dot(n, normalize(vec3(-.5, .75, .5))) + lit * close * .9), 0., 1.);
      float x = mix(get(i, 0).x, get(j, 0).x, t), gone = 1. - smoothstep(fade.x, fade.y, x), thin = (here & 2) == 2 ? smoothstep(100., 165., unit) : 1., wide = (.45 + 1.75 * shade) * clamp(unit / 190., .55, 1.35);
      vC = vec4(mix(main_, gold, warm * clamp(close * (.35 + lit) * 1.25, 0., 1.)), see * gone * thin * smoothstep(-.02, .22, n.z)); bool cut = (int(get(i + 1, 0).w) & 1) == 0;
      gl_Position = projectionMatrix * viewMatrix * vec4(p + vec3(edge(run.xy, wide, side), 0.), 1.); if (cut) gl_Position = vec4(2., 2., 2., 1.);
    }`, fragmentShader: `precision highp float; in vec4 vC; out vec4 put; ${ink} void main() { put = vec4(vC.rgb, vC.a * cover()); }` }));
  // The hand itself is not painted. It only hides the lines on its far side.
  const solid = new THREE.BufferGeometry(), A = new Float32Array(m * 3), B = new Float32Array(m * 3); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) { A[i * 3 + k] = body[i * 6 + k] * S; B[i * 3 + k] = body[i * 6 + 3 + k] * S; }
  solid.setAttribute("position", new THREE.BufferAttribute(A, 3)); solid.setAttribute("other", new THREE.BufferAttribute(B, 3)); solid.setIndex(new THREE.BufferAttribute(faces, 1));
  const mask = new THREE.Mesh(solid, new THREE.ShaderMaterial({ colorWrite: false, side: THREE.DoubleSide, uniforms: look, vertexShader: "attribute vec3 other; uniform float grip, unit; uniform mat4 put_; varying float vX; void main() { vX = position.x; vec4 p = put_ * vec4(mix(position, other, grip), 1.); p.z -= unit * .03; gl_Position = projectionMatrix * viewMatrix * p; }", fragmentShader: "varying float vX; uniform vec2 fade; void main() { if (vX > fade.y) discard; gl_FragColor = vec4(1.); }" }));
  const hand = new THREE.Group(); hand.add(mask, drawing); mask.renderOrder = -2; drawing.renderOrder = 2; mask.frustumCulled = drawing.frustumCulled = false; hand.look = look; return hand;
}

// Specks of light that drift away from the cube.
export function makeSpecks(count, shared) {
  const shape = new THREE.BufferGeometry(); shape.setDrawRange(0, count);
  const specks = new THREE.Points(shape, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, uniforms: { ...shared, power: { value: 1 }, main_: { value: plain("main") }, gold: { value: plain("accent") } },
    vertexShader: `precision highp float; uniform vec3 core, main_, gold; uniform float clock, ratio, power; out vec4 vC; out float vR; float rnd(float n) { return fract(sin(n * 78.233 + 1.7) * 43758.5453); }
      void main() { float k = float(gl_VertexID), life = fract(rnd(k) + clock * (.03 + .03 * rnd(k + 5.))), a = (rnd(k + 9.) - .5) * 2.6 + (rnd(k + 2.) < .3 ? 3.1416 : 0.), r = core.z * (.6 + 2.7 * life * (.4 + .6 * rnd(k + 4.)));
        vec2 p = core.xy + vec2(cos(a) * r * 1.35, sin(a) * r * .8 + sin(clock * .7 + k) * 5.); vR = (1. + 2.6 * pow(rnd(k + 6.), 3.)) * ratio * clamp(core.z / 110., .7, 1.3); vC = vec4(rnd(k + 8.) < .7 ? gold : main_, sin(3.1416 * life) * power * .9);
        gl_Position = projectionMatrix * viewMatrix * vec4(p.x, -p.y, 300., 1.); gl_PointSize = vR * 2. + 2.; }`,
    fragmentShader: "precision highp float; in vec4 vC; in float vR; out vec4 put; void main() { float d = length(gl_PointCoord - .5) * (vR * 2. + 2.); put = vec4(vC.rgb, vC.a * clamp(vR + .5 - d, 0., 1.)); }" }));
  specks.renderOrder = -2; specks.frustumCulled = false; return specks;
}
