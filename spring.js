// The colours from style.css, for everything that draws itself.
window.tone = name => getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim();

// One small spring for everything a person can grab. It starts from the current value and speed, so it can change direction at any time.
// damping 1 = no bounce. response = how fast it reaches the goal, in seconds.
window.spring = (value, step, done) => {
  let x = value, v = 0, goal = value, k = 0, c = 0, id = 0, last = 0;
  const frame = now => {
    let dt = Math.min(.064, (now - last) / 1000); last = now;
    for (; dt > 0; dt -= .004) { v += ((goal - x) * k - v * c) * .004; x += v * .004; }
    const near = Math.max(.3, Math.abs(goal) * .001); // Big numbers may stop a little earlier.
    if (Math.abs(goal - x) < near && Math.abs(v) < near * 30) { x = goal; v = 0; id = 0; step(x); return done && done(x); }
    step(x); id = requestAnimationFrame(frame);
  };
  return {
    get value() { return x; },
    set(to) { cancelAnimationFrame(id); id = 0; x = goal = to; v = 0; step(x); },
    to(target, speed = v, damping = 1, response = .38) {
      goal = target; v = speed; k = (2 * Math.PI / response) ** 2; c = 2 * damping * Math.sqrt(k);
      if (!id) { last = performance.now(); id = requestAnimationFrame(frame); }
    }
  };
};
// How far a flick would travel, and how an edge pushes back.
window.project = speed => speed / 1000 * .996 / (1 - .996);
window.stretchy = (over, size) => over * size * .55 / (size + .55 * Math.abs(over));
