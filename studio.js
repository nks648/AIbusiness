// Shared by all 3D scenes: light, shine, colours, scroll steps and a speed check.
import * as THREE from "./lib/three.module.min.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const resting = () => calm.matches || document.documentElement.classList.contains("still");
export const smooth = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
export const COLOUR = { ink: tone("ink"), main: tone("main"), accent: tone("accent") };
export const gloss = { roughness: .26, metalness: .25, clearcoat: 1, clearcoatRoughness: .06 };

export function makeRenderer(antialias = true) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias });
  renderer.domElement.setAttribute("aria-hidden", "true");
  return renderer;
}

export function light(renderer, scene, shadows = true) {
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
  sun.castShadow = shadows; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.normalBias = 3;
  scene.add(sun, sun.target);
  return sun;
}

// Slow devices get fewer pixels instead of a jerky picture.
export function pace(resize) {
  let sum = 0, count = 0, level = 1;
  return {
    ratio: most => level === 1 ? Math.min(devicePixelRatio, most) : level === 2 ? 1 : .75,
    frame(ms) { if (ms > 200) return; sum += ms; if (++count < 45) return; if (sum / count > 30 && level < 3) { level++; resize(); } sum = count = 0; }
  };
}

// A tall section with a fixed screen inside. Returns the step as a number, for example 1.4.
export function steps(section) {
  const panels = [...section.querySelectorAll(".room li")], last = panels.length - 1;
  section.classList.add("live"); section.style.setProperty("--n", panels.length);
  // One dot for each step, like the page dots on a phone. A tap jumps to that step.
  const row = document.createElement("div"); row.className = "steps"; panels[0].closest(".room").append(row);
  const dots = panels.map((panel, i) => {
    const dot = document.createElement("button"), title = panel.querySelector("h3");
    title.id ||= `${section.id || "step"}-${i}`; dot.type = "button"; dot.setAttribute("aria-labelledby", title.id);
    dot.addEventListener("click", () => scrollTo({ top: section.getBoundingClientRect().top + scrollY + (section.offsetHeight - innerHeight) * i / last, behavior: resting() ? "instant" : "smooth" }));
    row.append(dot); return dot;
  });
  let now = -1;
  return () => {
    const box = section.getBoundingClientRect(), way = Math.max(0, Math.min(1, -box.top / (box.height - innerHeight))) * last, at = Math.round(way);
    if (at !== now) { now = at; panels.forEach((p, i) => p.classList.toggle("on", i === at)); dots.forEach((d, i) => i === at ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current")); }
    return way;
  };
}

// Holds each step for a moment before the change starts.
export function hold(way, pause) {
  const base = Math.floor(way), f = Math.max(0, Math.min(1, (way - base - pause) / (1 - 2 * pause)));
  return base + (resting() ? Math.round(f) : f);
}
