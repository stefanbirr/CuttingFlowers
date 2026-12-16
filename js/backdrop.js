// Fixed focus. Bake distant beds and the granular ground once per viewport.
export function backdrop({ w, h, groundY }) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(2, 2000 / Math.max(w, h));
  canvas.width = w * scale;
  canvas.height = h * scale;
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  let seed = 53;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  function oval(x, y, r, b, color, a = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, r, b, a, 0, Math.PI * 2);
    c.fill();
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    oval(x, y, r, r, g);
  }
  function blur(radius) {
    c.save();
    c.resetTransform();
    c.filter = 'blur(' + radius * scale + 'px)';
    c.drawImage(canvas, 0, 0);
    c.restore();
  }
  const sky = c.createLinearGradient(0, 0, 0, h);
  ['#353e2e', '#d1ac69', '#666437', '#263827', '#112218'].forEach((col, i) => sky.addColorStop(i / 4, col));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 320; i++) {
    oval(
      rnd() * w,
      rnd() * h,
      15 + rnd() * 72,
      20 + rnd() * 100,
      pick(['#263e32', '#576133', '#182f29', '#798148', '#384325']),
      rnd() * 3,
    );
  }
  blur(18);
  for (let i = 0; i < 170; i++) {
    const x = rnd() * w,
      y = rnd() * h * 0.62,
      r = 2 + rnd() ** 2 * 24;
    oval(x, y, r, r, pick(['#ffdb7517', '#fff8ac20', '#ffe89c0d', '#d5ec920f']));
  }
  blur(4);
  glow(w * 0.12, h * 0.21, h * 0.45, '#ffb74fc9');
  glow(w * 0.1, h * 0.21, h * 0.2, '#fff7b5ee');
  for (let i = 0; i < 75; i++) {
    const x = rnd() * w,
      y = rnd() * h * 0.48,
      r = 2 + rnd() ** 3 * 16;
    oval(x, y, r, r, pick(['#fff9c735', '#fff5a61a', '#ffeda012']));
  }
  // Narrow blades, small clusters of flowers and a few taller blooms.
  for (let i = 0; i < 460; i++) {
    const x = rnd() * w,
      y = h * (0.84 - rnd() ** 2 * 0.34);
    const a = (rnd() - 0.5) * 0.95;
    oval(x, y + 94, 3 + rnd() * 11, 105, pick(['#839234', '#233e29', '#455621', '#102e24', '#b1ab47']), a);
    if (i % 8 === 0) {
      const col = pick(['#f8ce75', '#feb788', '#dd6751', '#f4e3b0']);
      for (let j = 0; j < 5; j++) oval(x + Math.sin(a) * 95 + rnd() * 18, y + rnd() * 27, 4, 7, col, j);
    }
  }
  blur(6);
  for (let i = 0; i < 130; i++) {
    const x = rnd() * w,
      y = h * (0.79 + rnd() * 0.12);
    oval(
      x,
      y,
      4 + rnd() * 14,
      20 + rnd() * h * 0.11,
      pick(['#587026', '#233d25', '#172f20', '#10291e']),
      rnd() * 1.8 - 0.9,
    );
  }
  blur(4);
  glow(w * 0.08, h * 0.24, h * 0.28, '#ffb45170');
  for (let i = 0; i < 195; i++) {
    const x = rnd() * w,
      y = rnd() * h * 0.73,
      r = 1 + 15 * rnd() ** 3;
    const alpha = 1 - y / h;
    c.globalAlpha = alpha;
    oval(x, y, r, r, pick(['#fff9c735', '#fff5a621', '#ffeda012']));
    glow(x, y, r * 1.6, '#ffeac12b');
  }
  c.globalAlpha = 1;
  // Soil aggregates with warm upper facets, grit and a dark foreground.
  c.fillStyle = '#291c18';
  c.fillRect(0, groundY - 16, w, h);
  for (let i = 0; i < w * 9; i++) {
    const x = rnd() * w,
      y = groundY - 18 + (i / (w * 9)) * (h - groundY + 38) + rnd() * 10;
    const r = 1 + rnd() ** 3 * 12;
    const col = pick(['#473026', '#664331', '#553726', '#32231e', '#805235']);
    oval(x, y, r, r * 0.65, col, rnd() - 0.5);
    oval(x - r * 0.25, y - r * 0.36, r * 0.58, r * 0.17, '#ffb46038', -0.24);
  }
  for (let i = 0; i < w * 32; i++) {
    const r = 0.2 + rnd() ** 4 * 2;
    oval(
      rnd() * w,
      groundY - 17 + rnd() * (h - groundY + 20),
      r,
      r * 0.6,
      pick(['#180e0ba0', '#26181199', '#ffbe744d']),
      rnd(),
    );
  }
  c.save();
  c.translate(w / 2, groundY);
  c.scale(1, 0.21);
  glow(30, 8, 105, '#100d0bdb');
  glow(0, 0, 44, '#080906ff');
  c.restore();
  for (let i = 0; i < 65; i++) {
    const x = rnd() * w,
      y = groundY - 14 + rnd() * 48;
    if (Math.abs(x - w / 2) < 48) continue;
    const a = rnd() * 1.8 - 0.9;
    oval(x, y, 1.5, 5, pick(['#788632', '#a29b3b', '#38542a']), a);
  }
  const shade = c.createLinearGradient(0, groundY, 0, h);
  shade.addColorStop(0, '#17121300');
  shade.addColorStop(1, '#0c100eed');
  c.fillStyle = shade;
  c.fillRect(0, groundY, w, h);
  return canvas;
}
