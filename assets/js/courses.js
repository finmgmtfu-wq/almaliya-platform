// تصفّح الدروس للجميع، بلا حساب. للمشترك تنفتح الدروس التي اشترك فيها.
import { sb, session, profile } from './sb.js';
import { $, $$, esc, GRADE, nLessons, SEM, currentSemester, unitsOf, semSeg, focusOf, focusCached } from './ui.js';
import { ministryText } from './ui.js';

const qs = new URLSearchParams(location.search);
const s = await session();
const p = s ? await profile().catch(() => null) : null;
const FOCUS = p ? focusOf(p) : focusCached();
let track = FOCUS || (['tawjihi', 'school', 'uni'].includes(qs.get('t')) ? qs.get('t') : (p?.track || 'tawjihi'));
if (FOCUS) document.getElementById('tracks')?.classList.add('hidden');
let grade = +qs.get('g') || p?.grade || 9;
let sem = [1, 2].includes(+qs.get('s')) ? +qs.get('s') : currentSemester();
const { data: COURSES } = await sb.from('courses').select('code,title,kind,description').eq('active', true).order('sort');
let course = qs.get('c') || (() => { try { return localStorage.getItem('mb_course'); } catch { return null; } })() || 'acc1';
if (!(COURSES || []).some(c => c.code === course)) course = 'acc1';

const LOCK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const GO = '<span class="go"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>';
const TITLES = { tawjihi: 'التوجيهي · الثقافة المالية', school: 'الثقافة المالية', uni: 'الجامعة' };

function syncUrl() {
  const u = new URL(location.href); u.searchParams.set('t', track);
  if (track === 'school') u.searchParams.set('g', grade); else u.searchParams.delete('g');
  if (track === 'uni') u.searchParams.set('c', course); else u.searchParams.delete('c');
  if (track !== 'uni') u.searchParams.set('s', sem); else u.searchParams.delete('s');
  history.replaceState(null, '', u);
}

async function draw() {
  $$('#tracks button').forEach(b => b.classList.toggle('on', b.dataset.t === track));
  const gEl = $('#grades');
  gEl.classList.toggle('hidden', track === 'tawjihi');
  const C = (COURSES || []).find(c => c.code === course);
  $('#sems').classList.toggle('hidden', track === 'uni');
  semSeg($('#sems'), sem, (n) => { sem = n; draw(); });
  if (track === 'school') {
    gEl.innerHTML = [7, 8, 9, 10, 11].map(g => `<button type="button" data-g="${g}" class="${g === grade ? 'on' : ''}">${GRADE[g]}</button>`).join('');
    $$('#grades button').forEach(b => b.onclick = () => { grade = +b.dataset.g; draw(); });
  } else if (track === 'uni') {
    gEl.innerHTML = (COURSES || []).map(c => `<button type="button" data-c="${c.code}" class="${c.code === course ? 'on' : ''}">${esc(c.title)}</button>`).join('');
    $$('#grades button').forEach(b => b.onclick = () => { course = b.dataset.c; try { localStorage.setItem('mb_course', course); } catch {} draw(); });
  }
  $('#ttl').textContent = track === 'uni' ? (C?.title || 'الجامعة') : TITLES[track] + (track === 'school' ? ` · الصف ${GRADE[grade]}` : '') + ' · ' + SEM[sem];
  $('#desc').textContent = track === 'uni' ? (C?.description || '') : 'الدرس الأول من كل وحدة مجاني ومتاح للجميع. اختر مسارك، وابدأ من حيث تشاء.';
  $('#subLink').href = `pricing.html?v=${track === 'tawjihi' ? 't09' : track}${track === 'uni' ? '&c=' + course : ''}`;
  syncUrl();

  const L = $('#list'); L.innerHTML = '<p class="muted">جارٍ تحميل الدروس…</p>';
  const build = () => { const q = sb.from('units').select('id,seq,title,grade').eq('track', track).order('seq'); return track === 'uni' ? q.is('grade', null).eq('course', course) : q.eq('grade', track === 'tawjihi' ? 12 : grade); };
  const [{ data: units }, open] = await Promise.all([track === 'uni' ? build() : unitsOf(build, sem), s ? sb.rpc('my_open_lessons', { p_track: track }).then(r => r.data || []) : Promise.resolve([])]);
  const ids = (units || []).map(u => u.id);
  const { data: lessons } = ids.length ? await sb.from('lessons').select('id,unit_id,seq,title,pages,is_free,ministry').in('unit_id', ids).order('seq') : { data: [] };
  const openSet = new Set(open);
  if (!units?.length) {
    L.innerHTML = track !== 'uni' && sem === 2
      ? `<div class="card soon"><b style="font-size:20px;color:var(--green)">دروس الفصل الثاني قيد الإعداد</b><p class="muted" style="margin:6px 0 14px">نُعِدّ شروح الفصل الثاني وأسئلته على الطبعة الجديدة من الكتاب، وستُضاف تباعًا. وإلى ذلك الحين يمكنك مراجعة دروس الفصل الأول.</p><button class="btn solid" id="toS1" type="button">دروس الفصل الأول</button></div>`
      : '<div class="card">نعمل على إعداد دروس هذا المسار، وستُتاح قريبًا.</div>';
    $('#toS1')?.addEventListener('click', () => { sem = 1; draw(); });
    return;
  }
  const W = track === 'uni' ? 'الفصل' : 'الوحدة';
  L.innerHTML = units.map(u => {
    const ls = (lessons || []).filter(l => l.unit_id === u.id);
    return `<div class="lessons reveal in"><div class="unit-h"><b>${W} ${u.seq}: ${esc(u.title)}</b><span class="ucount">${nLessons(ls.length)}</span></div>
      ${ls.map(l => {
        const ok = l.is_free || openSet.has(l.id);
        return `<a class="lesson-row" href="lesson.html?id=${l.id}"><span class="n">${u.seq}.${l.seq}</span><span class="t">${esc(l.title)}</span>
          ${l.pages ? `<span class="muted pg" style="font-size:13px;white-space:nowrap">ص ${esc(l.pages)}</span>` : ''}
          ${(() => { const w = track === 'tawjihi' ? ministryText(l.ministry) : null; return w && w.n ? `<span class="mchip" title="${esc(w.full)}">${esc(w.chip)}</span>` : ''; })()}${l.is_free ? '<span class="tag-free">مجاني</span>' : ''}${ok ? GO : `<span class="lock">${LOCK}<span class="lt">للمشتركين</span></span>`}</a>`;
      }).join('') || '<div class="lesson-row muted">ستُضاف الدروس قريبًا.</div>'}</div>`;
  }).join('');
}
$$('#tracks button').forEach(b => b.onclick = () => { track = b.dataset.t; draw(); });
draw();
