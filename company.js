// A small company as a model: hall, office, truck, trees and people. There are three sizes: a workshop, a small firm and a company.
import { sketch, model, PAINT } from "./model.js";

// Sizes in model units, the same scale for all three. y is up, z points to the viewer. "cube" is the size of the AI cube in the hall.
const PLANS = [
  { cube: .34, plate: [.56, .52], hall: { x0: -.4, x1: .16, z0: -.3, z1: .24, h: .5, roof: .2, teeth: 1 }, trees: [[.38, .06, 1]], people: [[.3, .32, 1, "accent", .5, "stand", 3]] },
  { cube: .42, plate: [.84, .62], hall: { x0: -.68, x1: .14, z0: -.4, z1: .28, h: .53, roof: .2, teeth: 2 }, office: { x0: .24, x1: .62, z0: -.36, z1: .2, h: .68, floors: 3, cols: 3, deep: 4 }, truck: [-.52, .38], trees: [[-.71, .47, .95], [.72, .38, 1.05]], people: [[.3, .36, 1, "main", 1, "stand", 1], [.44, .42, .95, "accent", -1.4, "stand", 2], [.02, .44, 1.02, "main", 1.5, "walk", 3]] },
  { cube: .5, plate: [1.16, .72], hall: { x0: -1, x1: .3, z0: -.46, z1: .4, h: .56, roof: .2, teeth: 3 }, office: { x0: .4, x1: .92, z0: -.42, z1: .3, h: 1.2, floors: 6, cols: 4, deep: 5 }, truck: [-.62, .5], trees: [[-1.03, .55, 1], [1.03, .5, 1.15], [1.05, -.1, .85], [.32, -.58, .9]], people: [[.5, .46, 1, "main", 1, "stand", 1], [.6, .52, .94, "accent", -1.4, "stand", 2], [.8, .5, 1.03, "main", 2.4, "walk", 3], [.03, .56, .97, "main", 1.5, "walk", 1]] }
];

function build(plan) {
  const kit = sketch(), { spots, glass, line, face, box, windows, plate, truck, tree, person } = kit, { white: WHITE, wall: WALL, main: DARK } = PAINT, HALL = plan.hall, OFFICE = plan.office;
  plate(...plan.plate);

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
  if (plan.truck) truck(...plan.truck);
  // Trees and people.
  for (const [x, z, s] of plan.trees) tree(x, z, s);
  for (const [x, z, s, top, turn, pose, n] of plan.people) person(x, 0, z, turn, { size: s * .43, pose, top: PAINT[top], legs: PAINT[top === "accent" ? "main" : "ink"], skin: PAINT["skin" + n], hair: PAINT["hair" + n], long: n === 2 });
  return kit;
}

export function makeCompany(ratio, size = 2) {
  const plan = PLANS[size], { x0, x1, z0, z1 } = plan.hall, heart = [(x0 + x1) / 2 + .02, plan.cube / 2 + .04, (z0 + z1) / 2 + .01], kit = build(plan); // "heart" is the place for the AI cube.
  // Where things stand on the ground, for soft contact shadows: centre and half size. The first one is the cube.
  const o = plan.office, k = plan.truck, half = plan.cube * .47, pad = kit.pad;
  pad(heart[0], heart[2], half, half); if (o) pad((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, (o.x1 - o.x0) / 2, (o.z1 - o.z0) / 2); if (k) pad(k[0] + .2, k[1] + .065, .19, .055); for (const [x, z, s] of plan.trees) pad(x, z, .012 * s, .012 * s); for (const [x, z, s] of plan.people) pad(x, z, .009 * s, .009 * s);
  const company = model(kit, { ratio, hearts: [heart] }); return Object.assign(company, { heart: company.look.heart.value[0], cube: plan.cube });
}
