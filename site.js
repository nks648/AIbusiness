{
  // Hier den echten Buchungslink eintragen. Danach öffnen ihn alle Buttons.
  const BOOKING_LINK = "[BOOKING LINK]";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const hasLink = BOOKING_LINK.startsWith("https://");

  /* Sprache: Deutsch steht im HTML, Englisch im Attribut data-en. */
  const texts = $$("[data-en]").map(el => {
    const key = el.tagName === "META" ? "content" : "textContent";
    return { el, key, de: el[key], en: el.dataset.en };
  });
  const langBtn = $(".lang");
  const setLang = lang => {
    document.documentElement.lang = lang;
    texts.forEach(t => { t.el[t.key] = t[lang]; });
    langBtn.textContent = lang === "de" ? "English" : "Deutsch";
    langBtn.lang = lang === "de" ? "en" : "de";
    // Die gewählte Sprache wandert im Link mit. So braucht die Seite keinen Speicher.
    $$("a[data-page]").forEach(a => { a.href = a.dataset.page + (lang === "en" ? "#en" : ""); });
  };
  langBtn.addEventListener("click", () => {
    stopMotion();
    setLang(document.documentElement.lang === "de" ? "en" : "de");
    setDemoLabel();
  });

  /* Buchung */
  if (hasLink) {
    $$(".book").forEach(a => { a.href = BOOKING_LINK; });
    const gap = $("#nolink");
    if (gap) gap.hidden = true;
  }

  /* Beispiel: Die Notiz wandert in das Angebot. */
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

  /* Berufe */
  const tabs = $$("[role=tab]");
  const pick = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      $("#" + t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => pick(t));
    t.addEventListener("keydown", e => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick(tabs[(to + tabs.length) % tabs.length], true);
    });
  });
  if (tabs.length) pick(tabs[0]);

  setLang(location.hash === "#en" ? "en" : "de");
  setDemoLabel();
}
