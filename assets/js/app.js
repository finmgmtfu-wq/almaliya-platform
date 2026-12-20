import { sb } from './sb.js';
import { $, $$, esc, tabbar, TRACK, GRADE, fmtDate } from './ui.js';
import { studentContext, setLearner, loadProgress } from './student.js';

const ctx = await studentContext();
if (ctx) render();

async function render() {
  const { p } = ctx;
  if (p.is_admin) $('#adminLink').innerHTML = '<a class="btn sm" href="admin.html">لوحة الإدارة</a>';
  tabbar('app.html');
  const track = p.track;
  const name = ctx.learner?.name || (p.full_name || '').split(' ')[0] || 'طالبنا';
  const sub = track === 'tawjihi' ? (p.cohort === '2008' ? 'ح/ التوجيهي · تكميلي جيل 2008' : 'ح/ التوجيهي · جيل 2009')
    : track === 'school' ? `ح/ الثقافة المالية · الصف ${GRADE[ctx.grade]}` : 'ح/ الجامعة · مبادئ المحاسبة 1';

  // المحتوى
  let uq = sb.from('units').select('id,seq,title,grade').eq('track', track).order('seq');
  if (track !== 'uni') uq = uq.eq('grade', ctx.grade);
  const [{ data: units }, { data: open }, prog, { data: live }, { data: subs }] = await Promise.all([
    uq,
    sb.rpc('my_open_lessons', { p_track: track }),
    loadProgress(ctx),
    sb.from('live_sessions').select('id,title,starts_at,track').in('track', [track, 'all']).gt('starts_at', new Date(Date.now() - 3 * 3600e3).toISOString()).order('starts_at').limit(1),
    sb.from('subscriptions').select('id,plan_code,ends_at,status').eq('account_id', p.id).eq('status', 'active')
  ]);
  const unitIds = (units || []).map(u => u.id);
  const { data: lessons } = unitIds.length ? await sb.from('lessons').select('id,unit_id,seq,title,is_free').in('unit_id', unitIds).order('seq') : { data: [] };
  const openSet = new Set(open || []);
  const all = (lessons || []);
  const nextLesson = all.find(l => openSet.has(l.id) && !(prog.get(l.id)?.watched)) || all.find(l => openSet.has(l.id));
  const done = all.filter(l => prog.get(l.id)?.watched).length;
  const activeSubs = (subs || []).filter(s => !s.ends_at || new Date(s.ends_at) > new Date());

  const m = $('#main');
  m.innerHTML = `
  <section class="hello"><div class="kicker">${esc(sub)}</div><h1>أهلاً، ${esc(name)}.</h1></section>
  ${track === 'school' ? `<div id="learnerBar"></div><div class="kicker" style="margin:12px 0 8px">صفّك:</div><div class="grades" id="grades"></div>` : ''}
  ${live?.[0] ? `<a class="livecard dark" href="live.html" style="text-decoration:none"><img src="assets/img/sahm-photo.webp" alt="">
     <div><div class="mono" style="color:#ff8a7a;font-size:13px">● البث الجاي · ${esc(fmtDate(live[0].starts_at))}</div><b style="font-size:18px">${esc(live[0].title)}</b></div></a>` : ''}
  ${nextLesson ? `<a class="sheet cont" href="lesson.html?id=${nextLesson.id}" style="display:block;text-decoration:none">
     <div style="display:flex;justify-content:space-between" class="kicker"><span>كمّل من وين وقفت</span><span>${done} / ${all.length}</span></div>
     <b class="display" style="font-size:26px;display:block;margin:6px 0 12px">${esc(nextLesson.title)}</b>
     <div class="bar"><i style="width:${all.length ? Math.round(done / all.length * 100) : 0}%"></i></div>
     <div style="color:var(--red);font-weight:700;margin-top:10px">كمّل الدرس ←</div></a>` : ''}
  ${!activeSubs.length ? `<div class="card" style="margin:16px 0;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap">
     <span>إنت على الدروس المجانية. افتح كل الدروس والاختبارات.</span><a class="btn solid sm" href="pricing.html">شوف الباقات</a></div>` : ''}
  <div id="units"></div>
  <p class="muted" style="font-size:13px;margin-top:26px">لأي مشكلة: <a href="account.html">حسابي</a></p>`;

  // الصفوف وملفات العائلة
  if (track === 'school') {
    const g = $('#grades');
    for (const n of [7, 8, 9, 10, 11]) {
      const b = document.createElement('button'); b.textContent = String(n).padStart(2, '0'); b.className = n === ctx.grade ? 'on' : '';
      b.onclick = async () => {
        if (ctx.learner) { await sb.from('learners').update({ grade: n }).eq('id', ctx.learner.id); }
        else { await sb.from('profiles').update({ grade: n }).eq('id', p.id); }
        location.reload();
      };
      g.append(b);
    }
    if (ctx.learners.length) {
      $('#learnerBar').innerHTML = `<div class="seg" style="display:inline-flex">${['<button data-l="" class="' + (!ctx.learner ? 'on' : '') + '">صاحب الحساب</button>', ...ctx.learners.map(l => `<button data-l="${l.id}" class="${ctx.learner?.id === l.id ? 'on' : ''}">${esc(l.name)}</button>`)].join('')}</div>`;
      $$('#learnerBar button').forEach(b => b.onclick = () => { setLearner(b.dataset.l || null); location.reload(); });
    }
  }

  // الوحدات والدروس
  const U = $('#units');
  if (!units?.length) { U.innerHTML = '<p class="muted" style="margin-top:30px">الدروس بتنزل قريباً.</p>'; return; }
  U.innerHTML = units.map(u => {
    const ls = all.filter(l => l.unit_id === u.id);
    return `<div class="unit-h"><b class="display" style="font-size:22px">${track === 'uni' ? 'الفصل' : 'الوحدة'} ${u.seq}: ${esc(u.title)}</b><span class="kicker">${ls.length} دروس</span></div>
    ${ls.map(l => {
      const ok = openSet.has(l.id), pr = prog.get(l.id);
      return `<a class="lesson-row ${pr?.watched ? 'done' : ''}" href="${ok ? 'lesson.html?id=' + l.id : 'pricing.html'}">
        <span class="n">${u.seq}.${l.seq}</span><span class="t">${esc(l.title)}</span>
        ${l.is_free ? '<span class="tag-free">مجاني</span>' : ''}
        ${pr?.best_score != null && pr.total ? `<span class="mono muted" style="font-size:13px">${pr.best_score}/${pr.total}</span>` : ''}
        ${ok ? '<span>←</span>' : '<span class="lock">🔒 للمشتركين</span>'}</a>`;
    }).join('')}`;
  }).join('');
}
