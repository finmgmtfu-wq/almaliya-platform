import { sb } from './sb.js';
import { $, $$, esc, tabbar, GRADE, fmtDate, nLessons, SEM, currentSemester, unitsOf, semSeg } from './ui.js';
import { ministryText } from './ui.js';
import { studentContext, setLearner, loadProgress } from './student.js';

const ctx = await studentContext();
if (ctx) render();

const LOCK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const GO = '<span class="go"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>';
const ARROW = '<span class="ar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>';

// رسالة تشجيع تناسب التقدّم (العقلية النامية: الجهد والاستمرار، لا الذكاء)
function encourage(done, total) {
  if (!total) return 'رحلتك تبدأ بخطوة واحدة.';
  const r = done / total;
  if (done === 0) return 'كلّ خبير بدأ من الدرس الأول. ابدأ اليوم، وسترى الفرق مع كلّ درس.';
  if (r < .5) return 'بداية موفّقة. الاستمرار اليومي، ولو بدرس واحد، يصنع الفرق.';
  if (r < 1) return 'تقدّمك واضح. جهدك المنتظم هو ما أوصلك إلى هنا، فواصل.';
  return 'أنهيت دروس مسارك كلّها. راجع الدروس التي كانت نتائجك فيها أقلّ، فالمراجعة تثبّت الفهم.';
}

async function render() {
  const { p } = ctx;
  tabbar('app.html');
  const track = p.track;
  const { data: COURSES } = track === 'uni' ? await sb.from('courses').select('code,title').eq('active', true).order('sort') : { data: [] };
  let course = (() => { try { return localStorage.getItem('mb_course'); } catch { return null; } })() || 'acc1';
  if (track === 'uni' && !(COURSES || []).some(c => c.code === course)) course = 'acc1';
  const courseTitle = (COURSES || []).find(c => c.code === course)?.title || 'مبادئ المحاسبة 1';
  const name = ctx.learner?.name || (p.full_name || '').split(' ')[0] || 'طالبنا';
  const sub = track === 'tawjihi' ? (p.cohort === '2008' ? 'التوجيهي · التكميلي 2008' : 'التوجيهي · جيل 2009')
    : track === 'school' ? `الثقافة المالية · الصف ${GRADE[ctx.grade]}` : `الجامعة · ${courseTitle}`;

  let sem = currentSemester(); try { const x = +sessionStorage.getItem('mb_sem'); if (x === 1 || x === 2) sem = x; } catch {}
  const build = () => { const q = sb.from('units').select('id,seq,title,grade').eq('track', track).order('seq'); return track === 'uni' ? q.is('grade', null).eq('course', course) : q.eq('grade', ctx.grade); };
  const [{ data: units }, { data: open }, prog, { data: live }, { data: subs }] = await Promise.all([
    track === 'uni' ? build() : unitsOf(build, sem),
    sb.rpc('my_open_lessons', { p_track: track }),
    loadProgress(ctx),
    sb.from('live_sessions').select('id,title,starts_at,track').in('track', [track, 'all']).gt('starts_at', new Date(Date.now() - 3 * 3600e3).toISOString()).order('starts_at').limit(1),
    sb.from('subscriptions').select('id,plan_code,ends_at,status').eq('account_id', p.id).eq('status', 'active')
  ]);
  const unitIds = (units || []).map(u => u.id);
  const { data: lessons } = unitIds.length ? await sb.from('lessons').select('id,unit_id,seq,title,is_free,ministry').in('unit_id', unitIds).order('seq') : { data: [] };
  const openSet = new Set(open || []);
  const all = lessons || [];
  const nextLesson = all.find(l => openSet.has(l.id) && !(prog.get(l.id)?.watched)) || all.find(l => openSet.has(l.id));
  const done = all.filter(l => prog.get(l.id)?.watched).length;
  const scored = [...prog.values()].filter(r => r.total);
  const avg = scored.length ? Math.round(scored.reduce((a, r) => a + r.best_score / r.total, 0) / scored.length * 100) : null;
  const activeSubs = (subs || []).filter(s => !s.ends_at || new Date(s.ends_at) > new Date());

  $('#hello').innerHTML = `<span class="kicker">${esc(sub)}</span><h1>أهلًا بك، ${esc(name)}</h1><p>${esc(encourage(done, all.length))}</p>
    ${track === 'school' ? '<div id="learnerBar" style="margin-top:18px"></div><div class="chips grades" id="grades"></div>' : ''}${track === 'uni' ? '<div class="chips grades" id="courses"></div>' : '<div class="seg sems" id="sems"></div>'}`;
  if (track !== 'uni') semSeg($('#sems'), sem, (n) => { try { sessionStorage.setItem('mb_sem', n); } catch {} location.reload(); });
  if (track === 'uni') {
    $('#courses').innerHTML = (COURSES || []).map(c => `<button type="button" data-c="${c.code}" class="${c.code === course ? 'on' : ''}">${esc(c.title)}</button>`).join('');
    $$('#courses button').forEach(b => b.onclick = () => { try { localStorage.setItem('mb_course', b.dataset.c); } catch {} location.reload(); });
  }

  const m = $('#main');
  m.innerHTML = `<div class="dash">
    <div><h2 style="font-size:28px;color:var(--green);margin-bottom:6px">دروسك</h2><p class="muted" style="margin:0 0 6px">الدروس المفتوحة لك عليها سهم، والمقفلة تنفتح بالاشتراك.</p><div id="units"></div></div>
    <aside class="side">
      ${nextLesson ? `<a class="cont" href="lesson.html?id=${nextLesson.id}"><span class="kicker" style="color:var(--lime)">${done ? 'تابع من حيث توقّفت' : 'ابدأ من هنا'}</span>
        <b class="t">${esc(nextLesson.title)}</b><div class="bar"><i style="width:${all.length ? Math.round(done / all.length * 100) : 0}%"></i></div>
        <div class="meta"><span>أنهيت ${done} من ${all.length}</span><span>افتح الدرس ←</span></div></a>` : ''}
      ${track === 'tawjihi' ? `<a class="card" href="exam.html" style="display:flex;gap:14px;align-items:center;padding:18px"><span class="tile" style="width:54px;height:54px;border-radius:16px"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg></span><div><b style="font-size:17px">الامتحان التجريبي</b><div class="muted" style="font-size:14px">٥٠ فقرة على نمط امتحان الوزارة · ٩٠ دقيقة</div></div></a>` : ''}
      <div class="mini"><div class="card"><b>${done}</b><span>دروس أنهيتها</span></div><div class="card"><b>${avg == null ? '—' : avg + '%'}</b><span>متوسط أفضل نتائجك</span></div></div>
      ${live?.[0] ? `<a class="livecard" href="live.html"><img src="assets/img/sahm-photo.webp" alt=""><div><div style="color:var(--orange);font-size:13px;font-weight:700">● البثّ القادم · ${esc(fmtDate(live[0].starts_at))}</div><b>${esc(live[0].title)}</b></div></a>` : ''}
      ${!activeSubs.length ? `<div class="card" style="padding:22px"><b style="font-size:18px">افتح الدروس كلّها</b><p class="muted" style="margin:6px 0 16px">أنت الآن على الدروس المجانية. اشترك لتفتح بقية الدروس والاختبارات والبثّ المباشر.</p>
        <a class="cta sm block" href="pricing.html${track === 'uni' ? '?v=uni&c=' + course : ''}">اطّلع على الباقات ${ARROW}</a></div>` : ''}
      ${p.is_admin ? '<a class="btn block" href="admin.html">لوحة الإدارة</a>' : ''}
    </aside></div>`;

  if (track === 'school') {
    $('#grades').innerHTML = [7, 8, 9, 10, 11].map(n => `<button type="button" data-g="${n}" class="${n === ctx.grade ? 'on' : ''}">الصف ${GRADE[n]}</button>`).join('');
    $$('#grades button').forEach(b => b.onclick = async () => {
      const n = +b.dataset.g;
      if (ctx.learner) await sb.from('learners').update({ grade: n }).eq('id', ctx.learner.id);
      else await sb.from('profiles').update({ grade: n }).eq('id', p.id);
      location.reload();
    });
    if (ctx.learners.length) {
      $('#learnerBar').innerHTML = `<div class="seg">${['<button data-l="" class="' + (!ctx.learner ? 'on' : '') + '">صاحب الحساب</button>', ...ctx.learners.map(l => `<button data-l="${l.id}" class="${ctx.learner?.id === l.id ? 'on' : ''}">${esc(l.name)}</button>`)].join('')}</div>`;
      $$('#learnerBar button').forEach(b => b.onclick = () => { setLearner(b.dataset.l || null); location.reload(); });
    }
  }

  const U = $('#units');
  if (!units?.length) {
    U.innerHTML = track !== 'uni' && sem === 2
      ? '<div class="card soon" style="margin-top:20px"><b style="font-size:19px;color:var(--green)">دروس الفصل الثاني قيد الإعداد</b><p class="muted" style="margin:6px 0 14px">نُعِدّ شروح الفصل الثاني وأسئلته على الطبعة الجديدة، وستُضاف تباعًا. وإلى ذلك الحين راجع دروس الفصل الأول؛ فالمراجعة المبكرة تختصر عليك الكثير.</p><button class="btn solid" id="toS1" type="button">دروس الفصل الأول</button></div>'
      : '<div class="card" style="margin-top:20px">نعمل على إعداد دروس هذا المسار، وستُتاح قريبًا.</div>';
    $('#toS1')?.addEventListener('click', () => { try { sessionStorage.setItem('mb_sem', 1); } catch {} location.reload(); });
    return;
  }
  const W = track === 'uni' ? 'الفصل' : 'الوحدة';
  U.innerHTML = units.map(u => {
    const ls = all.filter(l => l.unit_id === u.id);
    return `<div class="lessons"><div class="unit-h"><b>${W} ${u.seq}: ${esc(u.title)}</b><span class="kicker">${nLessons(ls.length)}</span></div>
    ${ls.map(l => {
      const ok = openSet.has(l.id), pr = prog.get(l.id);
      return `<a class="lesson-row ${pr?.watched ? 'done' : ''}" href="lesson.html?id=${l.id}">
        <span class="n">${u.seq}.${l.seq}</span><span class="t">${esc(l.title)}</span>
        ${(() => { const w = track === 'tawjihi' ? ministryText(l.ministry) : null; return w && w.n ? `<span class="mchip" title="${esc(w.full)}">${esc(w.chip)}</span>` : ''; })()}${l.is_free ? '<span class="tag-free">مجاني</span>' : ''}
        ${pr?.best_score != null && pr.total ? `<span class="mono muted" style="font-size:13px">${pr.best_score}/${pr.total}</span>` : ''}
        ${ok ? GO : `<span class="lock">${LOCK}<span class="lt">للمشتركين</span></span>`}</a>`;
    }).join('')}</div>`;
  }).join('');
}
