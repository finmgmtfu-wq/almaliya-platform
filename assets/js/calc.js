// آلة حاسبة علمية مطابقة للآلة المعتمدة في الامتحان (ترتيب وألوان ووظائف نمط 82MS):
// شاشة سطرين (سطر نقطي للإدخال + سطر سباعي المقاطع 10+2 رقم)، MODE (COMP/SD، Deg/Rad/Gra، Fix/Sci/Norm)،
// SHIFT/ALPHA، STO/RCL للمتغيرات A–F,X,Y,M، الكسور a b/c و d/c، الدرجات °′″، hyp، Pol/Rec، nCr/nPr، ENG، DRG، Rnd، Ran#،
// الإحصاء SD (DT, S-SUM, S-VAR)، REPLAY والمؤشر، INS. محلّل خاص بلا eval (متوافق مع CSP).
const $ = (s, r = document) => r.querySelector(s);

// ===================== الحالة =====================
const S = {
  on: true, buf: [], cur: 0, ins: false, shift: false, alpha: false, hyp: false, sto: false, rcl: false,
  mode: 'COMP', ang: 'D', fmt: { t: 'Norm', n: 1 }, ans: 0, vars: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 },
  hist: [], hi: -1, res: null,          // res: {v, view:'dec'|'frac'|'dfrac'|'dms'|'eng', e: إزاحة ENG, txt}
  err: null, menu: null, stat: [],      // menu: {top, bot, pick(n)}
  editing: true,
};
// ===================== المفاتيح =====================
// كل مفتاح: [النص, SHIFT, ALPHA, الإجراء العادي, إجراء SHIFT, حرف ALPHA]
const T = (d, k, v) => ({ d, k, v: v ?? d });
const KEYS = {
  inv: ['x⁻¹', 'x!', '', () => ins(T('⁻¹', 'post')), () => ins(T('!', 'post'))],
  ncr: ['nCr', 'nPr', '', () => ins(T('C', 'bin', 'C')), () => ins(T('P', 'bin', 'P'))],
  pol: ['Pol(', 'Rec(', ':', () => ins(T('Pol(', 'fn2', 'pol')), () => ins(T('Rec(', 'fn2', 'rec')), ':'],
  cube: ['x³', '∛', '', () => ins(T('³', 'post')), () => ins(T('∛(', 'fn', 'cbrt'))],
  frac: ['a b/c', 'd/c', '', () => fracKey(false), () => fracKey(true)],
  sqrt: ['√', '', '', () => ins(T('√(', 'fn', 'sqrt'))],
  sq: ['x²', '', '', () => ins(T('²', 'post'))],
  pow: ['^', 'x√', '', () => ins(T('^(', 'pow')), () => ins(T('x√(', 'root'))],
  log: ['log', '10ˣ', '', () => ins(T('log(', 'fn', 'log')), () => ins(T('10^(', 'fn', 'p10'))],
  ln: ['ln', 'eˣ', 'e', () => ins(T('ln(', 'fn', 'ln')), () => ins(T('e^(', 'fn', 'exp')), 'e'],
  neg: ['(−)', '', 'A', () => ins(T('-', 'neg')), null, 'A'],
  dms: ['°′″', '←', 'B', () => dmsKey(false), () => dmsKey(true), 'B'],
  hyp: ['hyp', '', 'C', () => { S.hyp = true; draw(); }, null, 'C'],
  sin: ['sin', 'sin⁻¹', 'D', () => trig('sin', false), () => trig('sin', true), 'D'],
  cos: ['cos', 'cos⁻¹', 'E', () => trig('cos', false), () => trig('cos', true), 'E'],
  tan: ['tan', 'tan⁻¹', 'F', () => trig('tan', false), () => trig('tan', true), 'F'],
  rcl: ['RCL', 'STO', '', () => { S.rcl = true; draw(); }, () => { S.sto = true; draw(); }],
  eng: ['ENG', '←', '', () => engKey(1), () => engKey(-1)],
  lp: ['(', '', '', () => ins(T('(', 'lp'))],
  rp: [')', '', 'X', () => ins(T(')', 'rp')), null, 'X'],
  comma: [',', ';', 'Y', () => ins(T(',', 'comma')), null, 'Y'],
  mp: ['M+', 'M−', 'M', () => mPlus(1), () => mPlus(-1), 'M'],
  del: ['DEL', 'INS', '', () => del(), () => { S.ins = !S.ins; draw(); }],
  ac: ['AC', 'OFF', '', () => ac(), () => { S.on = false; draw(); }],
  mul: ['×', '', '', () => ins(T('×', 'op', '*'))], div: ['÷', '', '', () => ins(T('÷', 'op', '/'))],
  plus: ['+', '', '', () => ins(T('+', 'op', '+'))], minus: ['−', '', '', () => ins(T('-', 'op', '-'))],
  d0: ['0', 'Rnd', '', () => dig('0'), () => rnd()], d1: ['1', 'S-SUM', '', () => dig('1'), () => sMenu('sum')],
  d2: ['2', 'S-VAR', '', () => dig('2'), () => sMenu('var')],
  dot: ['.', 'Ran#', '', () => dig('.'), () => ins(T('Ran#', 'const', 'rand'))],
  exp: ['EXP', 'π', '', () => ins(T('E', 'E')), () => ins(T('π', 'const', 'pi'))],
  ans: ['Ans', 'DRG▸', '', () => ins(T('Ans', 'const', 'ans')), () => drgMenu()],
  eq: ['=', '%', '', () => equals(), () => percent()],
};
for (const d of '3456789') KEYS['d' + d] = [d, '', '', () => dig(d)];
// في وضع SD: M+ = DT و SHIFT M+ = CL
const SDKEYS = { mp: [() => dt(), () => { S.stat.pop(); show(S.stat.length, 'n='); }] };

// ===================== الإدخال والتحرير =====================
function startNew(keepAns) {
  S.buf = keepAns ? [T('Ans', 'const', 'ans')] : []; S.cur = S.buf.length; S.res = null; S.editing = true;
}
function ins(t) {
  if (S.err) return;
  if (S.res && !S.editing) startNew(['op', 'post', 'bin', 'pow', 'root'].includes(t.k));
  if (S.buf.length >= 99) return;
  if (S.cur < S.buf.length && !S.ins) S.buf[S.cur] = t; else S.buf.splice(S.cur, 0, t);
  S.cur++; S.res = null; draw();
}
const dig = (c) => ins(T(c, 'n', c));
function trig(f, inv) {
  const h = S.hyp; S.hyp = false;
  const name = (inv ? 'a' : '') + f + (h ? 'h' : '');
  ins(T(`${f}${h ? 'h' : ''}${inv ? '⁻¹' : ''}(`, 'fn', name));
}
function del() {
  if (S.err) { S.err = null; S.editing = true; draw(); return; }
  if (S.res && !S.editing) { S.buf = [...(S.hist[0] || [])]; S.cur = S.buf.length; S.res = null; S.editing = true; draw(); return; }
  if (S.cur < S.buf.length) S.buf.splice(S.cur, 1); else if (S.cur > 0) { S.buf.splice(S.cur - 1, 1); S.cur--; }
  draw();
}
function ac() { modePage = 0; S.on = true; S.buf = []; S.cur = 0; S.res = null; S.err = null; S.menu = null; S.sto = S.rcl = S.hyp = S.alpha = false; S.editing = true; S.hi = -1; draw(); }
function move(d) {
  if (S.menu) return;
  if (S.err) { S.err = null; S.editing = true; draw(); return; }
  if (S.res && !S.editing) { S.buf = [...(S.hist[0] || S.buf)]; S.res = null; S.editing = true; S.cur = d < 0 ? S.buf.length : 0; draw(); return; }
  S.cur = Math.max(0, Math.min(S.buf.length, S.cur + d)); draw();
}
function replay(d) {
  if (S.menu || !S.hist.length) return;
  S.hi = Math.max(0, Math.min(S.hist.length - 1, S.hi + (d < 0 ? 1 : -1)));
  const h = S.hist[S.hi]; S.buf = [...h.buf]; S.cur = S.buf.length; S.err = null;
  S.res = { v: h.v, view: 'dec' }; S.editing = false; draw();
}

// ===================== المحلّل =====================
const fact = (n) => { let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; };
const toRad = (x) => S.ang === 'D' ? x * Math.PI / 180 : S.ang === 'G' ? x * Math.PI / 200 : x;
const fromRad = (x) => S.ang === 'D' ? x * 180 / Math.PI : S.ang === 'G' ? x * 200 / Math.PI : x;
const clean = (x) => Math.abs(x) < 1e-12 ? 0 : x;
function tokenize(buf) {
  const t = []; let frac = false, dms = false;
  for (let i = 0; i < buf.length; i++) {
    const p = buf[i];
    if (p.k === 'n') {
      let s = ''; while (i < buf.length && buf[i].k === 'n') s += buf[i++].v; i--;
      if ((s.match(/\./g) || []).length > 1 || s === '.') throw 'Syntax ERROR';
      t.push({ k: 'num', v: parseFloat(s) });
    } else { if (p.k === 'frac') frac = true; if (p.k === 'dms') dms = true; t.push(p); }
  }
  // دمج الكسور: a┘b أو a┘b┘c
  for (let i = 0; i < t.length; i++) if (t[i].k === 'frac') {
    const a = t[i - 1], b = t[i + 1];
    if (a?.k !== 'num' || b?.k !== 'num') throw 'Syntax ERROR';
    let v;
    if (t[i + 2]?.k === 'frac') { const c = t[i + 3]; if (c?.k !== 'num' || c.v === 0) throw 'Math ERROR'; v = a.v + b.v / c.v; t.splice(i - 1, 5, { k: 'num', v, fr: true }); }
    else { if (b.v === 0) throw 'Math ERROR'; v = a.v / b.v; t.splice(i - 1, 3, { k: 'num', v, fr: true }); }
    i = Math.max(-1, i - 2);
  }
  // دمج الدرجات: a°b°c°
  for (let i = 0; i < t.length; i++) if (t[i].k === 'num' && t[i + 1]?.k === 'dms') {
    let v = t[i].v, n = 1, j = i + 2;
    while (n < 3 && t[j]?.k === 'num' && t[j + 1]?.k === 'dms') { v += t[j].v / Math.pow(60, n); n++; j += 2; }
    t.splice(i, j - i, { k: 'num', v });
  }
  return { t, frac, dms };
}
function evaluate(buf) {
  const { t, frac } = tokenize(buf); let i = 0, stats = null;
  const peek = () => t[i], next = () => t[i++];
  const isMinus = (x) => x && (x.k === 'neg' || (x.k === 'op' && x.v === '-'));
  const startsPrimary = (x) => x && ['num', 'const', 'var', 'fn', 'fn2', 'lp', 'root'].includes(x.k);
  function expr() { let v = term(); while (peek()?.k === 'op' && (peek().v === '+' || peek().v === '-')) { const o = next().v, r = term(); v = o === '+' ? v + r : v - r; } return v; }
  function term() {
    let v = comb();
    for (;;) {
      const x = peek();
      if (x?.k === 'op' && (x.v === '*' || x.v === '/')) { next(); const r = comb(); if (x.v === '/' && r === 0) throw 'Math ERROR'; v = x.v === '*' ? v * r : v / r; }
      else if (startsPrimary(x)) v = v * comb(); else break;
    }
    return v;
  }
  function comb() {
    let v = unary();
    while (peek()?.k === 'bin') {
      const o = next().v, r = unary();
      if (!Number.isInteger(v) || !Number.isInteger(r) || v < 0 || r < 0 || r > v || v >= 1e10) throw 'Math ERROR';
      let p = 1; for (let k = 0; k < r; k++) p *= (v - k); v = o === 'P' ? p : Math.round(p / fact(r));
    }
    return v;
  }
  function unary() { if (isMinus(peek())) { next(); return -unary(); } if (peek()?.k === 'op' && peek().v === '+') { next(); return unary(); } return power(); }
  function power() {
    let v = postfix();
    for (;;) {
      if (peek()?.k === 'pow') { next(); const r = expr(); if (peek()?.k === 'rp') next(); if (v < 0 && !Number.isInteger(r)) throw 'Math ERROR'; v = Math.pow(v, r); }
      else if (peek()?.k === 'root') { next(); const r = expr(); if (peek()?.k === 'rp') next(); if (v === 0) throw 'Math ERROR'; v = r < 0 && Math.abs(v % 2) === 1 ? -Math.pow(-r, 1 / v) : Math.pow(r, 1 / v); }
      else if (peek()?.k === 'E') { next(); let s = 1; if (isMinus(peek())) { next(); s = -1; } const x = next(); if (x?.k !== 'num') throw 'Syntax ERROR'; v = v * Math.pow(10, s * x.v); }
      else break;
    }
    return v;
  }
  function postfix() {
    let v = primary();
    while (peek()?.k === 'post' || peek()?.k === 'drg') {
      const x = next();
      if (x.k === 'drg') { v = x.v === 'D' ? fromRad(v * Math.PI / 180) : x.v === 'G' ? fromRad(v * Math.PI / 200) : fromRad(v); continue; }
      const o = x.v;
      if (o === '²') v = v * v; else if (o === '³') v = v * v * v;
      else if (o === '⁻¹') { if (v === 0) throw 'Math ERROR'; v = 1 / v; }
      else if (o === '!') { if (!Number.isInteger(v) || v < 0 || v > 69) throw 'Math ERROR'; v = fact(v); }
    }
    return v;
  }
  function primary() {
    const x = next();
    if (!x) throw 'Syntax ERROR';
    if (x.k === 'num') return x.v;
    if (x.k === 'const') return x.v === 'pi' ? Math.PI : x.v === 'e' ? Math.E : x.v === 'ans' ? S.ans : x.v === 'rand' ? Math.floor(Math.random() * 1000) / 1000 : statVal(x.v);
    if (x.k === 'var') return S.vars[x.v];
    if (x.k === 'lp') { const v = expr(); if (peek()?.k === 'rp') next(); return v; }
    if (x.k === 'fn') { const a = expr(); if (peek()?.k === 'rp') next(); return fn(x.v, a); }
    if (x.k === 'fn2') {
      const a = expr(); if (next()?.k !== 'comma') throw 'Syntax ERROR'; const b = expr(); if (peek()?.k === 'rp') next();
      if (x.v === 'pol') { const r = Math.hypot(a, b), th = fromRad(Math.atan2(b, a)); S.vars.E = r; S.vars.F = th; return r; }
      const xx = a * Math.cos(toRad(b)), yy = a * Math.sin(toRad(b)); S.vars.E = clean(xx); S.vars.F = clean(yy); return clean(xx);
    }
    if (x.k === 'E') { i--; return 1; }
    throw 'Syntax ERROR';
  }
  // عبارات متعددة مفصولة بـ «:» — تُحسب الأخيرة
  let v;
  for (;;) { v = expr(); if (peek()?.k === 'colon') { next(); continue; } break; }
  if (i < t.length) throw 'Syntax ERROR';
  if (!Number.isFinite(v) || Math.abs(v) >= 1e100) throw 'Math ERROR';
  return { v, frac };
}
function fn(f, a) {
  switch (f) {
    case 'sqrt': if (a < 0) throw 'Math ERROR'; return Math.sqrt(a);
    case 'cbrt': return Math.cbrt(a);
    case 'log': if (a <= 0) throw 'Math ERROR'; return Math.log10(a);
    case 'ln': if (a <= 0) throw 'Math ERROR'; return Math.log(a);
    case 'p10': return Math.pow(10, a);
    case 'exp': return Math.exp(a);
    case 'sin': return clean(Math.sin(toRad(a)));
    case 'cos': return clean(Math.cos(toRad(a)));
    case 'tan': if (Math.abs(Math.cos(toRad(a))) < 1e-12) throw 'Math ERROR'; return clean(Math.tan(toRad(a)));
    case 'asin': if (Math.abs(a) > 1) throw 'Math ERROR'; return fromRad(Math.asin(a));
    case 'acos': if (Math.abs(a) > 1) throw 'Math ERROR'; return fromRad(Math.acos(a));
    case 'atan': return fromRad(Math.atan(a));
    case 'sinh': return Math.sinh(a); case 'cosh': return Math.cosh(a); case 'tanh': return Math.tanh(a);
    case 'asinh': return Math.asinh(a); case 'acosh': if (a < 1) throw 'Math ERROR'; return Math.acosh(a);
    case 'atanh': if (Math.abs(a) >= 1) throw 'Math ERROR'; return Math.atanh(a);
  }
  throw 'Syntax ERROR';
}
function statVal(k) {
  const d = S.stat, n = d.length, sx = d.reduce((a, b) => a + b, 0), sx2 = d.reduce((a, b) => a + b * b, 0);
  if (k === 'n') return n; if (k === 'sx') return sx; if (k === 'sx2') return sx2;
  if (!n) throw 'Math ERROR';
  const m = sx / n;
  if (k === 'mean') return m;
  const ss = d.reduce((a, b) => a + (b - m) ** 2, 0);
  if (k === 'sn') return Math.sqrt(ss / n);
  if (n < 2) throw 'Math ERROR'; return Math.sqrt(ss / (n - 1));
}

// ===================== الحساب والنتيجة =====================
function equals() {
  if (S.menu || !S.buf.length) return;
  try {
    const { v, frac } = evaluate(S.buf);
    S.ans = v; S.hist.unshift({ buf: [...S.buf], v }); S.hist.length = Math.min(S.hist.length, 20); S.hi = -1;
    S.res = { v, view: frac && toFrac(v) ? 'frac' : 'dec', e: 0 }; S.editing = false;
    if (S.sto) { S.sto = false; }
  } catch (e) { S.err = typeof e === 'string' ? e : 'Syntax ERROR'; }
  draw();
}
function percent() {   // A×B% ، A÷B% ، A+B% ، A−B%
  if (!S.buf.length) return;
  try {
    let depth = 0, at = -1;
    for (let j = S.buf.length - 1; j >= 0; j--) {
      const k = S.buf[j].k;
      if (k === 'rp') depth++; else if (['lp', 'fn', 'fn2', 'pow', 'root'].includes(k)) depth--;
      else if (k === 'op' && depth === 0 && j > 0) { at = j; break; }
    }
    let v;
    if (at < 0) v = evaluate(S.buf).v / 100;
    else {
      const A = evaluate(S.buf.slice(0, at)).v, B = evaluate(S.buf.slice(at + 1)).v, o = S.buf[at].v;
      if (o === '*') v = A * B / 100; else if (o === '/') { if (B === 0) throw 'Math ERROR'; v = A / B * 100; }
      else if (o === '+') v = A + A * B / 100; else v = A - A * B / 100;
    }
    if (!Number.isFinite(v)) throw 'Math ERROR';
    S.ans = v; S.hist.unshift({ buf: [...S.buf, T('%', 'post')], v }); S.res = { v, view: 'dec', e: 0 }; S.editing = false;
  } catch (e) { S.err = typeof e === 'string' ? e : 'Syntax ERROR'; }
  draw();
}
function mPlus(s) {
  try {
    let v = S.ans;
    if (S.buf.length && (S.editing || !S.res)) { v = evaluate(S.buf).v; S.ans = v; S.hist.unshift({ buf: [...S.buf], v }); }
    S.vars.M += s * v; S.res = { v, view: 'dec', e: 0 }; S.editing = false;
  } catch (e) { S.err = typeof e === 'string' ? e : 'Syntax ERROR'; }
  draw();
}
function dt() {
  try {
    const v = S.buf.length ? evaluate(S.buf).v : S.ans;
    S.stat.push(v); S.buf = []; S.cur = 0; show(S.stat.length, 'n=');
  } catch (e) { S.err = typeof e === 'string' ? e : 'Syntax ERROR'; draw(); }
}
function show(v, label) { S.res = { v, view: 'dec', e: 0, label }; S.editing = false; draw(); }
function rnd() {
  if (!S.res) return;
  const v = S.res.v, f = S.fmt;
  const r = f.t === 'Fix' ? +v.toFixed(f.n) : f.t === 'Sci' ? +v.toPrecision(f.n || 10) : +v.toPrecision(10);
  S.ans = r; S.res = { v: r, view: 'dec', e: 0 }; draw();
}
function fracKey(improper) {
  if (S.res && !S.editing) {
    const f = toFrac(S.res.v); if (!f) return;
    S.res.view = improper ? (S.res.view === 'dfrac' ? 'frac' : 'dfrac') : (S.res.view === 'dec' ? 'frac' : 'dec');
    draw(); return;
  }
  if (!improper) ins(T('┘', 'frac'));
}
function dmsKey(conv) {
  if (S.res && !S.editing) { S.res.view = conv || S.res.view !== 'dms' ? (S.res.view === 'dms' && conv ? 'dec' : 'dms') : 'dec'; draw(); return; }
  if (!conv) ins(T('°', 'dms'));
}
function engKey(dir) {   // ENG: الأس ينقص 3 ، SHIFT ←: الأس يزيد 3
  if (!S.res || S.editing || !S.res.v) return;
  if (S.res.view !== 'eng') { S.res.view = 'eng'; S.res.eo = 0; } else S.res.eo += dir > 0 ? -3 : 3;
  draw();
}
function toFrac(v) {
  if (!Number.isFinite(v)) return null;
  if (Number.isInteger(v)) return null;
  let h1 = 1, h2 = 0, k1 = 0, k2 = 1, b = v;
  for (let n = 0; n < 40; n++) {
    const a = Math.floor(b), h = a * h1 + h2, k = a * k1 + k2;
    if (Math.abs(v - h / k) < 1e-10 * Math.max(1, Math.abs(v))) {
      if (k > 9999 || String(Math.abs(h)).length + String(k).length > 9) return null;
      return [h, k];
    }
    h2 = h1; h1 = h; k2 = k1; k1 = k; b = 1 / (b - a);
  }
  return null;
}

// ===================== القوائم =====================
function menu(top, bot, pick) { S.menu = { top, bot, pick }; draw(); }
let modePage = 0;
function modeKey() {
  const pages = [
    ['COMP   SD   REG', '1    2    3', (n) => { if (n === 1) S.mode = 'COMP'; if (n === 2) { S.mode = 'SD'; S.stat = []; } return n <= 2; }],
    ['Deg   Rad   Gra', '1    2    3', (n) => { if (n >= 1 && n <= 3) { S.ang = 'DRG'[n - 1]; return true; } }],
    ['Fix   Sci   Norm', '1    2    3', (n) => { if (n === 1) { digitMenu('Fix 0~9?', (d) => { S.fmt = { t: 'Fix', n: d }; }); return 'keep'; } if (n === 2) { digitMenu('Sci 0~9?', (d) => { S.fmt = { t: 'Sci', n: d }; }); return 'keep'; } if (n === 3) { menu('Norm 1~2?', '', (d) => { if (d === 1 || d === 2) { S.fmt = { t: 'Norm', n: d }; return true; } }); return 'keep'; } }],
  ];
  const p = pages[modePage % pages.length]; modePage++;
  menu(p[0], p[1], p[2]);
}
function digitMenu(top, set) { menu(top, '', (d) => { if (d >= 0 && d <= 9) { set(d); return true; } }); }
function clrMenu() {
  menu('Mcl  Mode  All', '1    2    3', (n) => {
    if (n === 1 || n === 3) { for (const k in S.vars) S.vars[k] = 0; S.stat = []; }
    if (n === 2 || n === 3) { S.mode = 'COMP'; S.ang = 'D'; S.fmt = { t: 'Norm', n: 1 }; }
    if (n === 3) { S.ans = 0; S.hist = []; }
    if (n >= 1 && n <= 3) { S.menu = null; S.buf = []; S.cur = 0; S.res = null; S.editing = true; S.flash = n === 1 ? 'Mem Cleared' : n === 2 ? 'Mode Cleared' : 'All Cleared'; return true; }
  });
}
function drgMenu() {
  menu('D     R     G', '1    2    3', (n) => { if (n >= 1 && n <= 3) { S.menu = null; ins(T(['°', 'r', 'g'][n - 1], 'drg', 'DRG'[n - 1])); return 'done'; } });
}
function sMenu(w) {
  if (S.mode !== 'SD') return;
  const items = w === 'sum' ? [['Σx²', 'sx2'], ['Σx', 'sx'], ['n', 'n']] : [['x̄', 'mean'], ['xσn', 'sn'], ['xσn-1', 'sn1']];
  menu(items.map(x => x[0]).join('  '), '1    2    3', (n) => { const it = items[n - 1]; if (it) { S.menu = null; ins(T(it[0], 'const', it[1])); return 'done'; } });
}
function menuDigit(n) {
  const r = S.menu.pick(n);
  if (r === 'keep' || r === 'done') { if (r === 'done') S.menu = null; draw(); return; }
  if (r) { S.menu = null; modePage = 0; }
  draw();
}

// ===================== تنسيق الأرقام للشاشة السفلية =====================
// يرجع {m: نص المانتيسا (أرقام ونقطة وسالب)، e: الأس أو null}
function numParts(v, res) {
  if (res?.view === 'frac' || res?.view === 'dfrac') {
    const f = toFrac(v); if (f) {
      let [h, k] = f; const neg = h < 0; h = Math.abs(h);
      if (res.view === 'frac' && h > k) { const w = Math.floor(h / k); return { m: (neg ? '-' : '') + `${w}┘${h - w * k}┘${k}`, e: null }; }
      return { m: (neg ? '-' : '') + `${h}┘${k}`, e: null };
    }
  }
  if (res?.view === 'dms') {
    const neg = v < 0; let a = Math.abs(v); let d = Math.floor(a), m = Math.floor((a - d) * 60), s = ((a - d) * 60 - m) * 60;
    s = Math.round(s * 100) / 100; if (s >= 60) { s -= 60; m++; } if (m >= 60) { m -= 60; d++; }
    return { m: (neg ? '-' : '') + `${d}°${m}°${s}°`, e: null };
  }
  if (v === 0) return { m: '0.', e: null };
  const f = S.fmt, a = Math.abs(v);
  let mode = f.t;
  if (res?.view === 'eng') {
    const e = Math.floor(Math.log10(a) / 3) * 3 + (res.eo || 0);
    const m = v / Math.pow(10, e); if (Math.abs(m) < 1e10) return { m: trimDigits(m, 10), e };
  }
  if (mode === 'Fix') { const s = v.toFixed(f.n); if (s.replace(/[-.]/g, '').length <= 10 && a < 1e10) return { m: s.includes('.') ? s : s + '.', e: null }; mode = 'Norm'; }
  if (mode === 'Sci') { const n = f.n || 10; const [mm, ee] = v.toExponential(n - 1).split('e'); return { m: mm.includes('.') ? mm : mm + '.', e: +ee }; }
  const lo = f.n === 2 ? 1e-9 : 1e-2;
  if (a >= 1e10 || a < lo) { const [mm, ee] = v.toExponential(9).split('e'); return { m: trimDigits(+mm, 10), e: +ee }; }
  return { m: trimDigits(v, 10), e: null };
}
function trimDigits(v, n) {
  const a = Math.abs(v), intLen = a < 1 ? 1 : Math.floor(Math.log10(a)) + 1;
  let s = v.toFixed(Math.max(0, Math.min(n - intLen, 9)));
  if (s.includes('.')) s = s.replace(/0+$/, ''); if (!s.includes('.')) s += '.';
  return s;
}

// ===================== الرسم: شاشة LCD =====================
const LCD = { w: 300, h: 92 };
let cv, cx;
// خط نقطي 5×7 مرسوم يدويًا (مثل شاشات الآلات الحاسبة)
const FONT = {"0":[14,17,19,21,25,17,14],"1":[4,12,4,4,4,4,14],"2":[14,17,1,2,4,8,31],"3":[31,2,4,2,1,17,14],"4":[2,6,10,18,31,2,2],"5":[31,16,30,1,1,17,14],"6":[6,8,16,30,17,17,14],"7":[31,1,2,4,8,8,8],"8":[14,17,17,14,17,17,14],"9":[14,17,17,15,1,2,12],"A":[14,17,17,31,17,17,17],"B":[30,17,17,30,17,17,30],"C":[14,17,16,16,16,17,14],"D":[28,18,17,17,17,18,28],"E":[31,16,16,30,16,16,31],"F":[31,16,16,30,16,16,16],"G":[14,17,16,23,17,17,15],"H":[17,17,17,31,17,17,17],"I":[14,4,4,4,4,4,14],"K":[17,18,20,24,20,18,17],"L":[16,16,16,16,16,16,31],"M":[17,27,21,21,17,17,17],"N":[17,17,25,21,19,17,17],"O":[14,17,17,17,17,17,14],"P":[30,17,17,30,16,16,16],"R":[30,17,17,30,20,18,17],"S":[15,16,16,14,1,1,30],"T":[31,4,4,4,4,4,4],"X":[17,17,10,4,10,17,17],"Y":[17,17,10,4,4,4,4],"a":[0,0,14,1,15,17,15],"c":[0,0,14,16,16,17,14],"d":[1,1,13,19,17,17,15],"e":[0,0,14,17,31,16,14],"g":[0,15,17,17,15,1,14],"h":[16,16,22,25,17,17,17],"i":[4,0,12,4,4,4,14],"l":[12,4,4,4,4,4,14],"m":[0,0,26,21,21,17,17],"n":[0,0,22,25,17,17,17],"o":[0,0,14,17,17,17,14],"p":[0,0,30,17,30,16,16],"r":[0,0,22,25,16,16,16],"s":[0,0,14,16,14,1,30],"t":[8,8,28,8,8,9,6],"u":[0,0,17,17,17,19,13],"x":[0,0,17,10,4,10,17],"y":[0,0,17,17,15,1,14],"+":[0,4,4,31,4,4,0],"-":[0,0,0,31,0,0,0],"×":[0,17,10,4,10,17,0],"÷":[0,4,0,31,0,4,0],"^":[4,10,17,0,0,0,0],"(":[2,4,8,8,8,4,2],")":[8,4,2,2,2,4,8],".":[0,0,0,0,0,12,12],",":[0,0,0,0,12,4,8],":":[0,12,12,0,12,12,0],";":[0,12,12,0,12,4,8],"=":[0,0,31,0,31,0,0],"?":[14,17,1,2,4,0,4],"!":[4,4,4,4,4,0,4],"%":[24,25,2,4,8,19,3],"~":[0,0,8,21,2,0,0],"°":[12,18,18,12,0,0,0],"┘":[1,1,1,1,1,31,0],"π":[0,31,10,10,10,18,0],"√":[7,4,4,4,20,12,4],"∛":[23,20,4,4,20,12,4],"²":[12,2,4,14,0,0,0],"³":[12,4,2,12,0,0,0],"⁻":[0,28,0,0,0,0,0],"¹":[8,24,8,28,0,0,0],"Σ":[31,16,8,4,8,16,31],"σ":[0,0,15,18,17,17,14],"\uE001":[31,0,17,10,4,10,17],"▸":[0,8,12,14,12,8,0],"#":[10,10,31,10,31,10,10],"◀":[2,6,14,30,14,6,2]," ":[0,0,0,0,0,0,0]}
;
const glyph = (ch) => FONT[ch] || FONT['?'];
function dotText(str, x0, y0, px, cursorAt, cursorIns) {
  const cw = 6 * px;
  [...String(str).replace(/x̄/g, '\uE001')].forEach((ch, i) => {
    const b = glyph(ch);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (b[y] & (16 >> x)) cx.fillRect(x0 + i * cw + x * px, y0 + y * px, px - .5, px - .5);
  });
  if (cursorAt != null && Math.floor(Date.now() / 500) % 2 === 0) {
    const x = x0 + cursorAt * cw;
    if (cursorIns) cx.fillRect(x - px * .8, y0, px * .7, 7 * px); else cx.fillRect(x, y0 + 7 * px + 1, 5 * px, px * .8);
  }
}
// سبعة مقاطع
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '', E: 'adefg', r: 'eg', o: 'cdeg', n: 'ceg' };
function seg7(ch, x, y, w, h, th) {
  const s = SEG[ch] ?? '';
  const H = (yy) => cx.fillRect(x + th * .6, yy, w - th * 1.2, th);
  const V = (xx, yy) => cx.fillRect(xx, yy + th * .6, th, h / 2 - th * 1.1);
  if (s.includes('a')) H(y); if (s.includes('g')) H(y + h / 2 - th / 2); if (s.includes('d')) H(y + h - th);
  if (s.includes('f')) V(x, y); if (s.includes('b')) V(x + w - th, y); if (s.includes('e')) V(x, y + h / 2); if (s.includes('c')) V(x + w - th, y + h / 2);
}
function bottomLine(parts) {
  // 10 خانات للمانتيسا من اليمين، والأس صغير أعلى اليمين
  const W = 19, H = 32, th = 3.4, right = LCD.w - 40, y = 48;
  let s = parts.m; const cells = [];
  for (const ch of s) {
    if (ch === '.' && cells.length) cells[cells.length - 1].dot = true;
    else if ((ch === '°' || ch === '┘') && cells.length) cells[cells.length - 1].mark = ch;
    else cells.push({ ch });
  }
  const neg = cells[0]?.ch === '-'; if (neg) cells.shift();
  let xr = right; const shown = cells.slice(-10).reverse();
  shown.forEach((c) => {
    if (c.mark) xr -= 8;
    const x = xr - (W + 6); xr = x;
    seg7(c.ch, x, y, W, H, th);
    if (c.dot) cx.fillRect(x + W + .5, y + H - th, th, th);
    if (c.mark === '°') { cx.strokeStyle = cx.fillStyle; cx.lineWidth = 1.8; cx.beginPath(); cx.arc(x + W + 6, y + 3.5, 2.8, 0, 7); cx.stroke(); }
    if (c.mark === '┘') { cx.fillRect(x + W + 5, y + H - 17, 3, 17); cx.fillRect(x + W - 3, y + H - 3, 11, 3); }
  });
  if (neg) cx.fillRect(xr - 16, y + H / 2 - th / 2, 12, th);
  if (parts.e != null) {
    const e = Math.abs(parts.e), es = String(e).padStart(2, '0');
    if (parts.e < 0) cx.fillRect(LCD.w - 37, y + 9, 8, 2.6);
    seg7(es[0], LCD.w - 27, y, 10, 18, 2.4); seg7(es[1], LCD.w - 14, y, 10, 18, 2.4);
  }
}
function draw() {
  if (!cv) return;
  root.classList.toggle('sh', S.shift); root.classList.toggle('al', S.alpha);
  cx.clearRect(0, 0, LCD.w, LCD.h);
  if (!S.on) return;
  cx.fillStyle = '#1C2027';
  // المؤشرات
  cx.font = '700 8.5px Arial, sans-serif';
  const ind = [['S', S.shift], ['A', S.alpha], ['M', S.vars.M !== 0], ['STO', S.sto], ['RCL', S.rcl], ['SD', S.mode === 'SD'], ['FIX', S.fmt.t === 'Fix'], ['SCI', S.fmt.t === 'Sci'], ['ENG', S.res?.view === 'eng'], ['D', S.ang === 'D'], ['R', S.ang === 'R'], ['G', S.ang === 'G'], ['hyp', S.hyp], ['INS', S.ins]];
  let ix = 6;
  for (const [t, on] of ind) { cx.globalAlpha = on ? 1 : .07; cx.fillText(t, ix, 10); ix += cx.measureText(t).width + 6; }
  cx.globalAlpha = 1;
  if (S.flash) { dotText(S.flash, 6, 18, 2.2); S.flash = null; setTimeout(draw, 900); return; }
  if (S.menu) { dotText(S.menu.top, 6, 18, 2.2); if (S.menu.bot) dotText(S.menu.bot, 6, 56, 2.6); return; }
  if (S.err) { dotText(S.err, 6, 18, 2.2); dotText('', 0, 0, 1); return; }
  // السطر العلوي: النص مع التمرير حول المؤشر
  const parts = S.buf.map(p => p.d); const full = parts.join('');
  let curChar = parts.slice(0, S.cur).join('').length;
  const MAX = 22; let start = 0;
  if (full.length > MAX) start = Math.max(0, Math.min(full.length - MAX, curChar - MAX + 1));
  const vis = full.slice(start, start + MAX);
  if (S.res?.label) dotText(S.res.label, 6, 18, 2.2);
  else dotText(vis, 6, 18, 2.2, S.editing && !S.res ? curChar - start : null, S.ins);
  if (start > 0) cx.fillText('◀', 0, 40);
  // السطر السفلي
  if (S.res) {
    bottomLine(numParts(S.res.v, S.res));
  } else if (S.rcl) { dotText('RCL?', 6, 58, 2.2); }
  else if (S.sto) { dotText('STO?', 6, 58, 2.2); }
  else bottomLine({ m: '0.', e: null });
}
setInterval(() => { if (root?.classList.contains('open') && S.editing && !S.res && !S.menu) draw(); }, 500);

// ===================== لوحة المفاتيح على الشاشة =====================
let root;
function key(id) {
  if (!S.on && id !== 'on') return;
  // المتغيّرات: ALPHA / STO / RCL مع مفاتيح الحروف
  const k = KEYS[id];
  const letter = k?.[5];
  if (S.menu && /^d\d$/.test(id)) { menuDigit(+id[1]); return; }
  if (S.menu && id === 'ac') { S.menu = null; modePage = 0; draw(); return; }
  if (S.menu) return;
  if ((S.sto || S.rcl) && letter && letter.length === 1 && letter !== 'e') {
    if (S.sto) { let v = S.ans; try { if (S.buf.length && S.editing) { v = evaluate(S.buf).v; S.ans = v; } } catch (e) { S.err = typeof e === 'string' ? e : 'Syntax ERROR'; } S.vars[letter] = v; S.sto = false; S.shift = false; show(v, letter + '='); return; }
    S.rcl = false; show(S.vars[letter], letter + '='); S.ans = S.vars[letter]; return;
  }
  if (S.alpha) {
    S.alpha = false;
    if (letter === ':') { ins(T(':', 'colon')); return; }
    if (letter === 'e') { ins(T('e', 'const', 'e')); return; }
    if (letter) { ins(T(letter, 'var', letter)); return; }
    draw(); return;
  }
  const sd = S.mode === 'SD' && SDKEYS[id];
  const f = S.shift ? (sd ? sd[1] : k?.[4]) : (sd ? sd[0] : k?.[3]);
  S.shift = false;
  if (S.rcl && id !== 'rcl') S.rcl = false;
  if (f) f(); else draw();
}
const lbl = (id) => { const k = KEYS[id]; return `<span class="cl"><i>${k[1] || ''}</i><em>${k[2] || ''}</em></span>`; };
function build() {
  root = document.createElement('div');
  root.className = 'cx'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'الآلة الحاسبة العلمية');
  const fk = (id) => `<button type="button" class="ck fk" data-k="${id}">${lbl(id)}<b>${KEYS[id][0]}</b></button>`;
  const nk = (id, red) => `<button type="button" class="ck nk${red ? ' rd' : ''}" data-k="${id}">${lbl(id)}<b>${KEYS[id][0]}</b></button>`;
  root.innerHTML = `<div class="cx-grip"><span>اسحب لتحريك الآلة</span><button type="button" class="cx-x" aria-label="إغلاق الآلة الحاسبة">×</button></div>
  <div class="cx-dev" dir="ltr">
    <div class="cx-brand"><span>SCIENTIFIC CALCULATOR</span></div>
    <div class="cx-win"><canvas width="${LCD.w * 2}" height="${LCD.h * 2}"></canvas></div>
    <div class="cx-top">
      <div class="tl"><button type="button" class="ck pk" data-x="shift"><span class="cl"><i class="o">SHIFT</i></span><b></b></button><button type="button" class="ck pk" data-x="alpha"><span class="cl"><em>ALPHA</em></span><b></b></button></div>
      <div class="rp" aria-label="REPLAY"><button type="button" data-x="up" aria-label="أعلى">▲</button><button type="button" data-x="left" aria-label="يسار">◀</button><span>REPLAY</span><button type="button" data-x="right" aria-label="يمين">▶</button><button type="button" data-x="down" aria-label="أسفل">▼</button></div>
      <div class="tr"><button type="button" class="ck pk" data-x="mode"><span class="cl"><i class="w">MODE</i><i>CLR</i></span><b></b></button><button type="button" class="ck pk" data-x="on"><span class="cl"><i class="w">ON</i></span><b></b></button></div>
      <div class="r2l">${fk('inv')}${fk('ncr')}</div><div class="r2r">${fk('pol')}${fk('cube')}</div>
    </div>
    <div class="cx-f6">${['frac', 'sqrt', 'sq', 'pow', 'log', 'ln', 'neg', 'dms', 'hyp', 'sin', 'cos', 'tan', 'rcl', 'eng', 'lp', 'rp', 'comma', 'mp'].map(fk).join('')}</div>
    <div class="cx-sd"><span>DT</span><span>CL</span></div>
    <div class="cx-n5">${['d7', 'd8', 'd9'].map(x => nk(x)).join('')}${nk('del', 1)}${nk('ac', 1)}
      ${['d4', 'd5', 'd6', 'mul', 'div', 'd1', 'd2', 'd3', 'plus', 'minus', 'd0', 'dot', 'exp', 'ans', 'eq'].map(x => nk(x)).join('')}</div>
  </div>`;
  document.body.append(root);
  cv = $('canvas', root); cx = cv.getContext('2d'); cx.scale(2, 2);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('cx-x')) return toggle(false);
    if (b.dataset.k) return key(b.dataset.k);
    const x = b.dataset.x;
    if (x === 'on') { if (!S.on) S.on = true; ac(); return; }
    if (!S.on) return;
    if (x === 'shift') { S.shift = !S.shift; S.alpha = false; draw(); }
    if (x === 'alpha') { S.alpha = !S.alpha; S.shift = false; draw(); }
    if (x === 'mode') { if (S.shift) { S.shift = false; clrMenu(); } else modeKey(); }
    if (x === 'left') move(-1); if (x === 'right') move(1);
    if (x === 'up') replay(-1); if (x === 'down') replay(1);
  });
  // السحب
  const grip = $('.cx-grip', root); let sx, sy, ox, oy, drag = false;
  grip.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = true; sx = e.clientX; sy = e.clientY; const r = root.getBoundingClientRect(); ox = r.left; oy = r.top; grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointermove', (e) => { if (!drag) return; root.style.left = Math.min(innerWidth - 80, Math.max(-root.offsetWidth + 80, ox + e.clientX - sx)) + 'px'; root.style.top = Math.min(innerHeight - 50, Math.max(0, oy + e.clientY - sy)) + 'px'; root.style.bottom = 'auto'; root.style.right = 'auto'; });
  grip.addEventListener('pointerup', () => { drag = false; });
  const go = () => draw();
  go();
}
function toggle(on) {
  if (!root) build();
  const open = on ?? !root.classList.contains('open');
  root.classList.toggle('open', open); $('#cxFab')?.setAttribute('aria-expanded', open);
  if (open) draw();
}
addEventListener('keydown', (e) => {
  if (!root?.classList.contains('open') || e.target.closest('input,textarea,select')) return;
  const m = { '+': 'plus', '-': 'minus', '*': 'mul', '/': 'div', '^': 'pow', '(': 'lp', ')': 'rp', '.': 'dot', ',': 'comma' };
  if (/^\d$/.test(e.key)) key('d' + e.key);
  else if (m[e.key]) key(m[e.key]);
  else if (e.key === '%') { S.shift = true; key('eq'); }
  else if (e.key === 'Enter' || e.key === '=') key('eq');
  else if (e.key === 'Backspace') key('del');
  else if (e.key === 'Delete') key('ac');
  else if (e.key === 'ArrowLeft') move(-1); else if (e.key === 'ArrowRight') move(1);
  else if (e.key === 'ArrowUp') replay(-1); else if (e.key === 'ArrowDown') replay(1);
  else if (e.key === 'Escape') toggle(false);
  else return;
  e.preventDefault();
});
const fab = document.createElement('button');
fab.id = 'cxFab'; fab.type = 'button'; fab.className = 'cx-fab'; fab.setAttribute('aria-label', 'الآلة الحاسبة'); fab.setAttribute('aria-expanded', 'false');
fab.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="5.5" width="8" height="4" rx="1"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/></svg><span>الآلة الحاسبة</span>';
fab.onclick = () => toggle();
document.body.append(fab);

export const _test = { S, KEYS, key, evaluate, numParts, toFrac, ac, ins, equals };
