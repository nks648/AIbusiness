// Many fine threads. The graphics chip works out every point, so the lines stay sharp at any size.
import * as THREE from "./lib/three.module.min.js";
import { COLOUR } from "./studio.js";

export const plain = name => new THREE.Color(COLOUR[name] || name).convertLinearToSRGB();
export const SHAPES = { knot: 0, coil: 1, grow: 2, wave: 3, loop: 4, cord: 5, trip: 6 };

// Turns a middle line into a flat strip with soft edges. Widths are in page pixels.
export const strip = `
uniform float ratio; out float vSide, vHalf;
vec2 edge(vec2 along, float wide, float side) {
  vec2 a = dot(along, along) < 1e-8 ? vec2(1., 0.) : normalize(along);
  vHalf = wide * ratio * .5; vSide = side * (vHalf + 1.); return vec2(-a.y, a.x) * vSide / ratio;
}`;
export const ink = `in float vSide, vHalf; float cover() { float h = max(vHalf, .5); return clamp(h + .5 - abs(vSide), 0., 1.) * min(1., vHalf * 2.); }`;

const common = `
precision highp float; precision highp sampler2D;
#define PI 3.14159265
uniform vec4 box, pull; uniform vec3 core; uniform vec2 full, finger, from[5];
uniform float lit, count, clock, turn, tilt, straight, slim, pluck, pluckAt, touch, way, last, near; uniform sampler2D roads;
float rnd(float n) { return fract(sin(n * 91.345 + 4.1) * 47453.5453); }
float ease(float v) { v = clamp(v, 0., 1.); return v * v * (3. - 2. * v); }
vec3 road(float r, float u) { float at = u * float(textureSize(roads, 0).x - 1); int i = int(at); return mix(texelFetch(roads, ivec2(i, int(r)), 0).xyz, texelFetch(roads, ivec2(min(i + 1, textureSize(roads, 0).x - 1), int(r)), 0).xyz, fract(at)); }
`;

// Each shape gives a place for part t (0 to 1) of thread k. Lane runs from -1 to 1 over all threads.
const shapes = [
  // Home: five loose bundles leave the five tools, tangle, line up at the cube and leave it as one line.
  `vec3 place(float t, float k, float lane) {
    const float MID = .64; float b = mod(k, 5.), f = (floor(k / 5.) + .5) / (count / 5.) * 2. - 1.;
    if (t < MID) {
      float q = t / MID; vec2 s = from[int(b)] , e = vec2(core.x - core.z * .3, core.y), d = e - s; float open = pow(sin(PI * min(1., q * 1.04)), .75) * (1. - ease((q - .62) / .34));
      float p = f * .42 * sin(q * 7. + b) + clock * .16, wide = 1. + .3 * f; vec2 size = vec2(max(near * .3, d.x * .2), near * .3) * open * wide;
      vec3 o = vec3(.62 * sin(q * 11.5 + b * 1.9 + p) + .38 * sin(q * 6.3 + b * 4.1 + p), .6 * cos(q * 11.5 + b * 1.9 + p + .5) + .4 * cos(q * 5.1 + b * 2.7 - p), .7 * sin(q * 9. + b * 3.3 + p) + .3 * cos(q * 5. + b));
      float c = cos(turn - .4), n = sin(turn - .4), h = sin(tilt - .15); o = vec3(o.x * c + o.z * n, o.y - o.z * h, o.z * c - o.x * n);
      float y = mix(mix(s.y, core.y, ease(q)) + o.y * size.y, core.y + lane * core.z * .3, ease((q - .6) / .32)), low = box.y + box.w * .72, soft = box.w * .17; // Low loops stay above the text.
      if (y > low) y = low + soft * (1. - exp((low - y) / soft));
      return vec3(mix(s.x, e.x, q) + o.x * size.x, y, o.z * size.y);
    }
    float r = (t - MID) / (1. - MID), x = core.x + (full.x + 60. - core.x) * r;
    return vec3(x, core.y + lane * (core.z * .3 * exp(-(x - core.x) / (core.z * .42)) + slim * 1.3), 20.);
  }`,
  // Services: a silk band that turns around itself.
  `vec3 place(float t, float k, float lane) {
    float a = t * PI * (box.z < 700. ? 2.9 : 5.2) + clock * .32 + (turn - .4) * 1.4 + lane * .55, h = box.z < 700. ? .3 : .36;
    return vec3(box.x + box.z * (t * 1.16 - .08) + sin(a) * lane * 26., box.y + box.w * (.5 + .07 * sin(t * 6. + clock * .4)) + lane * box.w * h * cos(a), sin(a) * lane * box.w * h);
  }`,
  // Packages: one line that opens up as it runs past three firms, from small to large.
  `vec3 place(float t, float k, float lane) {
    float a = t * PI * 2.9 - clock * .3 + (turn - .4) * 1.4 + lane * (.4 + t), size = core.z * (.03 + 1.1 * pow(t, 1.6)), x = box.x + box.z * (t * 1.14 - .06);
    float wide = box.z < 700. ? .2 : .07; return vec3(x + lane * core.z * wide, mix(mix(from[0].y, from[1].y, ease((x - from[0].x) / (from[1].x - from[0].x))), from[2].y, ease((x - from[1].x) / (from[2].x - from[1].x))) + box.w * .02 * sin(t * 8. + clock * .5) + lane * size * cos(a), sin(a) * lane * size);
  }`,
  // News: a cloth in the wind.
  `vec3 place(float t, float k, float lane) {
    float c = clock * .5, d = sin(turn - .4) * .8, y = lane * box.w * (.2 + .06 * sin(t * 4. - c * .6)), w = sin(t * 7.4 + lane * (1.7 + d) + c) * .12 + sin(t * 3.3 - lane * 2.4 + c * .7) * .09 + sin(t * 13. + lane * 3.1 - c * 1.3) * .035;
    return vec3(box.x + box.z * (t * 1.16 - .08) + lane * 30., box.y + box.w * .56 + y + w * box.w, w * box.w);
  }`,
  // About: two streams go around each other and carry on as one.
  `vec3 place(float t, float k, float lane) {
    float b = mod(k, 2.), f = (floor(k / 2.) + .5) / (count / 2.) * 2. - 1., one = ease((t - .5) / .42), a = t * PI * 3.6 + b * PI + clock * .34 + (turn - .4) * 1.2, h = box.w * .3 * (1. - one);
    float wide = mix(box.w * .1, slim * 3.2, one), c = cos(a * .5 + f * .5 + b);
    return vec3(box.x + box.z * (t * 1.14 - .07), box.y + box.w * .5 + cos(a) * h + f * wide * mix(c, .5, one) + (b * 2. - 1.) * wide * .5 * one + sin(t * 5. + clock * .4) * box.w * .05 * (1. - one), sin(a) * h);
  }`,
  // Contact: a band of silk behind the waving hand.
  `vec3 place(float t, float k, float lane) {
    float a = t * PI * 2.7 - clock * .3 + (turn - .4) + lane * .6;
    return vec3(box.x + box.z * (t * 1.16 - .08), box.y + box.w * (.63 + .05 * sin(t * 5.4 + clock * .4)) + lane * box.w * .13 * cos(a), sin(a) * lane * box.w * .13);
  }`,
  // The journey: a band along drawn lines. Between two drawings it is pulled straight, starting at the left.
  `vec3 middle(float u) {
    float base = min(last, floor(way)), f = way - base, e1 = ease(f * 3. - u), e2 = ease(f * 3. - 1. - u); vec3 a = road(base, u), b = road(min(last, base + 1.), u), c = road(last + 1., u);
    vec3 p = mix(mix(a, c, e1), b, e2); float dx = p.x - core.x, by = exp(-pow(dx / (core.z * 1.7), 4.)) * ease(last - way), yaw = (sin(clock * .55) * .22 + (tilt - .15) * .3 + (turn - .4) * .5) * by;
    return vec3(p.x - dx * (1. - cos(yaw)) + p.z * sin(yaw), p.y + sin(clock * 1.1 + u * 9.) * 5. * by, p.z * cos(yaw) - dx * sin(yaw) * .8);
  }
  vec3 place(float t, float k, float lane) {
    float first = 1. - ease(way), end = ease(way - last + 1.); lane = mix((floor(k / 4.) + .5) / (count / 4.) * 2. - 1., lane, first);
    vec3 a = middle(max(0., t - .002)), b = middle(min(1., t + .002)), m = middle(t); vec2 d = b.xy - a.xy; d = dot(d, d) < 1e-6 ? vec2(1., 0.) : normalize(d);
    // The first drawing is a tangle: every thread goes its own way. Later all of them run side by side.
    float r = rnd(k) * 6.28, q = sin(PI * clamp(t, 0., 1.)); vec2 own = vec2(sin(t * 17. + r + clock * .3) + .5 * sin(t * 41. + r * 3.), cos(t * 13. + r * 2. - clock * .25) + .5 * cos(t * 37. + r)) * near * (.03 + .17 * q * rnd(k + 5.));
    return vec3(m.xy + vec2(-d.y, d.x) * lane * slim * mix(10.4, 1.2, end) * (1. - first) + own * first, m.z + own.x * first);
  }`
];

const vertex = kind => common + strip + shapes[kind] + `
out vec4 vC; uniform vec3 main_, dark, gold; uniform float many;
vec3 at(float t, float k, float lane) {
  vec3 p = place(t, k, lane);
#if KIND == 0
  if (straight > 0.) { // The mess is pulled into one line through the four steps.
    bool row = abs(pull.y - pull.w) < 3.; float e = ease(straight * 1.7 - t * .7), swing = pluck * sin(clock * 26.) * exp(-(t - pluckAt) * (t - pluckAt) * 60.);
    vec2 g = row ? vec2(-40. + (full.x + 80.) * t, pull.y + swing + lane * slim * 1.5) : vec2(pull.x + swing + lane * slim * 1.5, mix(pull.y, pull.w, t)); p = mix(p, vec3(g, 0.), e);
  }
#endif
  vec2 d = p.xy - finger; float l = length(d) + .01; p.xy += d / l * exp(-l * l / 15000.) * 60. * touch * (1. - straight); return p;
}
void main() {
  int corner = gl_VertexID % 6, piece = gl_VertexID / 6; float k = float(gl_InstanceID), t = (float(piece) + (corner == 1 || corner == 2 || corner == 4 ? 1. : 0.)) / many, side = corner == 0 || corner == 1 || corner == 3 ? -1. : 1., lane = (k + .5) / count * 2. - 1., d = .6 / many;
  vec3 p = at(t, k, lane), a = at(max(0., t - d), k, lane), b = at(min(1., t + d), k, lane); vec2 run = b.xy - a.xy;
  float r = rnd(k), deep = clamp(p.z / (box.w * .3 + 1.), -1., 1.);
  vec3 c = mix(mix(main_, dark, step(.74, rnd(k + 50.)) * .5), mix(main_, vec3(.55, .72, .6), .5), step(.8, rnd(k + 80.)) * .8); float see = .62 + .3 * deep, wide = 1.05 + .35 * r;
#if KIND == 0
  float after = ease((t - .64) / .06), line = ease(straight * 1.7 - t * .7), half_ = step(pull.z, t); c = mix(c, gold, mix(after, half_, step(.02 + .96 * rnd(k + 33.), line))); see = mix(mix(see, 1., after), 1., line); float born = max(step(t, mix(.64, 1.02, lit)), line);
#elif KIND == 4
  float second = mod(k, 2.); c = mix(c, gold, second); see += .12 * second; see = mix(see, .9, ease((t - .5) / .4));
#elif KIND == 6
  see = mix(.95, see, 1. - ease(way)); c = mix(c, gold, smoothstep(last - .7, last - .2, way));
#endif
  // Small lights travel along some of the threads.
  float s = fract(clock * (.05 + .04 * rnd(k + 7.)) + rnd(k + 3.) * 7.) * 1.3 - .1, g = s - t, tail = g > 0. ? exp(-g * 26.) : exp(-g * g * 90000.), on = step(rnd(k + 21.), LIGHTS) * tail;
#if KIND == 0
  c = mix(c, mix(gold, vec3(1., .95, .78), max(after, 0.)), on * (1. - line)); on *= 1. - line;
#else
  c = mix(c, gold, on);
#endif
  see = mix(see, 1., on); wide += on * 1.1;
#if KIND == 0
  see *= born; // The gold line leaves only once the cube is in its place.
#endif
  vC = vec4(c, clamp(see, 0., 1.) * smoothstep(0., .015, t + ${kind === 0 ? "straight" : "1."}) * DENSE);
  gl_Position = projectionMatrix * viewMatrix * vec4(vec2(p.x, -p.y) + edge(vec2(run.x, -run.y), wide * THICK, side), p.z * .2 - 400., 1.);
}`;

export function makeThreads(kind, count, many, shared) {
  const shape = new THREE.InstancedBufferGeometry(); shape.instanceCount = count; shape.setDrawRange(0, many * 6);
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    defines: { KIND: kind, LIGHTS: ".3", DENSE: ".8", THICK: "1." }, vertexShader: vertex(kind), fragmentShader: `precision highp float; in vec4 vC; out vec4 put; ${ink} void main() { put = vec4(vC.rgb, vC.a * cover()); }`,
    uniforms: { ...shared, count: { value: count }, many: { value: many }, main_: { value: plain("main") }, dark: { value: plain("ink") }, gold: { value: plain("accent") } }
  });
  const mesh = new THREE.Mesh(shape, material); mesh.frustumCulled = false; mesh.renderOrder = -1; return mesh;
}
