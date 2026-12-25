{
  // Put the real booking link here. Every booking button then opens it.
  const BOOKING_LINK = "[BOOKING LINK]";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const resting = () => calm.matches || root.classList.contains("still");
  const say = (en, de) => root.lang === "de" ? de : en;
  const press = (all, one) => all.forEach(b => b.setAttribute("aria-pressed", b === one));
  const later = [];            // Work to repeat after a language change.

  /* The language travels in the link, so the site stores nothing. Example: #de or #de-private */
  const parts = location.hash.slice(1).split("-");
  const texts = $$("[data-de]").map(el => {
    const key = el.tagName === "META" ? "content" : "textContent";
    return { el, key, en: el[key], de: el.dataset.de };
  });
  const langBtn = $(".lang");
  const links = remember => {
    const lang = root.lang === "de" ? "de" : "";
    $$("a[data-page]").forEach(a => {
      const state = [lang, a.dataset.at].filter(Boolean).join("-");
      a.href = a.dataset.page + (state ? "#" + state : "");
    });
    if (remember) try { history.replaceState(null, "", lang ? "#" + lang : location.pathname + location.search); } catch { /* not allowed in some viewers */ }
    if (BOOKING_LINK.startsWith("https://")) {
      $$(".book").forEach(a => { a.href = BOOKING_LINK; });
      $$("#nolink").forEach(p => { p.hidden = true; });
    }
  };
  const setLang = lang => {
    root.lang = lang;
    texts.forEach(t => { t.el[t.key] = t[lang]; });
    langBtn.textContent = lang === "de" ? "EN" : "DE";
    langBtn.setAttribute("aria-label", lang === "de" ? "EN, English" : "DE, Deutsch");
    langBtn.lang = lang === "de" ? "en" : "de";
    split();
    later.forEach(f => f());
    dispatchEvent(new Event("said"));
  };
  langBtn.addEventListener("click", () => { stopMotion(); setLang(root.lang === "de" ? "en" : "de"); links(true); });

  /* Headline letters stretch near the pointer. */
  let letters = [];
  function split() {
    letters = [];
    $$("[data-stretch]").forEach(el => {
      const words = el.textContent.split(" ");
      el.textContent = "";
      words.forEach((word, i) => {
        if (i) el.append(" ");
        const w = document.createElement("span"); w.className = "word";
        letters.push([...word].map(ch => { const c = document.createElement("span"); c.textContent = ch; w.append(c); return c; }));
        w.setAttribute("aria-hidden", "true");
        el.append(w);
      });
      const plain = document.createElement("span"); plain.className = "vh"; plain.textContent = words.join(" "); el.append(plain);
    });
  }
  /* The headline fills the width. On phones the longest word sets the size. */
  const fit = () => {
    const h = $("h1:has([data-stretch])"); if (!h) return;
    const wide = innerWidth >= 760;
    h.style.fontSize = "100px"; h.classList.add("measure"); h.classList.toggle("line", wide);
    const longest = Math.max(...$$(wide ? "[data-stretch]" : ".word", h).map(e => e.getBoundingClientRect().width));
    h.classList.remove("measure");
    h.style.fontSize = Math.min(98 * h.clientWidth / longest, innerWidth * (wide ? .17 : .2), innerHeight * .33 / h.children.length) + "px";
  };
  later.push(fit); addEventListener("resize", fit); document.fonts.ready.then(fit);
  const mouse = { x: -999, y: -999, near: 0, on: false };
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = e.pointerType === "mouse"; });
  let wave = 0, frameNo = 0;
  const stretch = () => {
    requestAnimationFrame(stretch);
    if (resting() || scrollY > innerHeight || ++frameNo % 2) return;
    wave += .045;
    mouse.near += ((mouse.on ? 1 : 0) - mouse.near) * .06;
    const boxes = letters.map(word => word.map(c => c.getBoundingClientRect()));
    letters.forEach((word, w) => {
      const pull = word.map((c, i) => {
        const b = boxes[w][i], dx = b.left + b.width / 2 - mouse.x, dy = (b.top + b.height / 2 - mouse.y) * 1.3;
        const idle = Math.max(0, Math.sin(wave - i * .55 - w * 1.1)) ** 3 * .5;
        return 40 + 60 * (Math.exp(-(dx * dx + dy * dy) / 26000) * mouse.near + idle * (1 - mouse.near));
      });
      const share = 88 * word.length / pull.reduce((a, b) => a + b, 0);
      word.forEach((c, i) => {
        const goal = Math.max(75, Math.min(100, pull[i] * share));
        c.w = (c.w || 88) + (goal - (c.w || 88)) * .16;
        c.style.fontStretch = c.w.toFixed(1) + "%";
      });
    });
  };
  requestAnimationFrame(stretch);

  /* Words light up while the visitor scrolls. */
  const lights = $$(".light");
  const glow = () => lights.forEach(p => {
    const r = p.getBoundingClientRect(), at = resting() ? 1 : (innerHeight * .88 - r.top) / (r.height + innerHeight * .3);
    [...p.children].forEach((w, i, all) => { w.classList.toggle("lit", i / all.length < at); });
  });
  later.push(() => {
    lights.forEach(p => { p.innerHTML = p.textContent.split(" ").map(w => `<span>${w}</span>`).join(" "); });
    glow();
  });
  if (lights.length) { addEventListener("scroll", glow, { passive: true }); addEventListener("resize", glow); }

  /* Jump inside the page without losing the language in the link. */
  addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]'), goal = a && $(a.getAttribute("href"));
    if (!goal) return;
    e.preventDefault(); goal.scrollIntoView({ behavior: resting() ? "auto" : "smooth" }); goal.focus({ preventScroll: true });
  });

  /* Pause button */
  const pause = $("#pause");
  if (pause) pause.addEventListener("click", () => {
    pause.setAttribute("aria-pressed", root.classList.toggle("still"));
    glow();
  });

  /* Menu on small screens */
  const menu = $("#menu");
  const openMenu = on => { root.classList.toggle("open", on); menu.setAttribute("aria-expanded", on); };
  menu.addEventListener("click", () => openMenu(!root.classList.contains("open")));
  addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("open")) { openMenu(false); menu.focus(); } });
  matchMedia("(min-width:1000px)").addEventListener("change", () => openMenu(false));

  /* Plan: the rope pulls itself straight when the visitor picks a problem. */
  const knot = $(".knot");
  if (knot) {
    const hero = knot.closest("[data-rope]"), line = $("svg path", knot), picks = $$("#plan-picks button"), panels = $$(".panel", knot);
    let picked = false;
    // A flat drawing for devices without 3D.
    const flat = () => {
      if (hero.classList.contains("live")) return;
      const b = knot.getBoundingClientRect(), panel = panels.find(p => !p.hidden);
      let d = "";
      if (panel) {
        const at = $$("i", panel).map(i => { const r = i.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; });
        const z = at[at.length - 1];
        d = Math.abs(at[0][1] - z[1]) < 3 ? `M0 ${z[1]}H${b.width}` : `M${at[0]}L${z}`;
      } else for (let n = 0; n <= 600; n++) {
        const u = n / 600, v = 2 * u - 1, l = (1 - v ** 4) ** 3;
        d += (n ? "L" : "M") + (b.width * (.5 + .5 * v ** 3) + l * Math.min(b.width * .37, 540) * (.6 * Math.sin(u * 47 + 1) + .4 * Math.sin(u * 19 + 2))).toFixed(1)
          + " " + (b.height / 2 + l * b.height * .42 * (.6 * Math.cos(u * 47 + .2) + .4 * Math.sin(u * 29 + .6))).toFixed(1);
      }
      line.setAttribute("d", d);
    };
    panels.forEach(p => { p.hidden = true; });
    picks.forEach(b => b.addEventListener("click", () => {
      press(picks, b);
      panels.forEach(p => { p.hidden = "p-" + b.id.slice(5) !== p.id; });
      knot.classList.add("clear");
      hero.dispatchEvent(new CustomEvent("pick", { detail: { first: !picked } }));
      const time = resting() ? 0 : picked ? 1050 : 1700; picked = true; flat();
      const r = knot.getBoundingClientRect();
      if (r.top < 70 || r.top > innerHeight * .5) scrollTo({ top: scrollY + r.top - 90, behavior: resting() ? "auto" : "smooth" });
      if (!time) return;
      const panel = panels.find(p => !p.hidden);
      $(".quote", panel).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: time * .45, fill: "backwards" });
      $$("li", panel).forEach((li, i) => $$("h3,p", li).forEach(el => el.animate(
        [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
        { duration: 450, delay: time * (.5 + i * .12), fill: "backwards", easing: "ease-out" })));
    }));
    const watch = new ResizeObserver(flat); watch.observe(knot);
    addEventListener("load", flat); later.push(flat);
  }

  /* The button that does not want to be pressed */
  const chase = $(".chase");
  if (chase) {
    const shy = $("#buy"), words = $("#shy-says");
    let runs = 0, x = 0, y = 0, tired = false;
    const run = (px, py) => {
      const c = chase.getBoundingClientRect(), b = shy.getBoundingClientRect(), left = b.left - x, top = b.top - y;
      let best = [0, 0], far = -1;
      for (let i = 0; i < 14; i++) {
        const nx = c.left + Math.random() * (c.width - b.width), ny = c.top + Math.random() * (c.height - b.height);
        const d = Math.hypot(nx + b.width / 2 - px, ny + b.height / 2 - py) - (ny > c.top + c.height * .5 ? 160 : 0);
        if (d > far) { far = d; best = [nx - left, ny - top]; }
      }
      [x, y] = best; runs++;
      shy.style.transform = `translate(${x}px,${y}px) rotate(${(Math.random() * 24 - 12).toFixed(1)}deg)`;
    };
    const tell = () => { words.textContent = tired ? say("See? The problem comes first.", "Sehen Sie? Zuerst kommt das Problem.") : ""; };
    let rest = 0;
    chase.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse" || tired || resting() || e.timeStamp - rest < 260) return;
      const b = shy.getBoundingClientRect();
      if (Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY) < b.width * .75) {
        rest = e.timeStamp; run(e.clientX, e.clientY);
        if (runs > 6) { tired = true; tell(); }
      }
    });
    shy.addEventListener("click", e => {
      if (e.detail && !tired && !resting() && runs < 3) return run(e.clientX, e.clientY);
      tired = true; tell();
    });
    later.push(tell);
  }

  /* Example: the note moves into the offer. */
  const stage = $(".stage"), demoBtn = $("#demo"), said = $("#said");
  let running = [];
  function stopMotion() { running.forEach(a => a.cancel()); running = []; }
  if (stage) {
    const label = () => {
      const offer = stage.dataset.view === "offer";
      demoBtn.textContent = offer ? say("Back to the note", "Zurück zur Notiz") : say("Create the offer", "Angebot erstellen");
      said.textContent = "";
    };
    const play = (el, frames, options) => running.push(el.animate(frames, { fill: "backwards", easing: "cubic-bezier(.3,.1,.2,1)", ...options }));
    later.push(label);
    demoBtn.addEventListener("click", () => {
      stopMotion();
      const toOffer = stage.dataset.view === "note";
      stage.dataset.view = toOffer ? "offer" : "note"; label();
      if (toOffer) said.textContent = say("The offer is ready. Please check: no date yet.", "Das Angebot ist fertig. Bitte prüfen: Termin fehlt.");
      if (resting()) return;
      if (!toOffer) return play($(".note"), [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      $$(".note span").forEach((part, i) => {
        const goal = $(`.offer [data-k="${part.dataset.k}"]`), a = part.getBoundingClientRect(), b = goal.getBoundingClientRect();
        const size = parseFloat(getComputedStyle(goal).fontSize) / parseFloat(getComputedStyle(part).fontSize);
        const dx = b.left - a.left, dy = b.top - a.top, end = `translate(${dx}px,${dy}px) scale(${size})`;
        const time = { duration: 1100, delay: i * 100 };
        play(part, [
          { visibility: "visible", transform: "none", opacity: 1 },
          { visibility: "visible", transform: `translate(${dx * .5}px,${dy * .5 - 70}px) scale(${(1 + size) / 2}) rotate(${i % 2 ? 9 : -9}deg)`, opacity: 1, offset: .42 },
          { visibility: "visible", transform: end, opacity: 1, offset: .82 },
          { visibility: "visible", transform: end, opacity: 0 }], time);
        play(goal, [{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], time);
      });
      $$(".offer .late").forEach((el, i) => play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: 1200 + i * 70 }));
    });
  }

  /* Buttons that show one text out of several: data-shows="group:name" */
  const choice = $$("[data-shows]");
  choice.forEach(b => {
    const [group, name] = b.dataset.shows.split(":"), all = choice.filter(o => o.dataset.shows.startsWith(group + ":"));
    const show = move => {
      press(all, b);
      $$(`[data-shown^="${group}:"]`).forEach(p => {
        p.hidden = p.dataset.shown !== b.dataset.shows;
        if (!p.hidden && move && !resting()) p.animate([{ opacity: 0, transform: "translateY(12px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 350, easing: "ease-out" });
      });
    };
    b.addEventListener("click", () => { show(true); if (group === "route") travel(name); });
    if (all[0] === b) show(false);
  });

  /* Private AI: show where a document travels. */
  function travel(route) {
    const map = $(".map"); map.dataset.route = route;
    if (resting()) return;
    const way = $(route === "private" ? ".in" : ".out", map), dot = $("b", way), box = way.getBoundingClientRect(), row = box.width > box.height;
    const far = (row ? box.width : box.height) * (route === "private" ? 1 : -1), move = v => row ? `translateX(${v}px)` : `translateY(${v}px)`;
    dot.getAnimations().forEach(a => a.cancel());
    dot.animate([{ transform: move(0), opacity: 1 }, { transform: move(far), opacity: 1 }], { duration: 900, iterations: 2, easing: "cubic-bezier(.5,0,.2,1)" });
  }

  /* Find the difference */
  const bill = $$(".bill button");
  if (bill.length) {
    const out = $("#found"); let state = "";
    const tell = () => { out.textContent = state === "yes" ? say("Found it. €40.00 too much.", "Gefunden. 40,00 € zu viel.") : state === "no" ? say("That line is correct. Look again.", "Diese Zeile stimmt. Schauen Sie noch einmal.") : say("Tap the line that is wrong.", "Tippen Sie auf die falsche Zeile."); };
    bill.forEach(b => b.addEventListener("click", () => {
      state = b.dataset.wrong ? "yes" : "no"; tell();
      if (b.dataset.wrong) b.classList.add("hit");
      else if (!resting()) b.animate([{ translate: "0" }, { translate: "-8px" }, { translate: "8px" }, { translate: "0" }], { duration: 260 });
    }));
    later.push(tell);
  }

  /* Stock slider. Example: 2 filters a day, delivery takes 4 days. */
  const stock = $("#stock");
  if (stock) {
    const show = () => {
      const n = +stock.value, empty = Math.floor(n / 2), order = Math.max(0, empty - 4);
      $("#stock-n").textContent = n;
      $$(".days span").forEach((d, i) => { d.className = i === order ? "now" : i === empty ? "next" : ""; });
      $("#when").textContent = empty <= 4 ? say("Order today.", "Heute bestellen.") : order === 1 ? say("Order tomorrow.", "Morgen bestellen.") : say(`Order in ${order} days.`, `In ${order} Tagen bestellen.`);
    };
    stock.addEventListener("input", show); later.push(show);
  }

  /* Which package fits? */
  const quiz = $("#quiz");
  if (quiz) {
    const second = $("#quiz-2"), out = $("#fit"); let fit = "";
    const names = { discover: ["Discover", "Entdecken"], build: ["Build", "Umsetzen"], scale: ["Scale", "Ausbauen"] };
    const tell = () => {
      out.textContent = fit ? say(`Start with ${names[fit][0]}.`, `Beginnen Sie mit ${names[fit][1]}.`) : "";
      $$(".packs>li").forEach(li => li.classList.toggle("fits", li.id === fit));
    };
    $$("button", quiz).forEach(b => b.addEventListener("click", () => {
      press($$("button", b.parentElement), b);
      if (b.dataset.next) { second.hidden = false; fit = ""; press($$("button", second), null); }
      else { fit = b.dataset.fit; if (!second.contains(b)) second.hidden = true; }
      tell();
    }));
    second.hidden = true; later.push(tell);
  }

  /* Contact: build a short message to copy. */
  const letter = $("#letter");
  if (letter) {
    const out = $("#letter-text"), copy = $("#copy"), done = $("#copied");
    const write = () => {
      const [who, size, what] = $$("select", letter).map(s => s.selectedOptions[0].textContent);
      out.textContent = say(`Hello, we are ${who} with ${size} people. Our biggest problem: ${what}. Can AI help us?`,
        `Guten Tag, wir sind ${who} mit ${size} Mitarbeitenden. Unser größtes Problem: ${what}. Kann KI uns helfen?`);
      done.textContent = "";
    };
    letter.addEventListener("change", write);
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(out.textContent); done.textContent = say("Copied. Paste it into your booking or email.", "Kopiert. Fügen Sie den Text in Ihre Buchung oder Mail ein."); }
      catch { getSelection().selectAllChildren(out); done.textContent = say("Please copy the marked text.", "Bitte kopieren Sie den markierten Text."); }
    });
    later.push(write);
  }

  setLang(parts.includes("de") ? "de" : "en");
  links(false);
  const target = parts.map(p => p && document.getElementById(p)).find(Boolean);
  if (target) addEventListener("load", () => target.scrollIntoView({ behavior: "instant" }));
}
