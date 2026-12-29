// The booking panel. It rises from the bottom, follows the finger and closes with a flick.
{
  const drawer = document.querySelector("#drawer"), root = document.documentElement;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let closing = false, height = 1;
  const move = spring(0, y => {
    drawer.style.transform = `translateY(${y}px)`;
    drawer.style.setProperty("--dim", Math.max(0, Math.min(1, 1 - y / height)));
    if (closing && y > height - 12) { closing = false; drawer.close(); }
  });
  const measure = () => { height = drawer.offsetHeight + parseFloat(getComputedStyle(drawer).marginBottom) + 10; };
  const open = days => {
    drawer.dataset.days = days || ""; dispatchEvent(new Event("letter"));
    closing = false; if (!drawer.open) { drawer.showModal(); measure(); move.set(calm() ? 0 : height); }
    if (!calm()) move.to(0);
  };
  const close = speed => {
    if (calm()) return drawer.close();
    closing = true; measure(); move.to(height, speed);
  };
  document.addEventListener("click", e => {
    const link = e.target.closest("a.book");
    if (!link || drawer.contains(link) || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); root.classList.contains("open") && document.querySelector("#menu").click();
    open(link.hasAttribute("data-bring") && document.querySelector("#hours").dataset.days);
  });
  drawer.addEventListener("cancel", e => { e.preventDefault(); close(); });
  drawer.querySelector(".shut").addEventListener("click", () => close());
  drawer.addEventListener("click", e => { // A tap beside the panel closes it.
    if (e.target !== drawer) return;
    const r = drawer.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) close();
  });

  const grip = drawer.querySelector(".grip"); let from = null, trail = [];
  grip.addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return;
    grip.setPointerCapture(e.pointerId); closing = false; measure(); from = e.clientY - move.value; trail = [[e.timeStamp, e.clientY]]; move.set(move.value);
  });
  grip.addEventListener("pointermove", e => {
    if (from === null) return;
    const y = e.clientY - from; move.set(y < 0 ? stretchy(y, height) : y);
    trail.push([e.timeStamp, e.clientY]); trail = trail.filter(t => e.timeStamp - t[0] < 90);
  });
  const release = e => {
    if (from === null) return; from = null;
    const [t, y] = trail[0], speed = e.timeStamp > t ? (e.clientY - y) / (e.timeStamp - t) * 1000 : 0;
    if (move.value + project(speed) > height * .45) close(speed); else move.to(0, speed, .85);
  };
  grip.addEventListener("pointerup", release); grip.addEventListener("pointercancel", release);
}
