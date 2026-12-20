// الامتحان التجريبي — على نمط امتحان الثانوية العامة في الثقافة المالية (الفصل الأول)
// 50 فقرة، 40 علامة (0.8 لكل فقرة)، 90 دقيقة. الأسئلة تُسحب من البنك وفق جدول المواصفات:
// عدد فقرات كل درس ومستوياتها (معرفة / فهم / تطبيق ومهارات عليا).
import { sb } from './sb.js';
import { $, $$, esc, tabbar } from './ui.js';
import { studentContext } from './student.js';

// [معرفة, فهم, تطبيق] لكل درس «وحدة.درس» — مجموعها 14/18/18 = 50
const BP = {
  '1.1': [1, 1, 0], '1.2': [1, 1, 1], '1.3': [1, 1, 2], '1.4': [0, 1, 1], '1.5': [1, 1, 2], '1.6': [1, 1, 2],
  '2.1': [2, 1, 3], '2.2': [1, 1, 1], '2.3': [0, 1, 1], '2.4': [1, 1, 3],
  '3.1': [2, 2, 0], '3.2': [1, 2, 1], '3.3': [2, 2, 0], '3.4': [0, 2, 1],
};
const LEVEL = (b) => b === 'تذكّر' ? 0 : b === 'فهم' ? 1 : 2;
const LVN = ['معرفة', 'فهم', 'تطبيق ومهارات عليا'];
const MIN = 90, PER = 0.8;
const L4 = ['أ', 'ب', 'ج', 'د'];
const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

const ctx = await studentContext();
const m = $('#main');
if (ctx) start();

async function start() {
  tabbar('app.html');
  const { p } = ctx;
  if (p.track !== 'tawjihi' && !p.is_admin) {
    m.innerHTML = '<div class="card" style="max-width:640px">الامتحان التجريبي متاح الآن لمسار التوجيهي، وسنضيف امتحانات المسارات الأخرى قريبًا. <a class="link" href="app.html">العودة إلى دفتري</a></div>';
    return;
  }
  const KEY = 'mb_exam_' + p.id;
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}

  // بنك الأسئلة المتاح للطالب (RLS يعيد أسئلة الدروس المفتوحة له فقط)
  let { data: units, error: uerr } = await sb.from('units').select('id,seq,title').eq('track', 'tawjihi').eq('grade', 12).eq('semester', 1).order('seq');
  if (uerr) ({ data: units } = await sb.from('units').select('id,seq,title').eq('track', 'tawjihi').eq('grade', 12).order('seq'));
  const { data: lessons } = await sb.from('lessons').select('id,unit_id,seq,title').in('unit_id', (units || []).map(u => u.id)).order('seq');
  const U = new Map((units || []).map(u => [u.id, u]));
  const LK = new Map((lessons || []).map(l => [l.id, `${U.get(l.unit_id)?.seq}.${l.seq}`]));
  const LT = new Map((lessons || []).map(l => [l.id, l.title]));
  const { data: bank } = await sb.from('questions').select('id,lesson_id,stem,options,correct,explanation,difficulty,bloom').in('lesson_id', (lessons || []).map(l => l.id));
  const Q = new Map((bank || []).map(q => [q.id, q]));
  const openLessons = new Set((bank || []).map(q => q.lesson_id));
  const full = Object.keys(BP).every(k => [...openLessons].some(id => LK.get(id) === k));

  // سحب الأسئلة وفق المواصفات
  function generate() {
    const pick = [];
    const byLesson = new Map();
    for (const q of bank || []) { const k = LK.get(q.lesson_id); if (!byLesson.has(k)) byLesson.set(k, []); byLesson.get(k).push(q); }
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    for (const [k, need] of Object.entries(BP)) {
      const pool = shuffle([...(byLesson.get(k) || [])]); if (!pool.length) continue;
      const taken = new Set();
      need.forEach((n, lv) => {
        for (const q of pool) { if (n <= 0) break; if (!taken.has(q.id) && LEVEL(q.bloom) === lv) { taken.add(q.id); pick.push(q.id); n--; } }
        for (const q of pool) { if (n <= 0) break; if (!taken.has(q.id)) { taken.add(q.id); pick.push(q.id); n--; } }
      });
    }
    // النموذج المصغّر: إن لم تكفِ الدروس المفتوحة، نكمل من المتاح حتى 10 فقرات على الأقل
    return pick;
  }

  if (saved && saved.ids?.every(id => Q.has(id)) && !saved.done && Date.now() < saved.end) return exam(saved);
  intro();

  function intro() {
    const n = full ? 50 : generate().length;
    m.innerHTML = `<div class="ex-intro">
      <div>
        <h2 style="font-size:30px;color:var(--green)">قبل أن تبدأ</h2>
        <ul class="rules">
          <li><b>${AR(n)}</b><span>فقرة من نوع الاختيار من متعدد، لكلّ فقرة إجابة واحدة صحيحة.</span></li>
          <li><b>${AR(Math.round(n * PER * 10) / 10)}</b><span>علامة، بواقع ٠٫٨ لكل فقرة، ولا تُخصم علامات على الإجابة الخاطئة.</span></li>
          <li><b>${AR(full ? MIN : Math.max(10, Math.round(n * 1.8)))}</b><span>دقيقة، ويُسلَّم الامتحان تلقائيًا عند انتهاء الوقت.</span></li>
          <li><b>✎</b><span>ظلّل إجابتك في ورقة الإجابة، أو اضغط الإجابة في ورقة الأسئلة مباشرة.</span></li>
        </ul>
        ${full ? '' : `<div class="card" style="margin-bottom:18px;background:var(--lime2);border-color:#E3EFA0">هذا <b>نموذج مصغّر</b> من الدروس المجانية. يتاح الامتحان الكامل (٥٠ فقرة على جدول المواصفات) للمشتركين. <a class="link" href="pricing.html?v=t09">اطّلع على الباقات</a></div>`}
        <button class="cta" id="go" ${n ? '' : 'disabled'}>ابدأ الامتحان <span class="ar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span></button>
      </div>
      <div class="card" style="padding:24px">
        <b style="font-size:18px">كيف يُبنى كلّ امتحان؟</b>
        <p class="muted" style="margin:8px 0 14px">تُسحب الفقرات من بنك الأسئلة وفق جدول مواصفات يحاكي امتحان الوزارة: الوحدة الأولى ١٩ فقرة، والثانية ١٦، والثالثة ١٥، موزّعة على مستويات المعرفة والفهم والتطبيق. لذلك يختلف الامتحان في كل محاولة.</p>
        <p class="muted" style="margin:0">الهدف ليس العلامة وحدها، بل أن تعرف أين تقف الآن، وما الذي تحتاج إلى مراجعته لتتقدّم.</p>
        ${(() => { let h = []; try { h = JSON.parse(localStorage.getItem(KEY + '_h') || '[]'); } catch {} return h.length ? `<div style="margin-top:18px"><b>محاولاتك السابقة</b>${h.slice(0, 5).map(x => `<div class="lrow" style="grid-template-columns:1fr auto"><span class="muted">${new Date(x.t).toLocaleDateString('ar-JO', { day: 'numeric', month: 'long' })}</span><b>${AR(x.s)} / ${AR(x.of)}</b></div>`).join('')}</div>` : ''; })()}
      </div></div>`;
    $('#go')?.addEventListener('click', () => {
      const ids = generate(); if (!ids.length) return;
      const mins = full ? MIN : Math.max(10, Math.round(ids.length * 1.8));
      const st = { ids, ans: {}, start: Date.now(), end: Date.now() + mins * 60e3, done: false };
      try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {}
      exam(st);
    });
  }

  function exam(st) {
    document.body.classList.add('exam-on');
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
    const items = st.ids.map(id => Q.get(id));
    const total = items.length;
    m.innerHTML = `<div class="paperhead"><div><b>المبحث:</b> الثقافة المالية<br><b>الفرع:</b> الأكاديمي</div>
      <div class="c"><b>امتحان تجريبي</b>على نمط امتحان الثانوية العامة · ليس امتحانًا رسميًا</div>
      <div class="l">الأسئلة: ${AR(total)} فقرة<br>العلامة الكاملة: ${AR(Math.round(total * PER * 10) / 10)}<br>إعداد: أ. سهم هلالات العجارمة</div></div>
      <div class="exwrap">
        <div class="paper" id="paper">${items.map((q, i) => `<div class="qi" id="q${i}"><div class="st"><span class="no">${AR(i + 1)}</span><span>${esc(q.stem)}</span></div>
          <div class="ops ${q.options.some(o => String(o).length > 38) ? 'long' : ''}">${q.options.map((o, k) => `<button type="button" class="op" data-i="${i}" data-k="${k}"><span class="k">${L4[k]})</span><span>${esc(o)}</span></button>`).join('')}</div></div>`).join('')}
          <button class="cta block" id="submit2" style="margin-top:10px">تسليم الامتحان</button>
        </div>
        <aside class="omr" id="omr">
          <div class="timer" id="timer"><span>الوقت المتبقي</span><b id="tm">--:--</b></div>
          <div class="hd"><span>رقم</span><span>أ</span><span>ب</span><span>ج</span><span>د</span></div>
          <div class="grid50">${items.map((q, i) => `<div class="row"><span class="n" data-go="${i}">${AR(i + 1)}</span>${[0, 1, 2, 3].map(k => `<button type="button" class="bub" data-i="${i}" data-k="${k}" aria-label="الفقرة ${i + 1} الإجابة ${L4[k]}">${L4[k]}</button>`).join('')}</div>`).join('')}</div>
          <div class="foot"><span id="cnt"></span><button class="link" type="button" id="toEmpty">أول فقرة لم تُجب</button></div>
          <button class="cta block" id="submit">تسليم الامتحان</button>
        </aside>
      </div>
      <div class="mbar"><b id="tm2">--:--</b><span id="cnt2" style="flex:1;font-size:14px"></span><button class="pill" type="button" id="openOmr" style="min-height:42px">ورقة الإجابة</button></div>`;
    const mark = (i, k) => {
      if (st.ans[i] === k) delete st.ans[i]; else st.ans[i] = k;
      save(); paint(i);
    };
    const paint = (i) => {
      $$(`.op[data-i="${i}"]`).forEach(b => b.classList.toggle('on', +b.dataset.k === st.ans[i]));
      $$(`.bub[data-i="${i}"]`).forEach(b => b.classList.toggle('on', +b.dataset.k === st.ans[i]));
      $(`#q${i}`).classList.toggle('ans', st.ans[i] != null);
      const n = Object.keys(st.ans).length;
      $('#cnt').textContent = `أجبت عن ${AR(n)} من ${AR(total)}`; $('#cnt2').textContent = `${AR(n)} / ${AR(total)}`;
    };
    items.forEach((_, i) => paint(i));
    m.addEventListener('click', (e) => {
      const b = e.target.closest('.op,.bub'); if (b) return mark(+b.dataset.i, +b.dataset.k);
      const g = e.target.closest('[data-go]'); if (g) { $('#omr').classList.remove('open'); $(`#q${g.dataset.go}`).scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
    $('#toEmpty').onclick = () => { const i = items.findIndex((_, i) => st.ans[i] == null); if (i >= 0) { $('#omr').classList.remove('open'); $(`#q${i}`).scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
    $('#openOmr').onclick = () => $('#omr').classList.toggle('open');
    const finish = () => {
      const left = total - Object.keys(st.ans).length;
      if (left && !confirm(`بقيت ${left} فقرة دون إجابة. هل تريد التسليم الآن؟`)) return;
      done();
    };
    $('#submit').onclick = finish; $('#submit2').onclick = finish;
    const tick = () => {
      const s = Math.max(0, Math.round((st.end - Date.now()) / 1000));
      const t = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      $('#tm').textContent = t; $('#tm2').textContent = t;
      $('#timer').classList.toggle('low', s < 300);
      if (s <= 0) { clearInterval(iv); done(); }
    };
    const iv = setInterval(tick, 1000); tick();
    function done() {
      clearInterval(iv); st.done = true; save();
      document.body.classList.remove('exam-on');
      result(st, items);
    }
  }

  function result(st, items) {
    const total = items.length;
    let right = 0;
    const byUnit = {}, byLevel = [[0, 0], [0, 0], [0, 0]], byLesson = new Map();
    items.forEach((q, i) => {
      const ok = st.ans[i] === q.correct; if (ok) right++;
      const k = LK.get(q.lesson_id), u = k.split('.')[0];
      byUnit[u] = byUnit[u] || [0, 0]; byUnit[u][1]++; if (ok) byUnit[u][0]++;
      const lv = LEVEL(q.bloom); byLevel[lv][1]++; if (ok) byLevel[lv][0]++;
      const b = byLesson.get(q.lesson_id) || [0, 0]; b[1]++; if (ok) b[0]++; byLesson.set(q.lesson_id, b);
    });
    const score = Math.round(right * PER * 10) / 10, of = Math.round(total * PER * 10) / 10, r = right / total;
    try { const h = JSON.parse(localStorage.getItem(KEY + '_h') || '[]'); h.unshift({ t: Date.now(), s: score, of }); localStorage.setItem(KEY + '_h', JSON.stringify(h.slice(0, 20))); localStorage.removeItem(KEY); } catch {}
    const msg = r >= .85 ? ['أداء متميّز!', 'جهدك المنتظم واضح في نتيجتك. ثبّت مستواك بمحاولة جديدة بعد أيام، وركّز على الفقرات القليلة التي أخطأت فيها.']
      : r >= .6 ? ['تقدّم جيد', 'أنت في الطريق الصحيح. الدروس في الأسفل مرتّبة من الأضعف إلى الأقوى؛ ابدأ بمراجعة أوّلها، ثم أعد الامتحان.']
      : ['هذه نقطة البداية، لا النهاية', 'النتيجة تخبرك أين تحتاج إلى التدرّب الآن، لا ما تستطيع الوصول إليه. راجع الدروس المقترحة في الأسفل واحدًا واحدًا، ثم أعد المحاولة وقارن.'];
    const weak = [...byLesson.entries()].sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
    const deg = Math.round(r * 360);
    m.innerHTML = `<div class="res-top"><div class="big" style="background:conic-gradient(var(--green) ${deg}deg,#EDEADF 0)"><span><span><b>${AR(score)}</b><br><span class="muted">من ${AR(of)}</span></span></span></div>
      <div><b style="font-size:28px;color:var(--green)">${msg[0]}</b><p style="margin:6px 0 14px">${msg[1]}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="cta sm" id="again">امتحان جديد</button><a class="btn" href="#rev">مراجعة الإجابات</a></div></div></div>
      <div class="bd">${['1', '2', '3'].filter(u => byUnit[u]).map(u => `<div class="card"><span class="muted">الوحدة ${AR(u)}</span><b>${AR(byUnit[u][0])} / ${AR(byUnit[u][1])}</b><div class="bar" style="margin-top:8px"><i style="width:${Math.round(byUnit[u][0] / byUnit[u][1] * 100)}%"></i></div></div>`).join('')}</div>
      <div class="bd">${byLevel.map((x, i) => x[1] ? `<div class="card"><span class="muted">${LVN[i]}</span><b>${AR(x[0])} / ${AR(x[1])}</b></div>` : '').join('')}</div>
      <h2 style="font-size:24px;color:var(--green);margin:28px 0 8px">الدروس التي تستحقّ مراجعة</h2>
      <div class="card">${weak.map(([id, [a, b]]) => `<div class="lrow"><a class="link" href="lesson.html?id=${id}">${esc(LK.get(id))} · ${esc(LT.get(id) || '')}</a><div class="bar"><i style="width:${Math.round(a / b * 100)}%"></i></div><b style="text-align:left">${AR(a)}/${AR(b)}</b></div>`).join('')}</div>
      <h2 id="rev" style="font-size:24px;color:var(--green);margin:32px 0 8px;scroll-margin-top:90px">مراجعة الإجابات</h2>
      <p class="muted" style="margin:0 0 12px">اقرأ شرح كل فقرة أخطأت فيها؛ فهي أسرع طريق إلى تحسين نتيجتك.</p>
      <div class="paper rev">${items.map((q, i) => {
        const a = st.ans[i], ok = a === q.correct;
        return `<div class="qi" style="${ok ? '' : 'border-color:#F3C4AE'}"><div class="st"><span class="no" style="${ok ? 'background:var(--green);color:#fff' : 'background:#FDEDE4;color:var(--orange2)'}">${AR(i + 1)}</span><span>${esc(q.stem)}</span></div>
          <div class="ops ${q.options.some(o => String(o).length > 38) ? 'long' : ''}">${q.options.map((o, k) => `<div class="op ${k === q.correct ? 'right' : k === a ? 'wrong' : ''}"><span class="k">${L4[k]})</span><span>${esc(o)}</span></div>`).join('')}</div>
          ${a == null ? '<p class="muted" style="margin:10px 0 0">لم تُجب عن هذه الفقرة.</p>' : ''}
          ${q.explanation && !ok ? `<div class="explain bad" style="margin-top:10px">${esc(q.explanation)}</div>` : ''}</div>`;
      }).join('')}</div>`;
    $('#again').onclick = () => intro();
    scrollTo({ top: 0, behavior: 'smooth' });
  }
}
