// WorldLogicScript: draws recorded world movement as text in the terminal (MIT)
const MARKS = ['o', '@', '*', '#', '+', 'x'];

// returns a function that turns one frame into lines of text
function view(motion, columns, rows) {
  const xs = [], ys = [];
  for (const f of motion.frames) for (const [, x, y, r, turn, w, h] of f.balls) { const c = Math.abs(Math.cos(turn || 0)), n = Math.abs(Math.sin(turn || 0)), a = w ? (c * w + n * h) / 2 : r, b = w ? (n * w + c * h) / 2 : r; xs.push(x - a, x + a); ys.push(y - b, y + b); }
  for (const s of motion.slopes || []) { xs.push(s.from[0], s.to[0]); ys.push(s.from[1], s.to[1]); }
  if (motion.walls) { xs.push(0, motion.walls[0]); ys.push(0, motion.walls[1]); }
  if (motion.ground) ys.push(0);
  const low = a => a.reduce((p, q) => Math.min(p, q), 0), high = a => a.reduce((p, q) => Math.max(p, q), -Infinity);
  const first = a => a.reduce((p, q) => Math.min(p, q));
  const x0 = motion.walls ? low(xs) : first(xs), y0 = motion.ground ? low(ys) : first(ys);
  // a terminal cell is about twice as tall as it is wide
  const unit = Math.max((high(xs) - x0) / (columns - 1), (high(ys) - y0) / (2 * (rows - 1))) || 1;
  const width = Math.round((high(xs) - x0) / unit) + 1, height = Math.round((high(ys) - y0) / (2 * unit)) + 1;
  return frame => {
    const grid = Array.from({ length: height }, () => Array(width).fill(' '));
    const put = (x, y, mark) => {
      const c = Math.round((x - x0) / unit), r = height - 1 - Math.round((y - y0) / (2 * unit));
      if (grid[r]?.[c] !== undefined) grid[r][c] = mark;
    };
    const find = id => frame.balls.find(b => b[0] === id);
    for (const [p, q] of frame.springs) {
      const a = find(p), b = find(q);
      if (a && b) for (let i = 1; i < 200; i++) put(a[1] + (b[1] - a[1]) * i / 200, a[2] + (b[2] - a[2]) * i / 200, '.');
    }
    for (const s of motion.slopes || []) for (let i = 0; i <= 200; i++) put(s.from[0] + (s.to[0] - s.from[0]) * i / 200, s.from[1] + (s.to[1] - s.from[1]) * i / 200, '/');
    for (const [id, x, y, r, turn, w, h] of frame.balls) {
      const mark = MARKS[id % MARKS.length];
      // a box: visit points in its own directions, so it is drawn tilted
      if (w) {
        const c = Math.cos(turn), n = Math.sin(turn), nx = Math.ceil(w / unit * 2), ny = Math.ceil(h / unit * 2);
        for (let i = 0; i <= ny; i++) for (let k = 0; k <= nx; k++) {
          const dx = (k / nx - 0.5) * w, dy = (i / ny - 0.5) * h;
          put(x + dx * c - dy * n, y + dx * n + dy * c, mark);
        }
      }
      for (let dy = -r; dy <= r; dy += unit) for (let dx = -r; dx <= r; dx += unit) if (dx * dx + dy * dy <= r * r) put(x + dx, y + dy, mark);
      put(x, y, mark);
    }
    const side = motion.walls ? '|' : '';
    return [...grid.map(row => side + row.join('') + side), motion.ground ? '='.repeat(width + side.length * 2) : '', `t = ${frame.t.toFixed(2)} s`];
  };
}

function play(motion, output = process.stdout) {
  const frames = motion.frames;
  const draw = view(motion, Math.max(10, Math.min(72, (output.columns || 60) - 3)), Math.max(6, Math.min(22, (output.rows || 26) - 5)));
  // without a real terminal there is nothing to animate, so show the last picture only
  if (!output.isTTY) return output.write(draw(frames.at(-1)).join('\n') + '\n');
  const start = frames[0].t, speed = Math.max(1, (frames.at(-1).t - start) / 15), began = Date.now();
  let i = 0, lines = 0, timer;
  const stop = () => { clearInterval(timer); output.write('\x1b[?25h'); process.removeListener('SIGINT', stop); };
  const tick = () => {
    const t = start + (Date.now() - began) / 1000 * speed;
    while (i < frames.length - 1 && frames[i + 1].t <= t) i++;
    const picture = draw(frames[i]);
    output.write((lines ? `\x1b[${lines}A` : '') + picture.map(l => '\x1b[2K' + l).join('\n') + '\n');
    lines = picture.length;
    if (i === frames.length - 1) stop();
  };
  output.write('\x1b[?25l');
  process.on('SIGINT', stop);
  timer = setInterval(tick, 50);
  tick();
}
module.exports = { play, view };
