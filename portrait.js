// A portrait made of dots. Add data-photo="photo.jpg" to the frame to use a real picture.
{
  const frame = document.querySelector(".photo"), canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  const resting = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("still");
  canvas.setAttribute("aria-hidden", "true"); frame.prepend(canvas);
  let dots = [], W = 0, H = 0, picture = null, seen = true, grown = 0, last = 0;
  const mouse = { x: -999, y: -999 };

  // Without a photo, a simple figure stands in.
  const figure = (c, w, h) => {
    const ball = (x, y, rx, ry, dark) => {
      c.save(); c.translate(x * w, y * h); c.scale(rx * w, ry * h);
      const g = c.createRadialGradient(-.35, -.4, .05, 0, 0, 1);
      g.addColorStop(0, `rgb(${dark + 95},0,0)`); g.addColorStop(.55, `rgb(${dark + 25},0,0)`); g.addColorStop(1, `rgb(${dark},0,0)`);
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
    };
    ball(.5, 1.08, .5, .44, 0); ball(.5, .64, .115, .16, 60); ball(.5, .37, .225, .24, 30);
  };
  const build = () => {
    const ratio = Math.min(devicePixelRatio, 2); W = frame.clientWidth; H = frame.clientHeight;
    canvas.width = W * ratio; canvas.height = H * ratio; pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    const gap = Math.max(6, W / 74), cols = Math.floor(W / gap), rows = Math.floor(H / gap), small = document.createElement("canvas");
    small.width = cols; small.height = rows; const c = small.getContext("2d");
    c.fillStyle = "#fff"; c.fillRect(0, 0, cols, rows);
    if (picture) { const s = Math.max(cols / picture.width, rows / picture.height); c.drawImage(picture, (cols - picture.width * s) / 2, (rows - picture.height * s) / 2, picture.width * s, picture.height * s); }
    else figure(c, cols, rows);
    const px = c.getImageData(0, 0, cols, rows).data; dots = [];
    for (let i = 0; i < cols * rows; i++) {
      const dark = 1 - (picture ? px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11 : px[i * 4]) / 255;
      const x = (i % cols + .5) * gap, y = (Math.floor(i / cols) + .5) * gap;
      if (dark > .05) dots.push({ x, y, r: gap * .62 * Math.sqrt(dark), dx: 0, dy: 0, wait: y / H * .6 });
    }
  };
  const draw = ms => {
    requestAnimationFrame(draw); const dt = Math.min(100, ms - last); last = ms; if (!seen) return;
    grown = resting() ? 2 : Math.min(2, grown + dt / 1000); pen.clearRect(0, 0, W, H);
    for (const hot of [0, 1]) {
      pen.fillStyle = hot ? "#C2410C" : "#0B7285"; pen.beginPath();
      for (const d of dots) {
        const ax = d.x - mouse.x, ay = d.y - mouse.y, far = Math.hypot(ax, ay) + .01, push = resting() ? 0 : Math.exp(-far * far / 5000);
        if (!hot) { d.dx += (ax / far * push * 34 - d.dx) * .14; d.dy += (ay / far * push * 34 - d.dy) * .14; }
        const warm = Math.hypot(d.dx, d.dy) > 6; if (warm !== !!hot) continue;
        const r = d.r * Math.max(0, Math.min(1, (grown - d.wait) * 2)) * (1 + (resting() ? 0 : .09 * Math.sin(ms * .0016 + d.x * .03 + d.y * .02)));
        pen.moveTo(d.x + d.dx + r, d.y + d.dy); pen.arc(d.x + d.dx, d.y + d.dy, r, 0, 6.3);
      }
      pen.fill();
    }
  };
  frame.addEventListener("pointermove", e => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  frame.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(frame);
  new ResizeObserver(build).observe(frame);
  if (frame.dataset.photo) { const i = new Image(); i.onload = () => { picture = i; build(); }; i.src = frame.dataset.photo; }
  requestAnimationFrame(draw);
}
