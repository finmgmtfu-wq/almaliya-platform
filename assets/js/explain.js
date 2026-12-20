// شرح الدرس: صفحة واحدة متصلة — أفكار قصيرة، لكل فكرة سؤال تحقّق، ثم الاختبار، ثم الملخّص و«ليلة الامتحان».
import { $, $$, esc } from './ui.js';

const t = (s) => esc(s).replace(/\n/g, '<br>');
const LET = ['أ', 'ب', 'ج', 'د', 'هـ'];
const I = {
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11V5a2 2 0 0 1 4 0v5M11 10V4a2 2 0 0 1 4 0v6M15 10V6a2 2 0 0 1 4 0v8a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-3-5a2 2 0 0 1 3-2l2 2"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/></svg>'
};
const NOTE = {
  remember: ['تذكّر', I.key, 'k-rem'], warn: ['انتبه: خطأ شائع', I.warn, 'k-warn'], tip: ['فكرة', I.bulb, 'k-tip'],
  advice: ['نصيحة', I.hand, 'k-adv'], info: ['معلومة', I.info, 'k-info']
};

export function blockHTML(b) {
  const head = b.title ? `<h4 class="xb-t">${esc(b.title)}</h4>` : '';
  switch (b.type) {
    case 'concept':
      return `<div class="x-def"><div class="x-def-h"><span class="x-tag">تعريف</span><b>${esc(b.title)}</b>${b.en ? `<span class="x-en" dir="ltr">${esc(b.en)}</span>` : ''}</div><p>${t(b.text)}</p></div>`;
    case 'note': {
      const [lab, ic, cl] = NOTE[b.kind] || NOTE.info;
      return `<div class="x-note ${cl}"><span class="x-ic">${ic}</span><div><b>${lab}</b><p>${t(b.text)}</p></div></div>`;
    }
    case 'cards':
      return `<div class="xb">${head}<div class="x-cards">${(b.items || []).map((c, i) => `<div class="x-card"><span class="n">${i + 1}</span><b>${esc(c.h)}</b><p>${t(c.t)}</p></div>`).join('')}</div></div>`;
    case 'list':
      return `<div class="xb">${head}<ul class="x-list">${(b.items || []).map(x => `<li>${t(x)}</li>`).join('')}</ul></div>`;
    case 'steps': {
      const items = b.items || [];
      const prog = items.length > 2;
      return `<div class="xb x-steps${prog ? ' prog' : ''}" data-shown="1">${head}<ol>${items.map((x, i) => `<li${prog && i > 0 ? ' hidden' : ''}><span class="n">${i + 1}</span><span>${t(x)}</span></li>`).join('')}</ol>
        ${prog ? `<div class="x-steps-b"><button class="btn sm" data-act="step">الخطوة التالية (2 من ${items.length})</button><button class="lnk" data-act="allsteps">اعرض كل الخطوات</button></div>` : ''}</div>`;
    }
    case 'table':
      return `<div class="xb">${head}<div class="x-tw" tabindex="0" role="region" aria-label="${esc(b.title || 'جدول')}"><table class="x-table"><thead><tr>${(b.head || []).map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${(b.rows || []).map(r => `<tr>${r.map(c => `<td>${t(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="x-swipe">اسحب الجدول ← لرؤية بقية الأعمدة</p></div>`;
    case 'compare': {
      const side = (s) => `<div class="x-side"><b>${esc(s?.h || '')}</b><ul>${(s?.items || []).map(x => `<li>${t(x)}</li>`).join('')}</ul></div>`;
      return `<div class="xb">${head}<div class="x-cmp">${side(b.a)}${side(b.b)}</div></div>`;
    }
    case 'mind':
      return `<div class="xb">${head}<div class="x-mind"><div class="c">${esc(b.center)}</div><ul>${(b.items || []).map(x => `<li>${t(x)}</li>`).join('')}</ul></div></div>`;
    case 'example':
      return `<div class="x-ex"><span class="x-tag alt">مثال</span>${b.title ? `<b>${esc(b.title)}</b>` : ''}<p>${t(b.text)}</p></div>`;
    case 'formula':
      return `<div class="x-formula">${head}<p>${t(b.text)}</p>${b.example ? `<div class="x-ex in"><span class="x-tag alt">مثال محلول</span><p>${t(b.example)}</p></div>` : ''}</div>`;
    case 'qa':
      return `<div class="xb x-qa">${head || '<h4 class="xb-t">فكّر وأجب</h4>'}${(b.items || []).map(q => `<details><summary><span>${t(q.q)}</span><em>فكّر أولًا، ثم اكشف الإجابة</em></summary><p>${t(q.a)}</p></details>`).join('')}</div>`;
    default:
      return b.text ? `<p>${t(b.text)}</p>` : '';
  }
}

export function wireBlocks(root) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const box = b.closest('.x-steps');
    if (!box) return;
    const lis = $$('li', box);
    if (b.dataset.act === 'allsteps') lis.forEach(l => l.hidden = false);
    else { const nx = lis.find(l => l.hidden); if (nx) nx.hidden = false; }
    const left = lis.filter(l => l.hidden).length;
    const btn = $('[data-act="step"]', box);
    if (!left) $('.x-steps-b', box)?.remove();
    else if (btn) btn.textContent = `الخطوة التالية (${lis.length - left + 1} من ${lis.length})`;
  });
}

// ---------- سؤال تحقّق داخل الفكرة ----------
function checkQ(q, i, onRight) {
  const opts = Array.isArray(q.options) ? q.options : [];
  const el = document.createElement('div');
  el.className = 'x-check';
  el.innerHTML = `<div class="x-check-h"><span class="x-tag">تحقّق من فهمك</span><span class="muted">سؤال على نمط الأسئلة الوزارية</span></div>
    <p class="x-q">${esc(q.stem)}</p>${opts.map((o, k) => `<button class="opt" data-k="${k}"><span class="k">${LET[k] || k + 1})</span><span>${esc(o)}</span></button>`).join('')}<div class="x-fb" aria-live="polite"></div>`;
  let tries = 0;
  $$('.opt', el).forEach(b => b.onclick = () => {
    const k = +b.dataset.k;
    if (k === q.correct) {
      $$('.opt', el).forEach(x => { x.disabled = true; if (+x.dataset.k === q.correct) x.classList.add('right'); });
      $('.x-fb', el).innerHTML = `<div class="explain"><b>${tries ? 'أحسنت؛ عدت إلى الفكرة ووصلت إلى الإجابة الصحيحة، وهذه طريقة المتعلّم الناجح.' : 'أحسنت؛ ربطت السؤال بالفكرة الصحيحة.'}</b>${q.explanation ? '<br>' + esc(q.explanation) : ''}</div>`;
      onRight(i);
      return;
    }
    tries++;
    b.classList.add('wrong'); b.disabled = true;
    if (tries === 1) {
      $('.x-fb', el).innerHTML = `<div class="explain bad"><b>ليس بعد.</b> اقرأ التعريف في هذه الفكرة مرة أخرى، وابحث عن الكلمة التي تميّز الإجابة الصحيحة، ثم حاول مجددًا.</div>`;
    } else {
      $$('.opt', el).forEach(x => { x.disabled = true; if (+x.dataset.k === q.correct) x.classList.add('right'); });
      $('.x-fb', el).innerHTML = `<div class="explain bad"><b>هذا خطأ مفيد؛ اكتشافه الآن أفضل من اكتشافه في الامتحان.</b> الإجابة الصحيحة: ${esc(opts[q.correct] ?? '')}${q.explanation ? '<br>' + esc(q.explanation) : ''}<br><span class="muted">قارن الإجابة بالتعريف أعلاه: أين اختلف تفكيرك؟</span></div>`;
    }
  });
  return el;
}

function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

// ---------- الصفحة الكاملة (مشترك أو درس مجاني) ----------
export function renderExplain(host, ex, { lessonId, questions = [], quizHost, outcomesHTML = '', videoHTML = '', learner = '' }) {
  const ch = ex.chunks || [];
  const key = 'mb_m_' + lessonId;
  let done = new Set(); try { done = new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch (e) {}
  const save = () => { try { localStorage.setItem(key, JSON.stringify([...done])); } catch (e) {} };

  host.innerHTML = `
    ${ex.hook ? `<div class="x-hook"><span class="x-tag">قبل أن نبدأ</span><p>${t(ex.hook)}</p></div>` : ''}
    ${outcomesHTML}
    ${videoHTML}
    <nav class="x-nav" aria-label="أفكار الدرس"><div class="x-nav-in">
      <div class="x-prog"><b id="xp-t"></b><div class="bar"><i id="xp-b"></i></div></div>
      <div class="x-chips">${ch.map((c, i) => `<a href="#idea-${i + 1}" class="x-chip" data-i="${i}"><span class="n">${i + 1}</span>${esc(c.t)}</a>`).join('')}<a href="#x-quiz" class="x-chip alt">الاختبار</a><a href="#x-night" class="x-chip alt">ليلة الامتحان</a></div>
    </div></nav>
    ${ch.map((c, i) => `<section class="x-idea" id="idea-${i + 1}" data-i="${i}">
      <div class="x-idea-h"><span class="x-num">${i + 1}</span><div><span class="muted">الفكرة ${i + 1} من ${ch.length}</span><h2>${esc(c.t)}</h2></div></div>
      ${c.blocks.map(blockHTML).join('')}
      <div class="x-slot"></div>
    </section>`).join('')}
    <section id="x-quiz"></section>
    <section class="x-recall" id="x-sum">
      <h2 class="sec-t">قبل الملخّص: ماذا بقي في ذهنك؟</h2>
      <p class="muted">اكتب أهم ثلاث أفكار تتذكّرها من الدرس دون أن تنظر إلى الشرح، ثم قارنها بالملخّص. هذه الخطوة تثبّت التعلّم أكثر من إعادة القراءة.</p>
      <textarea id="x-recall" rows="3" placeholder="1) …&#10;2) …&#10;3) …"></textarea>
      <button class="btn solid" id="x-showsum">قارن بالملخّص</button>
      <div id="x-sumbox" hidden><ul class="x-sum">${(ex.summary || []).map(s => `<li>${t(s)}</li>`).join('')}</ul></div>
    </section>
    <section class="x-night" id="x-night">
      <div class="x-night-h"><div><span class="x-tag">ليلة الامتحان</span><h2>الدرس في صفحة واحدة</h2><p class="muted">المصطلحات، والخلاصة، وأسئلة المراجعة. اطبعها أو احفظها PDF.</p></div>
      <button class="btn" id="x-print"><span class="x-ic sm">${I.print}</span> اطبع / احفظ PDF</button></div>
      ${(ex.terms || []).length ? `<h3>المصطلحات</h3><dl class="x-terms">${ex.terms.map(x => `<div><dt>${esc(x.t)}${x.en ? ` <span dir="ltr">${esc(x.en)}</span>` : ''}</dt><dd>${t(x.d)}</dd></div>`).join('')}</dl>` : ''}
      <h3>الخلاصة</h3><ul class="x-sum">${(ex.summary || []).map(s => `<li>${t(s)}</li>`).join('')}</ul>
      ${(ex.check || []).length ? `<h3>أسئلة المراجعة</h3><div class="x-qa">${ex.check.map(q => `<details><summary><span>${t(q.q)}</span><em>اكشف الإجابة</em></summary><p>${t(q.a)}</p></details>`).join('')}</div>` : ''}
      <p class="x-wm">المالية ببساطة · أ. سهم هلالات العجارمة${learner ? ' · نسخة الطالب: ' + esc(learner) : ''}</p>
    </section>`;

  wireBlocks(host);
  // سؤال تحقّق لكل فكرة
  const byChunk = ch.map((_, i) => questions.filter(q => q.chunk === i));
  ch.forEach((c, i) => {
    const pool = byChunk[i];
    const slot = $(`#idea-${i + 1} .x-slot`, host);
    if (pool.length) slot.appendChild(checkQ(pick(pool), i, mark));
    else slot.innerHTML = `<button class="btn sm x-self" data-i="${i}">${I.check.replace('<svg', '<svg width="16" height="16"')} فهمت هذه الفكرة</button>`;
  });
  host.addEventListener('click', (e) => { const b = e.target.closest('.x-self'); if (b) { mark(+b.dataset.i); b.disabled = true; b.textContent = 'تمّ ✓'; } });
  function mark(i) { done.add(i); save(); prog(); }
  function prog() {
    $('#xp-t', host).textContent = done.size === ch.length ? `أتقنت أفكار الدرس كلها (${ch.length})، أحسنت` : `أتقنت ${done.size} من ${ch.length} ${ch.length > 10 ? 'فكرة' : 'أفكار'}`;
    $('#xp-b', host).style.width = Math.round(done.size / Math.max(1, ch.length) * 100) + '%';
    $$('.x-chip[data-i]', host).forEach(a => a.classList.toggle('ok', done.has(+a.dataset.i)));
  }
  prog();
  // تمييز الفكرة الحالية في الشريط
  const io = new IntersectionObserver((es) => es.forEach(en => { if (en.isIntersecting) { $$('.x-chip', host).forEach(a => a.classList.toggle('cur', a.dataset.i === en.target.dataset.i)); const a = $(`.x-chip[data-i="${en.target.dataset.i}"]`, host); a?.scrollIntoView({ block: 'nearest', inline: 'center' }); } }), { rootMargin: '-40% 0px -55% 0px' });
  $$('.x-idea', host).forEach(s => io.observe(s));
  const hdr = document.querySelector('.site-h');
  if (hdr) host.style.setProperty('--hdr', hdr.offsetHeight + 'px');
  $('#x-showsum', host).onclick = () => { $('#x-sumbox', host).hidden = false; $('#x-showsum', host).remove(); };
  $('#x-print', host).onclick = () => { $$('.x-night details', host).forEach(d => d.open = true); document.body.classList.add('print-night'); window.print(); setTimeout(() => document.body.classList.remove('print-night'), 500); };
  return { titles: ch.map(c => c.t) };
}

// ---------- معاينة الدرس الثاني لغير المشترك ----------
export function renderPreview(host, P, { cta, ctaText, unitWord }) {
  const out = P.outline || [];
  const nq = out.reduce((a, x) => a + (x.nq || 0), 0);
  const rest = out.length - 1;
  host.innerHTML = `
    ${P.hook ? `<div class="x-hook"><span class="x-tag">قبل أن نبدأ</span><p>${t(P.hook)}</p></div>` : ''}
    <div class="x-outline"><b>أفكار هذا الدرس</b><ol>${out.map((o, i) => `<li class="${i ? 'lk' : ''}"><span class="n">${i + 1}</span>${esc(o.t)}${i ? `<span class="x-ic sm">${I.lock}</span>` : '<span class="x-tag">مفتوحة لك</span>'}</li>`).join('')}</ol></div>
    <section class="x-idea" id="idea-1"><div class="x-idea-h"><span class="x-num">1</span><div><span class="muted">الفكرة 1 من ${out.length}</span><h2>${esc(P.first?.t || '')}</h2></div></div>
      ${(P.first?.blocks || []).map(blockHTML).join('')}</section>
    <div class="x-lockcard" id="x-lock"><span class="x-ic">${I.lock}</span>
      <div><b>بقيّة الدرس: ${rest === 1 ? 'فكرة واحدة' : rest === 2 ? 'فكرتان' : rest + ' أفكار'}، و${nq} سؤالًا تدريبيًا بتفسيراتها</b>
      <p>أكملت الفكرة الأولى. اشترك لتكمل الدرس، وتتدرّب على أسئلته، وتحصل على صفحة «ليلة الامتحان».</p>
      <a class="cta" href="${cta}">${esc(ctaText)}</a></div></div>
    <section id="x-pq"></section>`;
  wireBlocks(host);
  const Q = P.questions || [];
  if (!Q.length) return;
  const box = $('#x-pq', host);
  let i = 0, score = 0;
  box.innerHTML = `<h2 class="sec-t">جرّب 3 أسئلة من الدرس</h2><div class="sheet q" id="pqc"></div>`;
  const show = () => {
    const c = $('#pqc', box), q = Q[i];
    if (!q) {
      c.innerHTML = `<div class="score"><div class="ring" style="background:conic-gradient(var(--green) ${Math.round(score / Q.length * 360)}deg,#EDEADF 0)"><span style="background:#fff;width:92px;height:92px;border-radius:50%;display:grid;place-items:center">${score}/${Q.length}</span></div>
        <div style="flex:1;min-width:220px"><b style="font-size:22px;color:var(--green)">${score === Q.length ? 'بداية قوية' : 'كل سؤال أخطأت فيه يدلّك على ما تتعلّمه بعد'}</b><p style="margin:6px 0 16px">في هذا الدرس ${nq} سؤالًا مثلها، لكل منها تفسير، وتُسحب لك أسئلة جديدة في كل مرة.</p><a class="cta" href="${cta}">${esc(ctaText)}</a></div></div>`;
      return;
    }
    const opts = q.options || [];
    c.innerHTML = `<div class="kicker">السؤال ${i + 1} من ${Q.length}</div><p class="x-q">${esc(q.stem)}</p>${opts.map((o, k) => `<button class="opt" data-k="${k}"><span class="k">${LET[k]})</span><span>${esc(o)}</span></button>`).join('')}<div id="pfb"></div>`;
    $$('.opt', c).forEach(b => b.onclick = () => {
      const k = +b.dataset.k, ok = k === q.correct; if (ok) score++;
      $$('.opt', c).forEach(x => { x.disabled = true; if (+x.dataset.k === q.correct) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      const ch = out[q.chunk];
      const link = !ok && ch ? (q.chunk === 0 ? `<br><a class="lnk" href="#idea-1">تشرح هذه النقطةَ الفكرةُ 1: ${esc(ch.t)} ↑</a>` : `<br><a class="lnk" href="#x-lock">تشرح هذه النقطةَ الفكرةُ ${q.chunk + 1}: ${esc(ch.t)} <span class="x-ic sm">${I.lock}</span></a>`) : '';
      $('#pfb', c).innerHTML = `<div class="explain ${ok ? '' : 'bad'}"><b>${ok ? 'أحسنت.' : 'ليس بعد. الإجابة الصحيحة: ' + esc(opts[q.correct] ?? '')}</b>${q.explanation ? '<br>' + esc(q.explanation) : ''}${link}</div><button class="btn solid" id="pnx">${i + 1 < Q.length ? 'السؤال التالي ←' : 'اعرض النتيجة'}</button>`;
      $('#pnx').onclick = () => { i++; show(); };
    });
  };
  show();
}
