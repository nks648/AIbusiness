// The office on Services, cut open: six rooms, one for each service. The AI cube stands in the server room and serves the others.
import { sketch, model, PAINT } from "./model.js";

// The order of the rooms is the order of the links in the page: offers, documents, invoices, replies, stock, own AI.
export const OFFERS = 0, FILES = 1, BILLS = 2, REPLIES = 3, STOCK = 4, CORE = 5;
const WIDE = 1, TALL = .6, SLAB = .036, DEEP = .62, BASE = .04, CUBE = .3;
const PLANS = { // Rooms from the top floor down.
  wide: [[OFFERS, FILES, BILLS], [REPLIES, CORE, STOCK]],
  narrow: [[OFFERS, FILES], [BILLS, CORE], [REPLIES, STOCK]]
};

function build(floors) {
  const kit = sketch(), { spots, line, face, box, card, body, ball, turn, limb, windows, plate, person, tree, truck, inside, pad, zone, vein } = kit, P = PAINT;
  const cols = floors[0].length, rows = floors.length, X = cols * WIDE / 2, STEP = TALL + SLAB, Z = DEEP / 2, top = BASE + rows * STEP, place = [];
  floors.forEach((list, r) => list.forEach((id, c) => { place[id] = [-X + c * WIDE, BASE + (rows - 1 - r) * STEP + SLAB, -Z]; }));
  zone(CORE); plate(X + (cols > 2 ? .62 : .09), Z + (cols > 2 ? .24 : .12));

  // The building itself: floors, walls and roof. The front is open.
  box(-X - .03, 0, -Z - .03, X + .03, BASE, Z + .02, P.wall, 1);
  for (let r = 0; r <= rows; r++) { const y = BASE + r * STEP; box(-X - .03, y, -Z - .03, X + .03, y + SLAB, Z + .012, P.white, 1.1); }
  place.forEach(([x, y, z], id) => {
    zone(id); const a = x + .012, b = x + WIDE - .012, h = y + TALL;
    face(spots, [a, y + .001, Z], [b, y + .001, Z], [b, y + .001, z], [a, y + .001, z], [0, 1, 0], id === STOCK || id === CORE ? P.mist : P.wood, -1);
    face(spots, [a, y, z + .001], [b, y, z + .001], [b, h, z + .001], [a, h, z + .001], [0, 0, 1], P.wall, -1); const e = a + .0014, f = b - .0014; face(spots, [e, y, z], [e, y, Z], [e, h, Z], [e, h, z], [1, 0, 0], P.wall, -1); face(spots, [f, y, z], [f, y, Z], [f, h, Z], [f, h, z], [-1, 0, 0], P.wall, -1); // Just in front of the wall, so the two never fight.
    face(spots, [a, h - .001, z], [b, h - .001, z], [b, h - .001, Z], [a, h - .001, Z], [0, -1, 0], P.wall, -1);
    line([a, y + .003, z + .003], [b, y + .003, z + .003], .7); line([a + .002, y, z + .003], [a + .002, h, z + .003], .7); line([a + .002, y + .003, z], [a + .002, y + .003, Z], .7); line([a, y + .024, z + .004], [b, y + .024, z + .004], .3);
    if (id === STOCK || id === CORE) for (let i = 1; i < 5; i++) line([a, y + .003, z + DEEP * i / 5], [b, y + .003, z + DEEP * i / 5], .25); else for (let i = 1; i < 10; i++) line([a, y + .003, z + DEEP * i / 10], [b, y + .003, z + DEEP * i / 10], .28);
    if (id === STOCK || id === CORE) for (let i = 1; i < 8; i++) line([x + WIDE * i / 8, y + .003, z], [x + WIDE * i / 8, y + .003, Z], .25);
    // A lamp on a cord, close to the front edge, so the gold wire meets it.
    if (id !== CORE) { const u = x + .885, w = z + .59; line([u, h, w], [u, h - .07, w], .7); turn(u, w, h - .12, [[.058, 0], [.05, .012], [.02, .038], [.007, .05]], P.main, [[.058, 0, .6]], 28); body(ball(.018, h - .123, 8, u, w, .026), P.white, 2, 18); }
  });
  zone(CORE); for (let c = 0; c <= cols; c++) { const x = -X + c * WIDE, e = c === 0 ? [-.03, .012] : c === cols ? [-.012, .03] : [-.012, .012]; for (let r = 0; r < rows; r++) { const y = BASE + SLAB + r * STEP; box(x + e[0], y, -Z - .03, x + e[1], y + TALL, Z + .012, P.white, 1); } }
  // Windows on the right side.
  floors.forEach((list, r) => { zone(list[cols - 1]); const y = BASE + SLAB + (rows - 1 - r) * STEP; windows(4, 2, -Z + .03, Z - .02, y + .02, y + TALL - .02, (z, h) => [X + .032, h, -z], [1, 0, 0], .2); });
  // The roof: an edge, solar panels, an air unit and two small trees.
  zone(CORE); { const y = top + SLAB; for (const [a, b, c, d] of [[-X - .03, -Z - .03, X + .03, -Z - .005], [-X - .03, -Z - .03, -X - .005, Z + .012], [X + .005, -Z - .03, X + .03, Z + .012], [-X - .03, Z - .013, X + .03, Z + .012]]) box(a, y, b, c, y + .035, d, P.white, .8);
    for (let i = 0; i < cols * 2 - 1; i++) { const x = -X + .16 + i * .37; if (x + .3 > X - .42) break; const A = [x, y + .03, .16], B = [x + .3, y + .03, .16], C = [x + .3, y + .14, -.12], D = [x, y + .14, -.12]; face(spots, A, B, C, D, [0, .93, .37], P.leaf); for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) line(p, q, .7); for (let k = 1; k < 4; k++) { const m = (p, q) => p.map((v, n) => v + (q[n] - v) * k / 4 + (n === 1 ? .002 : 0)); line(m(A, B), m(D, C), .3); } line([x + .15, y + .087, .02], [x + .3, y + .087, .02], .3); for (const u of [x + .02, x + .28]) line([u, y, -.12], [u, y + .14, -.12], .7); }
    box(X - .34, y, -.2, X - .12, y + .13, .06, P.wall, .8); for (let i = 1; i < 6; i++) line([X - .34, y + i * .021, .061], [X - .12, y + i * .021, .061], .35); turn(X - .23, -.07, y + .13, [[.05, 0], [.05, .012], [.001, .012]], P.mist, [[.05, .012, .6], [.03, .012, .4]]); }
  // Outside.
  if (cols > 2) { tree(-X - .13, .34, 1.35); pad(-X - .13, .34, .018, .018); tree(X + .3, -.2, 1.5); tree(X + .5, .02, 1.15); tree(-X - .4, .1, 1.7); inside(X + .1, 0, .28, 0, () => truck(0, 0), 1.15); person(-X - .33, 0, .42, 1.3, { pose: "walk", top: P.accent, legs: P.main, skin: P.skin2, hair: P.hair1, size: .95 }); pad(X + .33, .355, .22, .065); pad(-X - .33, .42, .02, .02); pad(X + .3, -.2, .02, .02); pad(X + .5, .02, .016, .016); pad(-X - .4, .1, .02, .02); }

  // Furniture. Everything is drawn in its own place and then set into the room.
  const desk = (w = .42, d = .2, h = .135) => { box(-w / 2, h - .012, -d / 2, w / 2, h, d / 2, P.white, .8); for (const x of [-w / 2 + .012, w / 2 - .024]) for (const z of [-d / 2 + .01, d / 2 - .02]) box(x, 0, z, x + .012, h - .012, z + .01, P.main, 0); box(w / 2 - .12, h - .075, -d / 2 + .015, w / 2 - .03, h - .012, d / 2 - .02, P.wall, .5); };
  const chair = () => { box(-.045, .078, -.045, .045, .09, .042, P.leaf, .5); box(-.04, .105, -.056, .04, .19, -.046, P.leaf, .5); limb([[0, .078, 0], [0, .02, 0]], [.006, .006], P.ink, 8); for (let i = 0; i < 5; i++) { const a = i * 1.257; limb([[0, .02, 0], [Math.cos(a) * .042, .008, Math.sin(a) * .042]], [.005, .004], P.ink, 6); } };
  const screen = (w, h, draw, y = .135) => { box(-.03, y, -.018, .03, y + .005, .018, P.ink, 0); box(-.005, y, -.004, .005, y + .05, .003, P.ink, 0); box(-w / 2, y + .035, .003, w / 2, y + .035 + h, .012, P.ink, .5); card(0, y + .035 + h / 2, .0125, w - .012, h - .012, P.white, 0); if (draw) draw(y + .035 + h / 2, .0135); };
  const bar = (x, y, z, w, h = .008, paint = P.main) => card(x + w / 2, y, z, w, h, paint, 0);
  const plant = (x, z, s = 1) => { turn(x, z, 0, [[.026 * s, 0], [.034 * s, .055 * s], [.03 * s, .055 * s], [.001, .05 * s]], P.white, [[.034 * s, .055 * s, .6]]); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (.03 + .035 * ((i * 5) % 7) / 7) * s, h = (.13 + .07 * ((i * 3) % 5) / 5) * s; limb([[x, .05 * s, z], [x + Math.cos(a) * r * .5, .05 * s + h * .6, z + Math.sin(a) * r * .5], [x + Math.cos(a) * r, h + .03 * s, z + Math.sin(a) * r]], [.003 * s, .011 * s, .001], i % 3 ? P.leaf : P.main, 7); } pad(x, z, .024 * s, .024 * s); };
  const room = (id, draw) => { zone(id); const [x, y] = place[id]; inside(x + WIDE / 2, y, 0, 0, draw); };
  const back = -Z + .004;

  room(OFFERS, () => { // A messy note on the wall becomes a tidy offer.
    card(-.27, .345, back, .17, .21, P.white, .8); for (let i = 0; i < 5; i++) for (let k = 0; k < 9; k++) { const y = .415 - i * .034, f = j => [-.335 + j * .0145, y + .011 * Math.sin(j * 2.3 + i * 1.7) + .005 * Math.sin(j * 5 + i), back + .002]; line(f(k), f(k + 1), .7); }
    line([-.155, .345, back], [-.075, .345, back], 1); line([-.1, .363, back], [-.075, .345, back], 1); line([-.1, .327, back], [-.075, .345, back], 1);
    card(.05, .345, back, .17, .21, P.white, .8); bar(-.015, .42, back + .002, .07, .014); for (let i = 0; i < 4; i++) { bar(-.015, .385 - i * .024, back + .002, .075 - (i % 2) * .014, .006, P.leaf); bar(.085, .385 - i * .024, back + .002, .03, .006, P.leaf); } card(.05, .27, back + .002, .13, .026, P.accent, 0, 2);
    inside(-.06, 0, .03, .5, () => { desk(.46, .21); inside(-.03, 0, -.03, 0, () => screen(.21, .135, (y, z) => { bar(-.08, y + .045, z, .06, .01); for (let i = 0; i < 4; i++) bar(-.08, y + .022 - i * .017, z, .15 - (i % 3) * .03, .005, P.leaf); bar(.01, y - .05, z, .07, .012, P.accent); })); box(-.09, .135, .045, .05, .139, .085, P.mist, .4); box(.13, .135, -.04, .2, .143, .05, P.white, .4); box(.135, .143, -.035, .2, .15, .055, P.wall, .4); inside(-.03, 0, .185, Math.PI, () => { chair(); person(0, 0, 0, 0, { pose: "type", top: P.main, legs: P.ink, skin: P.skin2, hair: P.hair1 }); }); }); pad(-.06, .03, .2, .09); pad(.02, .19, .04, .04);
    plant(.27, -.2, 1.35);
  });
  room(FILES, () => { // One folder out of a wall of folders.
    const w = .84, left = -.44; box(left, 0, back, left + w, .5, back + .115, P.wall, .8); for (let r = 0; r < 4; r++) { const y = .015 + r * .12; box(left + .01, y, back + .012, left + w - .01, y + .108, back + .118, P.mist, .4); let x = left + .02, i = r * 7; while (x < left + w - .05) { const u = .021 + .012 * ((i * 5) % 4) / 3, h = .072 + .022 * ((i * 7) % 5) / 4, hot = r === 2 && x > .06 && x < .1, paint = [P.main, P.white, P.leaf, P.white, P.sand, P.leaf][(i * 11) % 6]; if (hot) { box(x, y + .004, back + .07, x + .034, y + .1, back + .2, P.accent, .7, 2); x += .04; } else { box(x, y + .004, back + .05, x + u, y + .004 + h, back + .121, paint, .45); card(x + u / 2, y + h * .7, back + .1215, u * .55, .018, P.white, 0); x += u + .0025; if ((i * 13) % 9 === 0) x += .022; } i++; } }
    pad(left + w / 2, back + .06, w / 2, .06); person(.03, 0, .0, 2.75, { pose: "point", top: P.accent, legs: P.main, skin: P.skin1, hair: P.hair2, long: true }); pad(.03, 0, .028, .02);
    turn(-.27, .12, 0, [[.05, 0], [.05, .006], [.007, .012], [.007, .118], [.1, .122], [.1, .13], [.001, .13]], P.white, [[.1, .13, .7], [.1, .122, .5], [.05, .006, .5]]); inside(-.27, .13, .12, .5, () => { box(-.05, 0, -.034, -.001, .006, .034, P.white, .5); box(.001, 0, -.034, .05, .006, .034, P.white, .5); for (let i = 0; i < 4; i++) { line([-.042, .0068, -.022 + i * .013], [-.01, .0068, -.022 + i * .013], .3); line([.01, .0068, -.022 + i * .013], [.042, .0068, -.022 + i * .013], .3); } }); pad(-.27, .12, .045, .045);
  });
  room(BILLS, () => { // Order and invoice side by side. One line does not match.
    for (const [x, wrong] of [[-.26, 0], [.02, 1]]) { card(x, .325, back, .23, .26, P.white, .9); bar(x - .09, .425, back + .002, .08, .014); for (let i = 0; i < 5; i++) { const y = .386 - i * .034; if (i === 2) card(x, y, back + .0015, .2, .03, P.accent, 0, 2); bar(x - .09, y, back + .003, .075, .008, i === 2 ? P.ink : P.leaf); bar(x + (i === 2 && wrong ? .025 : .045), y, back + .003, i === 2 && wrong ? .065 : .045, .008, i === 2 ? P.ink : P.leaf); } }
    line([-.145, .318, back + .002], [-.095, .318, back + .002], 1.4); person(.17, 0, -.13, -2.5, { pose: "point", top: P.leaf, legs: P.ink, skin: P.skin3, hair: P.hair3 }); pad(.17, -.13, .028, .02);
    inside(-.17, 0, .1, .15, () => { desk(.4, .19); inside(.07, .135, .0, -.25, () => { box(-.055, 0, -.04, .055, .005, .04, P.ink, .4); }); box(-.15, .135, -.05, -.06, .141, .05, P.white, .4); box(-.145, .141, -.045, -.055, .147, .055, P.white, .4); turn(.0, -.05, .135, [[.012, 0], [.014, .024], [.011, .024], [.001, .006]], P.accent, [], 16); }); pad(-.17, .1, .19, .085); plant(.33, .12, 1.15);
  });
  room(REPLIES, () => { // Questions come in. Drafts go out.
    const cloud = (x, y, w, paint, glow) => { card(x, y, back + .002, w, .07, paint, .8, glow); for (let i = 0; i < 2; i++) bar(x - w / 2 + .018, y + .012 - i * .022, back + .004, (w - .036) * (i ? .6 : 1), .007, paint === P.white ? P.leaf : P.ink); };
    cloud(-.3, .425, .2, P.white, 0); cloud(-.15, .34, .22, P.accent, 2); cloud(-.33, .255, .16, P.white, 0);
    inside(.02, 0, .06, .55, () => { desk(.44, .2); inside(0, 0, -.03, 0, () => screen(.2, .13, (y, z) => { const e = [[-.055, .036], [.055, .036], [.055, -.036], [-.055, -.036]].map(([u, v]) => [u, y + v, z + .001]); for (let k = 0; k < 4; k++) line(e[k], e[(k + 1) % 4], 1); line(e[0], [0, y - .006, z + .001], 1); line(e[1], [0, y - .006, z + .001], 1); })); box(-.07, .135, .04, .07, .139, .08, P.mist, .4); turn(.16, .0, .135, [[.012, 0], [.014, .024], [.011, .024], [.001, .006]], P.main, [], 16); inside(0, 0, .185, Math.PI, () => { chair(); person(0, 0, 0, 0, { pose: "type", top: P.white, legs: P.main, skin: P.skin1, hair: P.hair2, long: true }); }); }); pad(.02, .06, .2, .09); pad(.12, .21, .04, .04);
    plant(-.4, .02, 1.25); box(.14, 0, back, .29, .3, back + .13, P.white, .7); for (let i = 1; i < 4; i++) { line([.14, i * .075, back + .131], [.29, i * .075, back + .131], .5); card(.215, i * .075 - .02, back + .1315, .035, .007, P.main, 0); } pad(.215, back + .065, .07, .06);
  });
  room(STOCK, () => { // The next box arrives before the shelf is empty.
    const left = -.44, w = .7; for (const x of [left, left + w / 2, left + w]) for (const z of [back + .01, back + .15]) box(x - .006, 0, z - .006, x + .006, .5, z + .006, P.main, 0); for (let r = 0; r < 3; r++) { const y = .035 + r * .155; box(left - .01, y, back + .004, left + w + .01, y + .01, back + .16, P.white, .6); for (let i = 0; i < 6; i++) { if ((r === 1 && i > 2) || (r === 2 && i === 4)) continue; const x = left + .012 + i * .115 + (i > 2 ? .008 : 0), h = .075 + .03 * ((i * 3 + r) % 3) / 2; box(x, y + .01, back + .03, x + .095, y + .01 + h, back + .145, (i + r) % 3 ? P.sand : P.wood, .6); line([x + .0475, y + .01 + h * .6, back + .146], [x + .0475, y + .01 + h, back + .146], .5); } }
    pad(left + w / 2, back + .08, w / 2, .07); inside(.08, 0, .0, -2.3, () => { person(0, 0, 0, 0, { pose: "carry", top: P.main, legs: P.ink, skin: P.skin3, hair: P.hair1 }); box(-.048, .095, .062, .048, .175, .142, P.accent, .8, 2); }); pad(.08, .0, .03, .03);
    inside(.33, 0, .12, .1, () => { box(-.085, 0, -.075, .085, .02, .075, P.wood, .6); box(-.075, .02, -.065, .0, .1, .06, P.sand, .6); box(.004, .02, -.065, .075, .085, .06, P.wood, .6); box(-.055, .1, -.05, .03, .165, .04, P.sand, .6); }); pad(.33, .12, .08, .07);
  });
  room(CORE, () => { // Your own server room.
    for (const x of [-.39, -.21, .245]) { box(x - .085, 0, back + .01, x + .085, .5, back + .2, P.main, .8); for (let i = 0; i < 9; i++) { const y = .035 + i * .051; card(x, y + .018, back + .2015, .145, .036, P.ink, 0); for (let k = 0; k < 4; k++) card(x - .055 + k * .014, y + .018, back + .203, .006, .006, (i * 3 + k) % 3 ? P.accent : P.leaf, 0, (i * 3 + k) % 3 ? 2 : 0); line([x + .005, y + .018, back + .203], [x + .06, y + .018, back + .203], .3); } pad(x, back + .1, .08, .09); }
    turn(0, .02, 0, [[.2, 0], [.2, .018], [.185, .03], [.001, .03]], P.white, [[.2, 0, .7], [.2, .018, .7], [.185, .03, .7]], 48); pad(0, .02, .19, .19);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, b = (i + 1) / 28 * Math.PI * 2; line([Math.cos(a) * .17, .0315, .02 + Math.sin(a) * .17], [Math.cos(b) * .17, .0315, .02 + Math.sin(b) * .17], .5); }
  });

  // Gold wires from the cube to the lamp of every room. They run along the front edges of the floors and walls, side by side.
  const [cx, cy] = place[CORE], front = Z + .0135;
  place.forEach(([x, y], id) => { if (id === CORE) return; zone(id);
    const lane = (id - 2) * .0056, low = cy - SLAB / 2 + lane, wall = (x < cx - .1 || (Math.abs(x - cx) < .1 && id % 2) ? cx : cx + WIDE) + lane * .8, roof = y + TALL + SLAB / 2 + lane, u = x + .885, w = -Z + .59, start = cx + .5 + lane * 5;
    vein([[start, cy + .02, .2], [start, cy + .003, .23], [start, cy + .003, front], [start, low, front], ...(y > cy - .1 ? [[wall, low, front], [wall, roof, front]] : []), [u, roof, front], [u, y + TALL, front], [u, y + TALL - .002, w], [u, y + TALL - .07, w]]); });
  return { kit, place, X, top };
}

export function makeHouse(ratio, wide) {
  const { kit, place, X, top } = build(PLANS[wide ? "wide" : "narrow"]), lamp = place.map(([x, y], id) => id === CORE ? [x + WIDE / 2, y + .3, .06] : [x + .7, y + TALL - .17, .06]);
  const house = model(kit, { ratio, hearts: lamp, rooms: place, room: [WIDE, TALL, DEEP] });
  // Where the link of each room sits: at the front edge of its floor.
  return Object.assign(house, { cube: CUBE, heart: house.look.heart.value[CORE].clone().set(lamp[CORE][0], place[CORE][1] + .045 + CUBE / 2, .02), signs: place.map(([x, y]) => [x + .035, y - SLAB / 2, DEEP / 2 + .012]), half: X, top });
}
