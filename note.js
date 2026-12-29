// Sorts a typed note into a draft offer. It follows fixed rules in the browser and sends nothing.
{
  const $ = s => document.querySelector(s), memo = $("#memo"), mirror = $("#mirror"), sheet = $("#sheet"), said = $("#said");
  const german = () => document.documentElement.lang === "de", say = (en, de) => german() ? de : en;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("still");
  const RATE = 6800, TRAVEL = 3500; // Example prices in cents.
  const word = s => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}])`, "giu");
  const GOODS = [
    ["basin", "Washbasin", "Waschtisch", 21000, "wash ?basins?|basins?|sinks?|waschtische?|waschbecken"],
    ["tap", "Tap", "Armatur", 14500, "taps?|faucets?|armatur(?:en)?|wasserh(?:a|ä)hne?"],
    ["toilet", "Toilet", "WC", 28000, "toilets?|wcs?|toiletten?"],
    ["shower", "Shower", "Dusche", 42000, "showers?|duschen?"],
    ["radiator", "Radiator", "Heizkörper", 19000, "radiators?|heizkörper"],
    ["light", "Light", "Leuchte", 6500, "lights?|lamps?|leuchten?|lampen?"],
    ["socket", "Socket", "Steckdose", 1800, "sockets?|steckdosen?"],
    ["switch", "Switch", "Schalter", 1500, "switch(?:es)?|schalter"],
    ["door", "Door", "Tür", 32000, "doors?|türe?n?"],
    ["window", "Window", "Fenster", 45000, "windows?|fenster"],
    ["pump", "Pump", "Pumpe", 24000, "pumps?|pumpen?"],
    ["valve", "Valve", "Ventil", 4200, "valves?|ventile?"],
    ["filter", "Filter", "Filter", 2900, "filters?|filter"],
    ["lock", "Lock", "Schloss", 7900, "locks?|schl(?:oss|össer)"]
  ];
  const FRESH = "new one|new ones|new|replace(?:ment)?|neue[rsn]?|neu|tauschen|austauschen|ersetzen";
  const RULES = {
    contact: /[\w.+]+@[\w.]+\.\w+|\+?\d[\d ()/]{6,}\d/g,
    hours: /(\d+(?:[.,]\d+)?)\s*(?:hours?|hrs?|h|stunden?|std)(?![\p{L}])\.?/giu,
    travel: word("travel|call ?out|anfahrt|fahrt"),
    date: word("today|tomorrow|(?:next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|next week|heute|morgen|(?:nächsten? )?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)|nächste woche|\\d{1,2}\\.\\d{1,2}\\.?(?:\\d{2,4})?"),
    place: word("bath ?rooms?|bath|kitchen|office|cellar|basement|hall(?:way)?|garage|roof|workshop|warehouse|upstairs|downstairs|(?:\\d(?:st|nd|rd|th)|ground|first|second|third) floor|bad|küche|büro|keller|flur|dach|werkstatt|lager|og|eg|ug|(?:\\d\\. ?|erster |zweiter )(?:stock|og)|oben|unten"),
    trouble: word("leak(?:s|ing)?|broken|drip(?:s|ping)?|blocked|cracked|flickers?|not working|stuck|kaputt|undicht|tropft|verstopft|defekt|flacker(?:t|n)|gerissen|klemmt|geht nicht"),
    fresh: word(FRESH)
  };
  const NAMED = /(?<![\p{L}])(?:customer|mr|ms|mrs|family|kunde|kundin|herr|frau|familie|firma)\.?\s+(\p{Lu}[\p{L}]+(?:\s\p{Lu}[\p{L}]+)?)/iu;

  function read(text) {
    const r = { lines: new Map(), claims: [], unknown: [], place: [], hours: 0 };
    const claim = (from, length, to) => r.claims.push({ from, to: from + length, goal: to });
    const bill = (k, n) => r.lines.set(k, Math.min(999, (r.lines.get(k) || 0) + n));
    let recent = null, first = true;
    // Cut the note at commas, line ends, sentence ends, plus signs and the word "and".
    const cuts = /(?:,(?!\d)|[;\n])+|[.!?]+(?=\s|$)|\s\+\s|\s(?:and|und)\s/giu, parts = []; let at = 0;
    const HOURS_DOT = /(?:std|hrs?|\d|mr|ms|mrs)$/i;
    for (const m of text.matchAll(cuts)) { if (m[0][0] === "." && HOURS_DOT.test(text.slice(at, m.index))) continue; parts.push([at, text.slice(at, m.index)]); at = m.index + m[0].length; }
    parts.push([at, text.slice(at)]);
    for (const [start, raw] of parts) {
      let s = raw; if (!s.trim()) continue;
      let known = false;
      const take = (rule, goal, use) => { for (const m of s.matchAll(rule)) { known = true; claim(start + m.index, m[0].length, goal); use && use(m); s = s.slice(0, m.index) + " ".repeat(m[0].length) + s.slice(m.index + m[0].length); } };
      const named = s.match(NAMED);
      if (named && !r.name) { r.name = named[0].replace(/^(customer|kunde|kundin)\s+/i, "").trim(); known = true; claim(start + named.index, named[0].length, "name"); s = s.replace(named[0], " ".repeat(named[0].length)); }
      take(RULES.contact, "contact", m => { r.contact = m[0].trim(); });
      take(RULES.hours, "hours", m => { r.hours = Math.min(999, r.hours + parseFloat(m[1].replace(",", "."))); });
      take(RULES.travel, "travel", () => { r.travel = true; });
      take(RULES.date, "date", m => { r.date = m[0]; });
      const trouble = RULES.trouble.test(s); RULES.trouble.lastIndex = 0;
      const goods = [];
      for (const [k, , , , names] of GOODS) {
        const rule = new RegExp(`(?:(?<![\\p{L}\\p{N}])(\\d{1,3})\\s*(?:x|×|pcs|stück|stk)?\\s*(?:(?:${FRESH})\\s+)?)?(?<![\\p{L}\\p{N}])(?:${names})(?![\\p{L}])`, "giu");
        const before = s; take(rule, trouble ? "reason" : "line " + k, m => goods.push([k, +(m[1] || 1)])); if (before !== s) known = true;
      }
      const placeAt = r.claims.length; take(RULES.place, "place", m => r.place.push(m[0]));
      const wasFresh = RULES.fresh.test(s); RULES.fresh.lastIndex = 0;
      if (trouble) { known = true; if (!r.reason) r.reason = raw.trim(); for (const m of s.matchAll(RULES.trouble)) claim(start + m.index, m[0].length, "reason"); }
      if (goods.length) { recent = goods[goods.length - 1]; if (!trouble || wasFresh) goods.forEach(g => bill(...g)); }
      else if (wasFresh && recent) { known = true; bill(...recent); for (const m of s.matchAll(RULES.fresh)) claim(start + m.index, m[0].length, "line " + recent[0]); }
      if (!known) {
        const plain = raw.trim();
        if (first && !r.name && /^\p{Lu}[\p{L}]+(?:\s\p{Lu}[\p{L}]+){0,2}$/u.test(plain)) { r.name = plain; claim(start + raw.indexOf(plain), plain.length, "name"); }
        else r.unknown.push(plain);
      }
      first = false;
    }
    r.claims.sort((a, b) => a.from - b.from);
    return r;
  }

  const make = (tag, text, name) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (name) e.className = name; return e; };
  const money = c => new Intl.NumberFormat(german() ? "de-DE" : "en-IE", { style: "currency", currency: "EUR" }).format(c / 100);
  const count = n => new Intl.NumberFormat(german() ? "de-DE" : "en-IE").format(n);
  const big = s => s.charAt(0).toUpperCase() + s.slice(1);
  let sorted = false;

  function paint() {
    const r = read(memo.value); mirror.textContent = ""; let at = 0;
    for (const c of r.claims) { if (c.from < at) continue; mirror.append(memo.value.slice(at, c.from)); const m = make("mark", memo.value.slice(c.from, c.to)); m.dataset.goal = c.goal; mirror.append(m); at = c.to; }
    mirror.append(memo.value.slice(at) + "\n");
    memo.style.height = "auto"; memo.style.height = mirror.offsetHeight + "px";
    if (!sorted) return r;
    sheet.textContent = "";
    sheet.append(make("h3", say("Draft offer", "Entwurf für das Angebot")));
    const facts = make("dl", null, "who");
    for (const [goal, label, value] of [["name", say("Customer", "Kunde"), r.name], ["place", say("Place", "Ort"), r.place.length && big(r.place.join(", "))], ["reason", say("Reason", "Anlass"), r.reason && big(r.reason)], ["date", say("Date", "Termin"), r.date && big(r.date)], ["contact", say("Contact", "Kontakt"), r.contact]]) {
      if (!value && goal === "contact") continue;
      const box = make("div"), dd = make("dd", value || say("missing", "fehlt"), value ? "" : "gap"); dd.dataset.goal = goal; box.append(make("dt", label), dd); facts.append(box);
    }
    sheet.append(facts);
    const list = make("ul", null, "lines"); let net = 0;
    const row = (goal, label, cents) => { net += cents; const li = make("li"), s = make("span", label); s.dataset.goal = goal; li.append(s, make("b", money(cents))); list.append(li); };
    for (const [k, n] of r.lines) { const g = GOODS.find(g => g[0] === k); row("line " + k, `${count(n)} × ${german() ? g[2] : g[1]}`, g[3] * n); }
    if (r.hours) row("hours", say(`Labour, ${count(r.hours)} hours at ${money(RATE)}`, `Arbeit, ${count(r.hours)} Stunden zu ${money(RATE)}`), Math.round(r.hours * RATE));
    if (r.travel) row("travel", say("Travel", "Anfahrt"), TRAVEL);
    sheet.append(list);
    const vat = Math.round(net * .19), sum = make("dl", null, "sum");
    [[say("Net", "Netto"), net], [say("VAT 19%", "MwSt. 19 %"), vat], [say("Total", "Gesamt"), net + vat, "total"]].forEach(([a, b, c]) => { const d = make("div", null, c); d.append(make("dt", a), make("dd", money(b))); sum.append(d); });
    sheet.append(sum);
    const ask = [!r.name && say("Who is the customer?", "Wer ist der Kunde?"), !r.date && say("When do we start?", "Wann beginnen wir?"), !r.hours && say("How many hours?", "Wie viele Stunden?"), !r.lines.size && say("Which parts?", "Welche Teile?"),
      ...r.unknown.map(u => say(`Not understood: “${u}”`, `Nicht verstanden: „${u}“`))].filter(Boolean);
    const checks = make("div", null, "asks"); checks.append(make("p", ask.length ? say("Your team decides:", "Ihr Team entscheidet:") : say("Nothing is missing. Your team still checks it.", "Es fehlt nichts. Ihr Team prüft trotzdem.")));
    if (ask.length) { const ul = make("ul"); ask.forEach(a => ul.append(make("li", a))); checks.append(ul); }
    sheet.append(checks);
    return r;
  }

  let flying = [];
  function land() { flying.forEach(a => { a.cancel(); a.effect && a.effect.target && a.effect.target.classList.contains("fly") && a.effect.target.remove(); }); flying = []; }
  function fly(auto) {
    land(); sorted = true; paint();
    said.textContent = say("The draft is ready.", "Der Entwurf ist fertig.");
    const top = sheet.getBoundingClientRect().top;
    if (auto !== true && top > innerHeight * .75) sheet.scrollIntoView({ block: "center", behavior: "instant" });
    if (calm()) return;
    [...mirror.querySelectorAll("mark")].forEach((m, i) => {
      const goal = sheet.querySelector(`[data-goal="${m.dataset.goal}"]`); if (!goal) return;
      const a = m.getBoundingClientRect(), b = goal.getBoundingClientRect(), ghost = make("span", m.textContent, "fly"), size = parseFloat(getComputedStyle(goal).fontSize) / parseFloat(getComputedStyle(mirror).fontSize);
      Object.assign(ghost.style, { left: a.left + scrollX + "px", top: a.top + scrollY + "px", fontSize: getComputedStyle(mirror).fontSize }); document.body.append(ghost);
      const dx = b.left - a.left, dy = b.top - a.top, time = { duration: 1000, delay: i * 75, easing: "cubic-bezier(.3,.1,.2,1)", fill: "both" };
      const move = ghost.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx * .5}px,${dy * .5 - 60}px) scale(${(1 + size) / 2}) rotate(${i % 2 ? 6 : -6}deg)`, opacity: 1, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(${size})`, opacity: 1, offset: .85 }, { transform: `translate(${dx}px,${dy}px) scale(${size})`, opacity: 0 }], time);
      move.onfinish = () => ghost.remove();
      flying.push(move, goal.animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], time));
    });
    sheet.querySelectorAll("h3,dt,.lines b,.sum,.asks").forEach((e, i) => flying.push(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: 700 + i * 45, fill: "backwards" })));
  }

  const samples = [...document.querySelectorAll("[data-sample]")]; let sample = 0;
  const TEXT = [
    ["Müller, bath upstairs, basin leaks, new one + tap, 3 hrs, travel", "Müller, Bad OG, Waschtisch undicht, neu + Armatur, 3 Std, Anfahrt"],
    ["Ms Weber, office 2nd floor, 6 lights flicker, replace, 2 sockets, 4.5 hours, travel, Friday", "Frau Weber, Büro 2. OG, 6 Leuchten flackern, ersetzen, 2 Steckdosen, 4,5 Stunden, Anfahrt, Freitag"],
    ["call back Schmidt!! kitchen tap drips, wants 2 new taps, tomorrow, parking is difficult", "Schmidt zurückrufen!! Armatur Küche tropft, will 2 neue Armaturen, morgen, Parken ist schwierig"]
  ];
  let own = false;
  const load = n => { sample = n; own = false; memo.value = TEXT[n][german() ? 1 : 0]; samples.forEach((b, i) => b.setAttribute("aria-pressed", i === n)); land(); paint(); };
  samples.forEach((b, i) => b.addEventListener("click", () => { load(i); if (sorted) fly(); }));
  memo.addEventListener("input", () => { own = true; samples.forEach(b => b.setAttribute("aria-pressed", false)); land(); paint(); });
  $("#sort").addEventListener("click", fly);
  addEventListener("said", () => { said.textContent = ""; own ? (land(), paint()) : load(sample); });
  addEventListener("resize", () => { land(); paint(); }); document.fonts.ready.then(paint);
  load(0);
  // The first example sorts itself when it comes into view.
  const first = new IntersectionObserver(e => { if (!e[0].isIntersecting) return; first.disconnect(); if (!sorted && !own) fly(true); }, { threshold: .6 });
  first.observe(sheet);
}
