// Генератори міні-ігор (19 ігор).
// Кожен генератор повертає «раунд»: {autoClock, isReady(), keys(), init(api), render(), tap(v, api)}
"use strict";
const COLORS = [["🔴", "red", "#ff4d4d"], ["🟢", "green", "#3ddc84"], ["🔵", "blue", "#4d8dff"],
  ["🟡", "yellow", "#ffd33d"], ["🟣", "purple", "#b56bff"], ["🟠", "orange", "#ff9a3d"]];
const DIRS = [["⬅️", "left"], ["⬆️", "up"], ["⬇️", "down"], ["➡️", "right"]];
const OBJECTS = ["🐱", "🐶", "🐭", "🐰", "🦊", "🐻", "🐼", "🐸", "🐵", "🦁", "🐯", "🐮"];
const GROUPS = [["🍎", "🍌", "🍇", "🍓", "🍒", "🍊"], ["🐱", "🐶", "🐭", "🐰", "🦊", "🐻"],
  ["🚗", "🚌", "🚲", "✈️", "🚂", "🚢"], ["⚽", "🏀", "🏈", "🎾", "🏐", "🏉"]];
const ALL_EMO = [].concat(...GROUPS);
const SHAPES = ["🔺", "🔵", "🟩", "⭐", "🔶", "⬛", "🟣", "❤️"];

const gridHtml = (cols, cells, cls = "cell") =>
  `<div class="grid" style="grid-template-columns:repeat(${cols},1fr)">` +
  cells.map(c => `<button class="btn ${cls} ${c.cls || ""}" ${c.style ? `style="${c.style}"` : ""} data-act="tap" data-v="${c.v}">${c.label}</button>`).join("") + `</div>`;

// Раунд із варіантами відповіді
function optionsRound(o) {
  return {
    autoClock: o.autoClock !== false,
    isReady: () => (o.ready ? o.ready() : true),
    keys: () => [o.answer],
    init: o.init || null,
    render() {
      let h = o.pre ? o.pre() : `<div class="q${o.small ? " sm" : ""}">${o.text}</div>`;
      if (o.showOptions && !o.showOptions()) return h;
      h += `<div class="grid" style="grid-template-columns:repeat(${o.cols || 2},1fr)">`;
      o.options.forEach((x, i) => {
        let cls = "";
        if (S.mark) { if (i === o.answer) cls = "ok"; else if (i === S.mark.chosen) cls = "bad"; }
        h += `<button class="btn opt ${cls}" data-act="tap" data-v="${i}">${o.html ? x : esc(x)}</button>`;
      });
      return h + `</div>`;
    },
    tap(v, api) {
      if (o.ready && !o.ready()) return;
      const i = Number(v);
      S.mark = {chosen: i};
      api.finish(i === o.answer);
    }
  };
}
// унікальні варіанти відповіді-числа навколо правильної
function numOptions(ans, spread) {
  const opts = new Set([ans]);
  let guard = 0;
  while (opts.size < 4 && guard++ < 200) { const d = (rng() < 0.5 ? -1 : 1) * rnd(1, spread); if (ans + d >= 0) opts.add(ans + d); }
  while (opts.size < 4) opts.add(ans + opts.size + 10);
  return shuffle([...opts]);
}

/* ---------- МАТЕМАТИКА ---------- */
function mkMath(s) {
  const L = s.lvl, op = pick(L < 2 ? ["+", "-"] : ["+", "-", "*", "/"]);
  let a, b, ans, sym;
  if (op === "+") { a = rnd(2, 8 + 5 * L); b = rnd(2, 8 + 5 * L); ans = a + b; sym = "+"; }
  else if (op === "-") { a = rnd(5, 10 + 6 * L); b = rnd(2, 5 + 4 * L); if (b > a) [a, b] = [b, a]; ans = a - b; sym = "−"; }
  else if (op === "*") { const m = 3 + 2 * L; a = rnd(2, m); b = rnd(2, m); ans = a * b; sym = "×"; }
  else { const m = 3 + 2 * L; b = rnd(2, m); ans = rnd(2, m); a = b * ans; sym = "÷"; }
  const options = numOptions(ans, 10);
  return optionsRound({text: `${a} ${sym} ${b} = ?`, options: options.map(String), answer: options.indexOf(ans), cols: 2});
}

function genExpr(L) {
  const op = L < 3 ? pick(["+", "-"]) : pick(["+", "-", "*"]);
  let a, b, v;
  if (op === "+") { a = rnd(2, 6 + 5 * L); b = rnd(2, 6 + 5 * L); v = a + b; }
  else if (op === "-") { a = rnd(5, 10 + 6 * L); b = rnd(1, a - 1); v = a - b; }
  else { a = rnd(2, 4 + L); b = rnd(2, 4 + L); v = a * b; }
  return {s: `${a} ${op === "-" ? "−" : op === "*" ? "×" : "+"} ${b}`, v};
}
function mkCompare(s) {
  const A = genExpr(s.lvl);
  let B = genExpr(s.lvl), tries = 0;
  if (rng() < 0.25) { while ((B.v !== A.v || B.s === A.s) && tries++ < 300) B = genExpr(s.lvl); }
  else { while (B.v === A.v && tries++ < 50) B = genExpr(s.lvl); }
  const ans = A.v > B.v ? 0 : A.v < B.v ? 2 : 1;
  return optionsRound({text: esc(t("p_compare")), options: [A.s, "=", B.s], answer: ans, cols: 3, small: true});
}

function mkMissing(s) {
  const L = s.lvl, form = pick(L < 2 ? ["a+x", "x+b"] : ["a+x", "a-x", "a*x", "x+b"]);
  let x, text;
  if (form === "a+x") { const a = rnd(2, 8 + 6 * L); x = rnd(2, 8 + 6 * L); text = `${a} + ? = ${a + x}`; }
  else if (form === "x+b") { const b = rnd(2, 8 + 6 * L); x = rnd(2, 8 + 6 * L); text = `? + ${b} = ${x + b}`; }
  else if (form === "a-x") { x = rnd(2, 6 + 5 * L); const a = x + rnd(2, 6 + 5 * L); text = `${a} − ? = ${a - x}`; }
  else { const a = rnd(2, 4 + L); x = rnd(2, 4 + L); text = `${a} × ? = ${a * x}`; }
  const options = numOptions(x, 6);
  return optionsRound({text, options: options.map(String), answer: options.indexOf(x), cols: 2});
}

function mkChain(s) {
  const L = s.lvl, n = 2 + Math.ceil(L / 2);
  let v = rnd(2, 8 + 3 * L), text = String(v);
  for (let i = 0; i < n; i++) {
    const minus = v > 3 && rng() < 0.5;
    if (minus) { const st = rnd(1, Math.min(6 + 2 * L, v)); v -= st; text += ` − ${st}`; }
    else { const st = rnd(1, 6 + 2 * L); v += st; text += ` + ${st}`; }
  }
  const options = numOptions(v, 8);
  return optionsRound({text: `${text} = ?`, options: options.map(String), answer: options.indexOf(v), cols: 2, small: true});
}

/* ---------- ПАМ'ЯТЬ ---------- */
function mkMemory(s) {
  const k = Math.min(2 + s.lvl, 7);
  const cells = sample([0, 1, 2, 3, 4, 5, 6, 7, 8], k);
  const nums = shuffle(Array.from({length: k}, (_, i) => i + 1));
  const map = {}, inv = {};
  cells.forEach((c, i) => { map[c] = nums[i]; inv[nums[i]] = c; });
  let phase = "show", nxt = 1;
  const found = new Set();
  return {
    autoClock: false,
    isReady: () => phase === "play",
    keys: () => Array.from({length: k}, (_, i) => inv[i + 1]),
    init(api) { api.later(() => { phase = "play"; api.startClock(); api.draw(); }, 1000 + 500 * k); },
    render() {
      const hint = phase === "show" ? t("mem_show", {k}) : t("mem_play", {k, found: found.size});
      const cs = [];
      for (let i = 0; i < 9; i++) {
        let label = "▫️", cls = "";
        if (phase === "show") { if (map[i] !== undefined) label = map[i]; }
        else if (found.has(i)) { label = map[i]; cls = "found"; }
        else { label = "?"; if (S.mark && S.mark.bad === i) cls = "bad"; }
        cs.push({label, cls, v: i});
      }
      return `<div class="hint">${esc(hint)}</div>` + gridHtml(3, cs);
    },
    tap(v, api) {
      if (phase !== "play") return;
      const i = Number(v);
      if (found.has(i)) return;
      if (map[i] === nxt) {
        found.add(i); nxt++;
        if (nxt > k) api.finish(true); else { Snd.sfx("tick"); api.draw(); }
      } else { S.mark = {bad: i}; api.finish(false); }
    }
  };
}

function mkSimon(s) {
  const k = Math.min(2 + s.lvl, 7);
  const seq = Array.from({length: k}, () => rnd(0, 3));
  const NOTES = [262, 330, 392, 523], COLS = ["#ff4d4d", "#3ddc84", "#4d8dff", "#ffd33d"];
  let phase = "watch", lit = -1, pos = 0;
  return {
    autoClock: false,
    isReady: () => phase === "input",
    keys: () => seq.slice(),
    init(api) {
      seq.forEach((c, i) => {
        api.later(() => { lit = c; Snd.beep(NOTES[c], 0.3); api.draw(); }, 700 + i * 800);
        api.later(() => { lit = -1; api.draw(); }, 700 + i * 800 + 500);
      });
      api.later(() => { phase = "input"; api.startClock(); api.draw(); }, 700 + k * 800);
    },
    render() {
      const hint = phase === "watch" ? t("p_simon_watch") : t("p_simon_repeat", {n: pos, k});
      const cells = COLS.map((c, i) => ({
        label: "&nbsp;", v: i, cls: (lit === i ? "lit" : ""),
        style: `background:${c};opacity:${lit === i || phase === "input" ? 1 : 0.5}`
      }));
      return `<div class="hint">${esc(hint)}</div>` + gridHtml(2, cells, "simon");
    },
    tap(v, api) {
      if (phase !== "input") return;
      const c = Number(v);
      Snd.beep(NOTES[c], 0.2);
      if (c === seq[pos]) { pos++; if (pos >= k) api.finish(true); else api.draw(); }
      else api.finish(false);
    }
  };
}

function mkVanish(s) {
  const n = 3 + s.lvl, pool = shuffle(ALL_EMO.slice());
  const items = pool.slice(0, n), gone = items[rnd(0, n - 1)];
  const rest = shuffle(items.filter(x => x !== gone));
  const options = shuffle([gone, ...pool.slice(n, n + 3)]);
  let phase = "show";
  return optionsRound({
    autoClock: false, options, answer: options.indexOf(gone), cols: 4, html: false,
    ready: () => phase === "ask", showOptions: () => phase === "ask",
    init(api) { api.later(() => { phase = "ask"; api.startClock(); api.draw(); }, 1200 + 400 * n); },
    pre: () => phase === "show"
      ? `<div class="hint">${esc(t("p_vanish_show"))}</div><div class="emo">${items.join(" ")}</div>`
      : `<div class="hint">${esc(t("p_vanish_ask"))}</div><div class="emo">${rest.join(" ")}</div>`
  });
}

function mkDigits(s) {
  const len = 3 + s.lvl;
  let num = String(rnd(1, 9));
  while (num.length < len) num += rnd(0, 9);
  const variants = new Set([num]);
  let guard = 0;
  while (variants.size < 4 && guard++ < 200) {
    const d = num.split("");
    const i = rnd(0, len - 1);
    if (rng() < 0.5 && i < len - 1 && d[i] !== d[i + 1]) { [d[i], d[i + 1]] = [d[i + 1], d[i]]; }
    else { let nd; do { nd = String(rnd(0, 9)); } while (nd === d[i]); d[i] = nd; }
    if (d[0] !== "0") variants.add(d.join(""));
  }
  const options = shuffle([...variants]);
  let phase = "show";
  return optionsRound({
    autoClock: false, options, answer: options.indexOf(num), cols: 2,
    ready: () => phase === "ask", showOptions: () => phase === "ask",
    init(api) { api.later(() => { phase = "ask"; api.startClock(); api.draw(); }, 800 + 450 * len); },
    pre: () => phase === "show"
      ? `<div class="hint">${esc(t("p_digits_show"))}</div><div class="q big">${num}</div>`
      : `<div class="q sm">${esc(t("p_digits_ask"))}</div>`
  });
}


// «Вікна хмарочоса»: запам'ятай, у яких вікнах горіло жовте світло
function mkTower(s) {
  const L = s.lvl, cols = [3, 3, 4, 4, 5][L - 1], rows = [4, 5, 5, 6, 7][L - 1], k = 2 + L;
  const lit = new Set(sample(Array.from({length: cols * rows}, (_, i) => i), k));
  const found = new Set();
  let phase = "show";
  return {
    autoClock: false,
    isReady: () => phase === "play",
    keys: () => [...lit],
    init(api) { api.later(() => { phase = "play"; api.startClock(); api.draw(); }, 1200 + 450 * k); },
    render() {
      const hint = phase === "show" ? t("p_tower_show") : t("p_tower_play", {n: found.size, k});
      const cells = Array.from({length: cols * rows}, (_, i) => {
        let cls = "";
        if (phase === "show") cls = lit.has(i) ? "lit" : "";
        else if (found.has(i)) cls = "lit";
        else if (S.mark && S.mark.bad === i) cls = "bad";
        else if (S.locked && lit.has(i)) cls = "miss";   // показати пропущені вікна
        return {label: "&nbsp;", v: i, cls};
      });
      return `<div class="hint">${esc(hint)}</div><div class="tower"><div class="antenna"></div>` +
        gridHtml(cols, cells, "win") + `<div class="door"></div></div>`;
    },
    tap(v, api) {
      if (phase !== "play") return;
      const i = Number(v);
      if (found.has(i)) return;
      if (lit.has(i)) {
        found.add(i);
        if (found.size >= k) api.finish(true); else { Snd.sfx("tick"); api.draw(); }
      } else { S.mark = {bad: i}; api.finish(false); }
    }
  };
}

/* ---------- ЛОГІКА ---------- */
function numSeq(level) {
  const kinds = ["arith", "geo"];
  if (level >= 1) kinds.push("square", "grow");
  if (level >= 2) kinds.push("fib", "alt");
  const kind = pick(kinds);
  let seq;
  if (kind === "arith") { const d = pick([2, 3, 4, 5, 6, 7, -2, -3]), a = d > 0 ? rnd(1, 20) : rnd(20, 40); seq = [0, 1, 2, 3, 4, 5].map(i => a + d * i); }
  else if (kind === "geo") { const a = rnd(1, 4), r = pick([2, 3]); seq = [0, 1, 2, 3, 4].map(i => a * Math.pow(r, i)); }
  else if (kind === "square") { const n = rnd(1, 8); seq = [0, 1, 2, 3, 4].map(i => (n + i) * (n + i)); }
  else if (kind === "grow") { const st = rnd(1, 3); seq = [rnd(1, 10)]; for (let i = 0; i < 5; i++) seq.push(seq[seq.length - 1] + st + i); }
  else if (kind === "fib") { seq = [rnd(1, 5), rnd(1, 5)]; while (seq.length < 7) seq.push(seq[seq.length - 1] + seq[seq.length - 2]); }
  else { const a = rnd(1, 9), b = rnd(20, 40), d1 = rnd(1, 4), d2 = rnd(-4, -1); seq = [a, b, a + d1, b + d2, a + 2 * d1, b + 2 * d2]; }
  return [seq.slice(0, -1), seq[seq.length - 1]];
}
function mkLogic(s) {
  if (s.round % 3 === 0) {
    const n = rnd(2, 4), cycle = sample(SHAPES, n), shown = 2 * n + rnd(1, n - 1);
    const seq = Array.from({length: shown}, (_, i) => cycle[i % n]);
    const ans = cycle[shown % n];
    const options = shuffle(sample(SHAPES.filter(x => x !== ans), 3).concat([ans]));
    return optionsRound({text: `${esc(t("logic_shape"))}<br>${seq.join(" ")} ❓`, options, answer: options.indexOf(ans), cols: 2, small: true});
  }
  const [shown, ans] = numSeq(Math.min(s.lvl - 1, 2));
  const options = numOptions(ans, 6);
  return optionsRound({text: `${esc(t("logic_seq"))}<br>${shown.join(", ")}, ?`, options: options.map(String), answer: options.indexOf(ans), cols: 2, small: true});
}

function mkOdd() {
  const gi = rnd(0, GROUPS.length - 1);
  let gj; do { gj = rnd(0, GROUPS.length - 1); } while (gj === gi);
  const odd = pick(GROUPS[gj]), options = shuffle(sample(GROUPS[gi], 3).concat([odd]));
  return optionsRound({text: esc(t("p_odd")), options, answer: options.indexOf(odd), cols: 2, small: true});
}

function mkMultiples(s) {
  const pool = s.lvl <= 1 ? [2, 5, 10] : s.lvl === 2 ? [2, 3, 4, 5] : s.lvl === 3 ? [3, 4, 5, 6, 7] : [4, 6, 7, 8, 9];
  const n = pick(pool), ans = n * rnd(2, 5 + 2 * s.lvl), set = new Set([ans]);
  let guard = 0;
  while (set.size < 4 && guard++ < 500) { const x = rnd(5, 20 + 10 * s.lvl); if (x % n !== 0) set.add(x); }
  while (set.size < 4) set.add(ans + set.size);   // запасний варіант
  const options = shuffle([...set]);
  return optionsRound({text: esc(t("p_multiples", {n})), options: options.map(String), answer: options.indexOf(ans), cols: 2, small: true});
}

function mkExtreme(s) {
  const set = new Set(), max = 30 + 25 * s.lvl;
  while (set.size < 4) set.add(rnd(5, max));
  const nums = shuffle([...set]), isMax = rng() < 0.5;
  const target = isMax ? Math.max(...nums) : Math.min(...nums);
  return optionsRound({text: esc(t(isMax ? "p_max" : "p_min")), options: nums.map(String), answer: nums.indexOf(target), cols: 2, small: true});
}

/* ---------- «ПАВУТИНА»: знайди шляхи павука до виходу ---------- */
function spiderPaths(cols, rows, rungs, startC, exitC) {
  const id = (c, r) => r * cols + c, out = [];
  const nb = (c, r) => {
    const n = [];
    if (r < rows - 1) n.push([c, r + 1]);
    if (c > 0 && rungs.has((c - 1) + "," + r)) n.push([c - 1, r]);
    if (c < cols - 1 && rungs.has(c + "," + r)) n.push([c + 1, r]);
    return n;
  };
  (function dfs(c, r, path, seen) {
    if (out.length > 200) return;
    if (r === rows - 1) { if (c === exitC) out.push(path.slice()); return; }
    for (const [nc, nr] of nb(c, r)) {
      const k = id(nc, nr);
      if (seen.has(k)) continue;
      seen.add(k); path.push(k);
      dfs(nc, nr, path, seen);
      path.pop(); seen.delete(k);
    }
  })(startC, 0, [id(startC, 0)], new Set([id(startC, 0)]));
  return {paths: out, nb};
}

function mkSpider(s) {
  const L = s.lvl, cols = [3, 3, 4, 4, 5][L - 1], rows = [5, 6, 6, 7, 8][L - 1];
  const want = [[2, 3], [3, 4], [4, 6], [5, 8], [6, 10]][L - 1], startC = Math.floor(cols / 2);
  let best = null;
  for (let a = 0; a < 80; a++) {
    const rungs = new Set(), nr = rnd(L + 2, L + 3 + cols);
    for (let i = 0; i < nr; i++) rungs.add(rnd(0, cols - 2) + "," + rnd(1, rows - 2));
    const exitC = rnd(0, cols - 1), res = spiderPaths(cols, rows, rungs, startC, exitC);
    if (!res.paths.length) continue;
    const dist = Math.abs(res.paths.length - (want[0] + want[1]) / 2);
    if (!best || dist < best.dist) best = {rungs, exitC, res, dist};
    if (res.paths.length >= want[0] && res.paths.length <= want[1]) break;
  }
  if (!best) {   // запасний варіант: пряма драбина
    const rungs = new Set(["0,1"]), res = spiderPaths(cols, rows, rungs, startC, startC);
    best = {rungs, exitC: startC, res, dist: 0};
  }
  const {rungs, exitC} = best, paths = best.res.paths, nbf = best.res.nb, total = paths.length;
  const start = startC, X = c => 30 + c * 62, Y = r => 34 + r * 44;
  const W = (cols - 1) * 62 + 60, H = (rows - 1) * 44 + 74;
  const COLS_P = ["#ff9a3d", "#4d8dff", "#b56bff", "#ffd33d", "#ff6b81", "#3ddc84", "#5ad1ff", "#ff7ad9", "#c9f56b", "#f5a3a3"];
  let path = [start], found = [], flash = "";
  const foundSet = new Set();
  const pos = n => [X(n % cols), Y(Math.floor(n / cols))];
  const line = (arr, color, w, op) => `<polyline points="${arr.map(n => pos(n).join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="${w}" stroke-opacity="${op}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return {
    autoClock: true,
    isReady: () => true,
    keys: () => [].concat(...paths.map(p => p.slice(1))),
    frac: () => found.length / total,
    info: () => ({f: found.length, n: total}),
    init(api) {
      const id = setInterval(() => {
        const el = $("clk");
        if (el && S && S.cur && S.cur.running) el.textContent = "⏱ " + Math.max(0, LIMITS.spider - (performance.now() - S.t0) / 1000).toFixed(0);
      }, 250);
      S.timers.push(id);
    },
    render() {
      let svg = `<svg viewBox="0 0 ${W} ${H}" role="img">`;
      svg += `<line x1="${X(start)}" y1="0" x2="${X(start)}" y2="${Y(0)}" stroke="#cfd6ff" stroke-width="2"/>`;
      for (let c = 0; c < cols; c++) svg += `<line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(rows - 1)}" stroke="#7a86c9" stroke-width="3" stroke-linecap="round"/>`;
      rungs.forEach(k => { const [c, r] = k.split(",").map(Number); svg += `<line x1="${X(c)}" y1="${Y(r)}" x2="${X(c + 1)}" y2="${Y(r)}" stroke="#7a86c9" stroke-width="3" stroke-linecap="round"/>`; });
      found.forEach((p, i) => { svg += line(p, COLS_P[i % COLS_P.length], 6, 0.6); });
      if (path.length > 1) svg += line(path, "#7cf29a", 6, 1);
      const end = path[path.length - 1], endC = end % cols, endR = Math.floor(end / cols);
      const nexts = new Set(nbf(endC, endR).map(([c, r]) => r * cols + c));
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const n = r * cols + c, hit = nexts.has(n) && !path.includes(n);
        const isExit = r === rows - 1 && c === exitC;
        svg += `<g data-act="tap" data-v="${n}" style="cursor:pointer"><circle cx="${X(c)}" cy="${Y(r)}" r="17" fill="transparent"/>` +
          `<circle cx="${X(c)}" cy="${Y(r)}" r="${hit ? 9 : 6}" fill="${path.includes(n) ? "#7cf29a" : "#cfd6ff"}" ${hit ? 'stroke="#ffd33d" stroke-width="3"' : ""}/></g>`;
        if (isExit) svg += `<text x="${X(c)}" y="${Y(r) + 30}" font-size="22" text-anchor="middle">🚪</text>`;
      }
      svg += `<text x="${pos(end)[0]}" y="${pos(end)[1] + 7}" font-size="24" text-anchor="middle" style="pointer-events:none">🕷️</text></svg>`;
      return `<div class="hint">${esc(t("p_spider", {f: found.length, n: total}))}</div><div class="clock" id="clk">⏱ ${LIMITS.spider}</div>` +
        `<div class="web">${svg}</div><div class="fb">${esc(flash)}</div>` +
        `<button class="btn" data-act="tap" data-v="done">${esc(t("btn_done"))}</button>`;
    },
    tap(v, api) {
      if (v === "done") { api.finish(false); return; }
      flash = "";
      const id = Number(v), end = path[path.length - 1];
      if (id === end && path.length > 1) { path.pop(); api.draw(); return; }   // крок назад
      const eC = end % cols, eR = Math.floor(end / cols);
      const ok = nbf(eC, eR).some(([c, r]) => r * cols + c === id) && !path.includes(id);
      if (!ok) return;
      path.push(id);
      if (id === exitC + (rows - 1) * cols) {
        const key = path.join("-");
        if (!foundSet.has(key)) { foundSet.add(key); found.push(path.slice()); Snd.sfx("ok"); }
        else { flash = t("spider_dup"); Snd.sfx("bad"); }
        path = [start];
        if (found.length >= total) { api.finish(true); return; }
      } else Snd.sfx("tick");
      api.draw();
    }
  };
}

/* ---------- «СУЗІР'Я»: порахуй зірки ---------- */
function starPoints(cx, cy, r) {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p.push((cx + rr * Math.cos(a)).toFixed(1) + "," + (cy + rr * Math.sin(a)).toFixed(1)); }
  return p.join(" ");
}
function mkStars(s) {
  const L = s.lvl, rg = [[3, 6], [5, 9], [7, 12], [9, 15], [11, 18]][L - 1], N = rnd(rg[0], rg[1]);
  const scattered = L >= 3 && rng() < 0.5;
  let pts = [], outline = false;
  if (scattered) {
    let guard = 0;
    while (pts.length < N && guard++ < 4000) {
      const p = [rnd(24, 176), rnd(24, 176)];
      if (pts.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) >= 28)) pts.push(p);
    }
    while (pts.length < N) pts.push([rnd(24, 176), rnd(24, 176)]);   // запасний варіант (дуже малоймовірно)
  } else {
    outline = true;
    const center = N >= 6 && rng() < 0.35, M = center ? N - 1 : N, k = Math.min(pick([3, 4, 5, 6]), M), rot = rng() * Math.PI * 2;
    const v = Array.from({length: k}, (_, i) => [100 + 72 * Math.cos(rot + i * 2 * Math.PI / k), 100 + 72 * Math.sin(rot + i * 2 * Math.PI / k)]);
    for (let i = 0; i < M; i++) {
      const f = i / M * k, e = Math.floor(f), tt = f - e, a = v[e % k], b = v[(e + 1) % k];
      pts.push([a[0] + (b[0] - a[0]) * tt, a[1] + (b[1] - a[1]) * tt]);
    }
    if (center) pts.push([100, 100]);
  }
  const spin = [0, 0, 26, 15, 9][L - 1], drift = L >= 4;
  const drifts = pts.map(() => ({dx: rnd(-9, 9), dy: rnd(-9, 9), d: (2 + rng() * 2.5).toFixed(1), de: (-rng() * 3).toFixed(1)}));
  const options = numOptions(N, 3);
  return optionsRound({
    options: options.map(String), answer: options.indexOf(N), cols: 4,
    pre: () => {
      let svg = `<svg viewBox="0 0 200 200" role="img"><g class="${spin ? "spin" : ""}" style="${spin ? `animation-duration:${spin}s;transform-origin:100px 100px` : ""}">`;
      if (outline) svg += `<polygon points="${pts.map(p => p.map(x => x.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="#6b78c4" stroke-opacity=".5" stroke-width="1.5"/>`;
      pts.forEach((p, i) => {
        const dr = drifts[i];
        svg += `<polygon points="${starPoints(p[0], p[1], 9)}" fill="#ffe27a" ` +
          (drift ? `class="drift" style="--dx:${dr.dx}px;--dy:${dr.dy}px;animation-duration:${dr.d}s;animation-delay:${dr.de}s"` : "") + `/>`;
      });
      return `<div class="q sm">${esc(t("p_stars"))}</div><div class="sky">${svg}</g></svg></div>`;
    }
  });
}

/* ---------- УВАГА ---------- */
function mkStroop(s) {
  const word = pick(COLORS);
  let ink = pick(COLORS);
  if (s.lvl >= 2) { while (ink === word) ink = pick(COLORS); }
  const opts = shuffle(sample(COLORS.filter(c => c !== ink), 3).concat([ink]));
  return optionsRound({
    text: `${esc(t("p_stroop"))}<br><span style="color:${ink[2]};font-size:44px">${esc(t("color_" + word[1]).toUpperCase())}</span>`,
    options: opts.map(c => c[0]), answer: opts.indexOf(ink), cols: 2, small: true
  });
}

function mkDiff(s) {
  const n = s.lvl <= 2 ? 3 : s.lvl <= 4 ? 4 : 5;
  const pair = pick([["😀", "😃"], ["🍎", "🍅"], ["🌕", "🌖"], ["🔴", "🟠"], ["🐶", "🐺"], ["🕐", "🕑"], ["🙂", "🙃"]]);
  const flip = rng() < 0.5, base = flip ? pair[1] : pair[0], other = flip ? pair[0] : pair[1];
  const idx = rnd(0, n * n - 1);
  return {
    autoClock: true,
    isReady: () => true,
    keys: () => [idx],
    render() {
      const cells = Array.from({length: n * n}, (_, i) => {
        let cls = "";
        if (S.mark) { if (i === idx) cls = "found"; else if (i === S.mark.bad) cls = "bad"; }
        return {label: i === idx ? other : base, cls, v: i, style: `font-size:${n >= 5 ? 24 : n === 4 ? 30 : 38}px`};
      });
      return `<div class="hint">${esc(t("p_diff"))}</div>` + gridHtml(n, cells);
    },
    tap(v, api) { const i = Number(v); if (i !== idx) S.mark = {bad: i}; else S.mark = {}; api.finish(i === idx); }
  };
}

function mkCount(s) {
  const types = sample(ALL_EMO, 3), target = types[0];
  const c = rnd(3, 5 + s.lvl), total = 8 + 2 * s.lvl;
  const items = Array.from({length: c}, () => target);
  while (items.length < total) items.push(types[rnd(1, 2)]);
  shuffle(items);
  const options = numOptions(c, 3);
  return optionsRound({
    options: options.map(String), answer: options.indexOf(c), cols: 4,
    pre: () => `<div class="q sm">${esc(t("p_count", {target}))}</div><div class="emo">${items.join(" ")}</div>`
  });
}

function mkSchulte(s) {
  const k = Math.min(4 + s.lvl, 9);
  const cells = sample([0, 1, 2, 3, 4, 5, 6, 7, 8], k);
  const nums = shuffle(Array.from({length: k}, (_, i) => i + 1));
  const map = {}, inv = {};
  cells.forEach((c, i) => { map[c] = nums[i]; inv[nums[i]] = c; });
  let nxt = 1;
  const found = new Set();
  return {
    autoClock: true,
    isReady: () => true,
    keys: () => Array.from({length: k}, (_, i) => inv[i + 1]),
    render() {
      const cs = [];
      for (let i = 0; i < 9; i++) {
        if (map[i] === undefined) { cs.push({label: "▫️", v: i, cls: "dim"}); continue; }
        cs.push({label: found.has(i) ? "✔" : map[i], v: i, cls: found.has(i) ? "found" : (S.mark && S.mark.bad === i ? "bad" : "")});
      }
      return `<div class="hint">${esc(t("p_schulte", {k}))}</div>` + gridHtml(3, cs);
    },
    tap(v, api) {
      const i = Number(v);
      if (map[i] === undefined || found.has(i)) return;
      if (map[i] === nxt) {
        found.add(i); nxt++;
        if (nxt > k) api.finish(true); else { Snd.sfx("tick"); api.draw(); }
      } else { S.mark = {bad: i}; api.finish(false); }
    }
  };
}

/* ---------- РЕАКЦІЯ ---------- */
function mkReflex() {
  const kind = pick(["color", "dir", "find"]);
  if (kind === "color") {
    const opts = sample(COLORS, 4), c = pick(opts);
    return optionsRound({text: t("reflex_color", {name: "<b>" + esc(t("color_" + c[1])) + "</b>"}), options: opts.map(o => o[0]), answer: opts.indexOf(c), cols: 2, small: true, html: true});
  }
  if (kind === "dir") {
    const opts = sample(DIRS, 4), d = pick(opts);
    return optionsRound({text: t("reflex_dir", {name: "<b>" + esc(t("dir_" + d[1])) + "</b>"}), options: opts.map(o => o[0]), answer: opts.indexOf(d), cols: 2, small: true, html: true});
  }
  const labels = sample(OBJECTS, 6), ans = pick(labels);
  return optionsRound({text: esc(t("reflex_find", {target: ans})), options: labels, answer: labels.indexOf(ans), cols: 3, small: true});
}

function mkTarget() {
  let phase = "wait", pos = -1;
  return {
    autoClock: false,
    isReady: () => phase === "go",
    keys: () => [pos],
    init(api) {
      api.later(() => { phase = "go"; pos = rnd(0, 8); api.startClock(); api.draw(); }, rnd(900, 2400));
    },
    render() {
      const cells = Array.from({length: 9}, (_, i) => ({
        label: phase === "go" && i === pos ? "🎯" : "⬜", v: i,
        cls: S.mark && S.mark.bad === i ? "bad" : (phase === "go" && i === pos && S.locked ? "found" : "")
      }));
      return `<div class="hint">${esc(t(phase === "go" ? "p_target_go" : "p_target_wait"))}</div>` + gridHtml(3, cells);
    },
    tap(v, api) {
      const i = Number(v);
      if (phase === "wait") { S.mark = {bad: i}; api.finish(false, "early"); return; }
      if (i !== pos) S.mark = {bad: i};
      api.finish(i === pos);
    }
  };
}

function mkOpposite(s) {
  const [em, name] = pick([["⬅️", "left"], ["➡️", "right"]]);
  const same = s.lvl < 2 ? true : rng() < 0.5;
  const order = ["left", "right"], opts = ["⬅️", "➡️"];
  const ansName = same ? name : (name === "left" ? "right" : "left");
  return optionsRound({
    text: `<div class="q big">${em}</div><div class="hint">${esc(t(same ? "p_same" : "p_opp"))}</div>`,
    options: opts, answer: order.indexOf(ansName), cols: 2
  });
}

const MAKERS = {
  math: mkMath, compare: mkCompare, missing: mkMissing, chain: mkChain,
  memory: mkMemory, simon: mkSimon, vanish: mkVanish, digits: mkDigits, tower: mkTower,
  logic: mkLogic, odd: mkOdd, multiples: mkMultiples, extreme: mkExtreme, spider: mkSpider,
  stroop: mkStroop, diff: mkDiff, count: mkCount, schulte: mkSchulte, stars: mkStars,
  reflex: mkReflex, target: mkTarget, opposite: mkOpposite
};
