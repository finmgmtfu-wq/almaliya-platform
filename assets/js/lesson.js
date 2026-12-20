import { sb, session } from './sb.js';
import { $, $$, esc, tabbar, toast } from './ui.js';
import { studentContext, saveProgress } from './student.js';
import DOMPurify from 'https://cdn.jsdelivr.net/npm/dompurify@3.1.6/+esm';

const id = +new URLSearchParams(location.search).get('id');
const m = $('#main');
const s = await session();
const ctx = s ? await studentContext() : null;
if (s && !ctx) { /* onboarding */ } else main();

function embed(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    let yt = null;
    if (host === 'youtu.be') yt = u.pathname.slice(1);
    if (host.endsWith('youtube.com')) yt = u.searchParams.get('v') || (u.pathname.match(/\/(embed|shorts|live)\/([\w-]+)/) || [])[2];
    if (yt) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt)}?rel=0&modestbranding=1`;
    if (host === 'vimeo.com') return `https://player.vimeo.com/video/${u.pathname.split('/').filter(Boolean)[0]}`;
    if (host === 'player.vimeo.com' || host === 'iframe.mediadelivery.net') return url;
    if (host === 'drive.google.com') { const f = (u.pathname.match(/\/d\/([\w-]+)/) || [])[1]; if (f) return `https://drive.google.com/file/d/${f}/preview`; }
    if (/\.(mp4|webm)$/i.test(u.pathname)) return 'video:' + url;
  } catch (e) {}
  return null;
}

async function main() {
  if (ctx) tabbar('app.html');
  const { data: L } = await sb.from('lessons').select('id,seq,title,pages,is_free,unit_id,units(id,seq,title,track,grade)').eq('id', id).maybeSingle();
  if (!L) { m.innerHTML = '<p class="muted" style="padding:40px 0">الدرس مش موجود.</p>'; return; }
  document.title = L.title + ' — المالية ببساطة';
  const [{ data: C }, { data: Q }, { data: sib }] = await Promise.all([
    sb.from('lesson_content').select('*').eq('lesson_id', id).maybeSingle(),
    sb.from('questions').select('id,seq,stem,options,correct,explanation,difficulty').eq('lesson_id', id).order('seq'),
    sb.from('lessons').select('id,seq').eq('unit_id', L.unit_id).order('seq')
  ]);
  const u = L.units;
  const unitWord = u.track === 'uni' ? 'الفصل' : 'الوحدة';
  const idx = (sib || []).findIndex(x => x.id === id);
  const prev = sib?.[idx - 1], next = sib?.[idx + 1];

  if (!C) { // مقفول
    m.innerHTML = `<div class="kicker">${unitWord} ${u.seq} · ${esc(u.title)}</div><h1>${esc(L.title)}</h1>
      <div class="sheet" style="padding:26px;text-align:center"><p class="display" style="font-size:26px;margin:0 0 6px">🔒 هذا الدرس للمشتركين</p>
      <p class="muted">أول درس من كل ${unitWord} ببلاش. افتح الباقي بالاشتراك.</p>
      <a class="btn solid" href="${s ? 'pricing.html' : 'login.html?mode=signup'}">${s ? 'شوف الباقات' : 'افتح حساب ببلاش'}</a></div>`;
    return;
  }
  const src = embed(C.video_url);
  const outcomes = Array.isArray(C.outcomes) ? C.outcomes : [];
  m.innerHTML = `<div class="kicker">${unitWord} ${u.seq} · ${esc(u.title)}${L.pages ? ' · ص ' + esc(L.pages) : ''}</div>
    <h1>${esc(L.title)}</h1>
    <div class="video">${src ? (src.startsWith('video:') ? `<video src="${esc(src.slice(6))}" controls controlslist="nodownload" playsinline style="width:100%;height:100%"></video>`
      : `<iframe src="${esc(src)}" title="${esc(L.title)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`)
      : '<div class="ph"><div><b style="font-size:18px">فيديو الدرس بينزل قريباً</b><br>هلأ ابدأ بالملخص والاختبار.</div></div>'}</div>
    ${outcomes.length ? `<h2 class="display" style="font-size:26px;margin:30px 0 8px">بنهاية الدرس بتقدر:</h2><ul style="margin:0;padding-right:20px">${outcomes.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
    ${C.summary_html ? `<h2 class="display" style="font-size:26px;margin:30px 0 8px">الملخص</h2><div class="summary">${DOMPurify.sanitize(C.summary_html)}</div>` : ''}
    ${ctx ? '<p style="margin:22px 0"><button class="btn" id="watched">✓ خلّصت الدرس</button></p>' : ''}
    <div id="quiz"></div>
    <div class="navl">${prev ? `<a class="btn sm" href="lesson.html?id=${prev.id}">→ الدرس السابق</a>` : '<span></span>'}${next ? `<a class="btn sm solid" href="lesson.html?id=${next.id}">الدرس التالي ←</a>` : '<span></span>'}</div>
    ${!s ? '<div class="card" style="margin-bottom:40px">عجبك الدرس؟ <a href="login.html?mode=signup">افتح حساب ببلاش</a> عشان ينحفظ تقدّمك ونتايجك.</div>' : ''}`;
  $('#watched')?.addEventListener('click', async (e) => { e.target.disabled = true; await saveProgress(ctx, id, { watched: true }); toast('انحفظ ✓'); });
  if (Q?.length) quiz(Q);
}

function quiz(ALL) {
  const box = $('#quiz');
  const N = Math.min(10, ALL.length);
  const draw10 = () => [...ALL].sort(() => Math.random() - .5).slice(0, N);
  let Q = draw10(), i = 0, score = 0;
  const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
  box.innerHTML = `<h2 class="display" style="font-size:28px;margin:34px 0 4px">اختبر حالك · ${N} أسئلة</h2><p class="muted" style="margin:0 0 10px;font-size:14px">كل مرة بتنسحب أسئلة جديدة من بنك فيه ${ALL.length} سؤال.</p><div class="bar" style="margin-bottom:14px"><i id="qb"></i></div><div class="sheet q" id="qc"></div>`;
  const show = () => {
    $('#qb').style.width = Math.round(i / Q.length * 100) + '%';
    const q = Q[i], c = $('#qc');
    if (!q) {
      c.innerHTML = `<p class="kicker">النتيجة</p><p class="display" style="font-size:44px;margin:4px 0">${score} / ${Q.length}</p>
        <p>${score / Q.length >= .8 ? 'ممتاز! إنت جاهز للدرس الجاي.' : score / Q.length >= .5 ? 'منيح — راجع الأسئلة اللي غلطت فيها.' : 'راجع الملخص وجرّب مرة ثانية.'}</p>
        <button class="btn" id="again">اختبار جديد (${N} أسئلة ثانية)</button>`;
      $('#again').onclick = () => { Q = draw10(); i = 0; score = 0; show(); };
      if (ctx) saveProgress(ctx, id, { last_score: score, total: Q.length, watched: true });
      return;
    }
    const opts = Array.isArray(q.options) ? q.options : [];
    c.innerHTML = `<div class="kicker" style="display:flex;justify-content:space-between"><span>سؤال ${i + 1} من ${Q.length}</span><span>${esc(q.difficulty || '')}</span></div>
      <p style="font-size:18px;font-weight:600;margin:10px 0 16px">${esc(q.stem)}</p>
      ${opts.map((o, k) => `<button class="opt" data-k="${k}"><span class="k">${letters[k] || k + 1})</span><span>${esc(o)}</span></button>`).join('')}
      <div id="ex"></div>`;
    $$('.opt', c).forEach(b => b.onclick = () => {
      const k = +b.dataset.k, right = k === q.correct;
      if (right) score++;
      $$('.opt', c).forEach(x => { x.disabled = true; if (+x.dataset.k === q.correct) x.classList.add('right'); });
      if (!right) b.classList.add('wrong');
      $('#ex').innerHTML = `<div class="explain ${right ? '' : 'bad'}"><b>${right ? 'صح ✓' : 'مش هيك — الجواب الصح: ' + esc(opts[q.correct] ?? '')}</b>${q.explanation ? '<br>' + esc(q.explanation) : ''}</div>
        <button class="btn solid" id="nx">${i + 1 < Q.length ? 'السؤال الجاي ←' : 'شوف النتيجة'}</button>`;
      $('#nx').onclick = () => { i++; show(); };
      $('#nx').focus();
    });
  };
  show();
}
