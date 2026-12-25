{
  // Put the real booking link here. Every booking button then opens it.
  const BOOKING_LINK = "[BOOKING LINK]";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const hasLink = BOOKING_LINK.startsWith("https://");

  /* Language: English is in the HTML, German is in the data-de attribute. */
  const texts = $$("[data-de]").map(el => {
    const key = el.tagName === "META" ? "content" : "textContent";
    return { el, key, en: el[key], de: el.dataset.de };
  });
  const langBtn = $(".lang");
  const setLang = lang => {
    document.documentElement.lang = lang;
    texts.forEach(t => { t.el[t.key] = t[lang]; });
    langBtn.textContent = lang === "de" ? "English" : "Deutsch";
    langBtn.lang = lang === "de" ? "en" : "de";
    // The chosen language travels in the link, so the site stores nothing.
    $$("a[data-page]").forEach(a => { a.href = a.dataset.page + (lang === "de" ? "#de" : ""); });
  };
  langBtn.addEventListener("click", () => {
    stopMotion();
    setLang(document.documentElement.lang === "de" ? "en" : "de");
    setDemoLabel();
  });

  /* Booking */
  if (hasLink) {
    $$(".book").forEach(a => { a.href = BOOKING_LINK; });
    const gap = $("#nolink");
    if (gap) gap.hidden = true;
  }

  /* Example: the note moves into the offer. */
  const stage = $(".stage"), demoBtn = $("#demo"), said = $("#said");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let running = [];
  function stopMotion() { running.forEach(a => a.cancel()); running = []; }
  function setDemoLabel() {
    if (!stage) return;
    const en = document.documentElement.lang === "en", offer = stage.dataset.view === "offer";
    demoBtn.textContent = offer ? (en ? "Back to the note" : "Zurück zur Notiz")
                                : (en ? "Create the offer" : "Angebot erstellen");
    demoBtn.classList.toggle("quiet", offer);
    said.textContent = "";
  }
  function play(el, frames, options) {
    running.push(el.animate(frames, { fill: "backwards", easing: "cubic-bezier(.3,.1,.2,1)", ...options }));
  }
  if (stage) demoBtn.addEventListener("click", () => {
    stopMotion();
    const toOffer = stage.dataset.view === "note";
    stage.dataset.view = toOffer ? "offer" : "note";
    setDemoLabel();
    if (toOffer) said.textContent = document.documentElement.lang === "en"
      ? "The offer is ready. Please check: no date yet." : "Das Angebot ist fertig. Bitte prüfen: Termin fehlt.";
    if (calm.matches) return;
    if (!toOffer) return play($(".note"), [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });

    const parts = $$(".note span");
    parts.forEach((part, i) => {
      const goal = $(`.offer [data-k="${part.dataset.k}"]`);
      const a = part.getBoundingClientRect(), b = goal.getBoundingClientRect();
      const size = parseFloat(getComputedStyle(goal).fontSize) / parseFloat(getComputedStyle(part).fontSize);
      const end = `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${size})`;
      const time = { duration: 1000, delay: i * 90 };
      play(part, [
        { visibility: "visible", transform: "none", opacity: 1 },
        { visibility: "visible", transform: end, opacity: 1, offset: .8 },
        { visibility: "visible", transform: end, opacity: 0 }
      ], time);
      play(goal, [{ opacity: 0 }, { opacity: 0, offset: .78 }, { opacity: 1 }], time);
    });
    $$(".offer .late").forEach((el, i) =>
      play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: 1050 + i * 70 }));
  });

  /* Plan: a tangled line pulls itself straight when the visitor picks a problem. */
  const knot = $(".knot");
  if (knot) {
    const svg = $("svg", knot), line = $("path", svg), picks = $$("#plan .picks button");
    const panels = $$(".panel", knot), N = 700;
    let straight = 0, frame = 0;
    const smooth = v => v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v);

    const draw = () => {
      const box = knot.getBoundingClientRect(), W = box.width, H = box.height;
      const panel = panels.find(p => !p.hidden);
      let from = [0, H / 2], to = [W, H / 2];
      if (panel) {
        const dots = $$("i", panel).map(d => d.getBoundingClientRect());
        const at = d => [d.left - box.left + d.width / 2, d.top - box.top + d.height / 2];
        const a = at(dots[0]), z = at(dots[dots.length - 1]);
        const row = Math.abs(a[1] - z[1]) < 2;
        from = row ? [0, a[1]] : a;
        to = row ? [W, a[1]] : z;
      }
      const wide = Math.min(W * .4, 560), tall = Math.min(H, 540) * .44;
      let d = "";
      for (let n = 0; n <= N; n++) {
        const u = n / N, v = 2 * u - 1, loose = (1 - v ** 4) ** 3;
        const x = W * (.5 + .5 * v ** 3) + loose * wide * (.6 * Math.sin(u * 47 + 1) + .4 * Math.sin(u * 19 + 2));
        const y = H / 2 + loose * tall * (.6 * Math.cos(u * 47 + .2) + .4 * Math.sin(u * 29 + .6)) + (1 - loose) * 20 * Math.sin(u * 12);
        const e = smooth(straight * 1.7 - u * .7);
        d += (n ? "L" : "M") + (x + (from[0] + (to[0] - from[0]) * u - x) * e).toFixed(1)
          + " " + (y + (from[1] + (to[1] - from[1]) * u - y) * e).toFixed(1);
      }
      line.setAttribute("d", d);
    };

    const choose = button => {
      const first = !picks.some(b => b.getAttribute("aria-pressed") === "true");
      picks.forEach(b => b.setAttribute("aria-pressed", b === button));
      panels.forEach(p => { p.hidden = "p-" + button.id.slice(5) !== p.id; });
      knot.classList.add("clear");
      cancelAnimationFrame(frame);
      if (calm.matches) { straight = 1; return draw(); }
      const panel = panels.find(p => !p.hidden), begin = first ? 0 : .3, time = first ? 1500 : 1000;
      const start = performance.now();
      const tick = now => {
        straight = Math.min(1, begin + (1 - begin) * Math.max(0, now - start) / time);
        draw();
        if (straight < 1) frame = requestAnimationFrame(tick);
      };
      straight = begin; draw();
      frame = requestAnimationFrame(tick);
      $(".quote", panel).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: time * .5, fill: "backwards" });
      $$("li", panel).forEach((li, i) => {
        const delay = time * (.52 + i * .13);
        $("i", li).animate([{ transform: "scale(0)" }, { transform: "scale(1.25)", offset: .7 }, { transform: "scale(1)" }],
          { duration: 420, delay, fill: "backwards", easing: "ease-out" });
        $$("h3,p", li).forEach(el => el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
          { duration: 450, delay: delay + 80, fill: "backwards", easing: "ease-out" }));
      });
    };
    panels.forEach(p => { p.hidden = true; });
    picks.forEach(b => b.addEventListener("click", () => choose(b)));
    const watch = new ResizeObserver(draw);
    watch.observe(knot);
    langBtn.addEventListener("click", draw);
  }

  /* Private AI: show where a document travels. */
  const map = $(".map");
  if (map) $$("#private .picks button").forEach(b => b.addEventListener("click", () => {
    const route = b.dataset.route;
    $$("#private .picks button").forEach(o => o.setAttribute("aria-pressed", o === b));
    map.dataset.route = route;
    $$(".told p").forEach(p => { p.hidden = !p.classList.contains(route); });
    if (calm.matches) return;
    const way = $(route === "private" ? ".in" : ".out", map), dot = $("b", way);
    const box = way.getBoundingClientRect(), row = box.width > box.height;
    const far = (row ? box.width : box.height) * (route === "private" ? 1 : -1);
    const move = v => row ? `translateX(${v}px)` : `translateY(${v}px)`;
    dot.getAnimations().forEach(a => a.cancel());
    dot.animate([{ transform: move(0), opacity: 1 }, { transform: move(far), opacity: 1 }],
      { duration: 900, easing: "cubic-bezier(.5,0,.2,1)" });
  }));
  $$(".told p").forEach(p => { p.hidden = !p.classList.contains("private"); });

  setLang(location.hash === "#de" ? "de" : "en");
  setDemoLabel();
}
