// What lost time costs. Drag a number, and every dot on the page is one working day.
{
  const box = document.querySelector("#hours"), $ = s => box.querySelector(s), canvas = $("canvas"), pen = canvas.getContext("2d");
  const WEEKS = 46, DAY = 8;
  const german = () => document.documentElement.lang === "de", say = (en, de) => german() ? de : en;
  const resting = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("still");
  const euro = n => new Intl.NumberFormat(german() ? "de-DE" : "en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
  const count = n => new Intl.NumberFormat(german() ? "de-DE" : "en-IE", { maximumFractionDigits: 1 }).format(n);
  const knobs = [...box.querySelectorAll("[role=spinbutton]")], values = {};
  let W = 1, H = 1, dots = [], goal = 0, seen = false, last = 0, timer = 0, busy = true;
  const main = tone("main"), accent = tone("accent"), mouse = { x: -999, y: -999 };

  const cost = spring(0, v => { const text = euro(Math.max(0, v)); $("#cost").textContent = text; $("#cost").style.setProperty("--len", text.length); });
  const names = { people: ["People", "Personen"], hours: ["Hours a week", "Stunden pro Woche"], rate: ["Euros an hour", "Euro pro Stunde"] };
  function write(quick) {
    const { people, hours, rate } = values, days = Math.round(people * hours * WEEKS / DAY), sum = people * hours * WEEKS * rate, jobs = days / (WEEKS * 5);
    knobs.forEach(k => { const v = values[k.dataset.knob], text = k.dataset.knob === "rate" ? euro(v) : count(v); k.querySelector("b").textContent = text; k.setAttribute("aria-label", say(...names[k.dataset.knob])); k.setAttribute("aria-valuenow", v); k.setAttribute("aria-valuetext", text); });
    $("#hour-word").textContent = hours === 1 ? say("hour", "Stunde") : say("hours", "Stunden");
    $("#days").textContent = say(`${count(days)} working days. Each dot is one.`, `${count(days)} Arbeitstage. Jeder Punkt ist einer.`) + (jobs >= 1 ? say(` That is ${count(jobs)} full time jobs.`, ` Das sind ${count(jobs)} volle Stellen.`) : "");
    box.dataset.days = days; goal = days; layout();
    if (quick || resting()) cost.set(sum); else cost.to(sum, undefined, 1, .5);
    clearTimeout(timer); timer = setTimeout(() => { $("#hours-said").textContent = `${euro(sum)} ${say("a year", "im Jahr")}`; }, 700);
  }
  function layout() {
    const cell = Math.min(46, Math.sqrt(W * H / Math.max(goal, 1)) * .97), cols = Math.max(1, Math.floor(W / cell)), step = W / cols;
    while (dots.length < goal) dots.push({ x: Math.random() * W, y: -30 - Math.random() * 90, vx: 0, vy: 0, r: 0, wait: Math.random() * .25 });
    dots.forEach((d, i) => { d.out = i >= goal; d.gx = d.out ? d.x : (i % cols + .5) * step; d.gy = d.out ? H + 40 : (Math.floor(i / cols) + .5) * Math.min(step, H / Math.ceil(goal / cols)); d.gr = d.out ? 0 : Math.min(step * .36, 15); });
    busy = true;
  }
  function draw(now) {
    requestAnimationFrame(draw); const dt = Math.min(.04, (now - last) / 1000); last = now; if (!seen || !busy) return;
    const still = resting(); let moving = false; pen.clearRect(0, 0, W, H);
    for (const d of dots) {
      if (d.wait > 0 && !still) { d.wait -= dt; moving = true; continue; }
      let gx = d.gx, gy = d.gy; const ax = d.x - mouse.x, ay = d.y - mouse.y, far = Math.hypot(ax, ay) + .01, push = still ? 0 : Math.exp(-far * far / 3600) * 46;
      gx += ax / far * push; gy += ay / far * push; d.hot = push > 9;
      if (still) { d.x = gx; d.y = gy; d.r = d.gr; } else for (let t = dt; t > 0; t -= .008) { d.vx += ((gx - d.x) * 170 - d.vx * 23) * .008; d.vy += ((gy - d.y) * 170 - d.vy * 23) * .008; d.x += d.vx * .008; d.y += d.vy * .008; }
      if (!still) d.r += (d.gr - d.r) * Math.min(1, dt * 9);
      if (Math.abs(d.vx) + Math.abs(d.vy) > 2 || Math.abs(d.gr - d.r) > .05) moving = true;
    }
    for (const hot of [false, true]) { pen.fillStyle = hot ? accent : main; pen.beginPath(); for (const d of dots) if (!!d.hot === hot && d.r > .2) { pen.moveTo(d.x + d.r, d.y); pen.arc(d.x, d.y, d.r, 0, 6.3); } pen.fill(); }
    if (dots.length > goal) dots = dots.filter((d, i) => i < goal || (d.y < H + 20 && d.r > .3 && !still));
    busy = moving;
  }
  const size = () => { const q = Math.min(devicePixelRatio, 2); W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; canvas.width = W * q; canvas.height = H * q; pen.setTransform(q, 0, 0, q, 0, 0); layout(); };

  knobs.forEach(k => {
    const name = k.dataset.knob, min = +k.getAttribute("aria-valuemin"), max = +k.getAttribute("aria-valuemax"), step = +k.dataset.step; values[name] = +k.getAttribute("aria-valuenow");
    const face = k.querySelector("b"), lean = spring(0, x => { face.style.transform = x ? `translateX(${x}px)` : ""; });
    const set = v => { v = Math.max(min, Math.min(max, Math.round(v / step) * step)); if (v !== values[name]) { values[name] = v; write(); } };
    let grab = null;
    k.addEventListener("pointerdown", e => { grab = { x: e.clientX, v: values[name], moved: false }; k.setPointerCapture(e.pointerId); });
    k.addEventListener("pointermove", e => {
      if (!grab) return; const dx = e.clientX - grab.x; if (!grab.moved && Math.abs(dx) < 6) return;
      grab.moved = true; const raw = grab.v + dx / 9 * step, over = (raw < min ? raw - min : raw > max ? raw - max : 0) / step * 9; set(raw); lean.set(stretchy(over, 60)); // The edge pushes back.
    });
    const drop = e => { if (!grab) return; const g = grab; grab = null; lean.to(0, undefined, .8); if (g.moved || e.type !== "pointerup") return; const r = k.getBoundingClientRect(); set(values[name] + (e.clientX < r.left + r.width / 2 ? -step : step)); };
    k.addEventListener("pointerup", drop); k.addEventListener("pointercancel", drop);
    k.addEventListener("keydown", e => {
      const go = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
      if (go) set(values[name] + go * step); else if (e.key === "Home") set(min); else if (e.key === "End") set(max); else return;
      e.preventDefault();
    });
  });
  canvas.addEventListener("pointermove", e => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; busy = true; });
  canvas.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; busy = true; });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; busy = true; }).observe(canvas); new ResizeObserver(size).observe(canvas);
  addEventListener("said", () => write(true)); size(); write(true); requestAnimationFrame(draw);
}
