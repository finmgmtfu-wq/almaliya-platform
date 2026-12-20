import { sb, session } from './sb.js';
import { $, $$, esc, tabbar, toast } from './ui.js';
import { ministryText } from './ui.js';
import { studentContext, saveProgress } from './student.js';
import DOMPurify from 'https://cdn.jsdelivr.net/npm/dompurify@3.1.6/+esm';
import { renderExplain, renderPreview } from './explain.js';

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

const ICON = {
  goal: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
  note: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>',
  quiz: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/></svg>',
  lock: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
};
const ARROW = '<span class="ar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>';
const TR = { tawjihi: 'التوجيهي', school: 'الثقافة المالية', uni: 'الجامعة' };

async function main() {
  if (ctx) tabbar('app.html');
  const { data: L } = await sb.from('lessons').select('id,seq,title,pages,is_free,unit_id,ministry,units(id,seq,title,track,grade,course)').eq('id', id).maybeSingle();
  if (!L) { m.innerHTML = '<div class="locked"><b style="font-size:22px">لم نجد هذا الدرس</b><p class="muted">ربما تغيّر رابطه. يمكنك العودة إلى قائمة الدروس.</p><a class="btn solid" href="courses.html">قائمة الدروس</a></div>'; return; }
  document.title = L.title + ' — المالية ببساطة';
  const [{ data: C }, { data: Q }, { data: sib }] = await Promise.all([
    sb.from('lesson_content').select('*').eq('lesson_id', id).maybeSingle(),
    sb.from('questions').select('*').eq('lesson_id', id).order('seq'),
    sb.from('lessons').select('id,seq').eq('unit_id', L.unit_id).order('seq')
  ]);
  const u = L.units;
  const unitWord = u.track === 'uni' ? 'الفصل' : 'الوحدة';
  const idx = (sib || []).findIndex(x => x.id === id);
  const prev = sib?.[idx - 1], next = sib?.[idx + 1];
  const crumb = `<div class="crumb"><a href="courses.html?t=${u.track}${u.track === 'school' ? '&g=' + u.grade : ''}${u.course ? '&c=' + u.course : ''}">${TR[u.track]}</a><span>/</span><span>${unitWord} ${u.seq}: ${esc(u.title)}</span>${L.pages ? `<span>· ص ${esc(L.pages)}</span>` : ''}</div>`;

  if (!C) {
    const { data: acc } = await sb.rpc('has_lesson_access', { p_lesson: id });
    if (acc) { // مفتوح لكن المحتوى قيد الإعداد
      m.innerHTML = `${crumb}<h1>${esc(L.title)}</h1>
        <div class="locked"><div class="tile">${ICON.note}</div><b style="font-size:24px;color:var(--green)">نُعِدّ هذا الدرس الآن</b>
        <p class="muted" style="max-width:480px;margin:10px auto 22px">سيُضاف الشرح المصوّر والملخّص والاختبار قريبًا. وإلى ذلك الحين، يمكنك متابعة الدروس الجاهزة.</p>
        <a class="btn solid" href="courses.html?t=${u.track}${u.course ? '&c=' + u.course : ''}">العودة إلى الدروس</a></div>`;
      return;
    }
    // الدرس الثاني من كل وحدة: معاينة (فهرس + الفكرة الأولى + 3 أسئلة)
    const ctaHref = s ? 'pricing.html?v=' + (u.track === 'tawjihi' ? 't09' : u.track) + (u.course ? '&c=' + u.course : '') : 'login.html?mode=signup&next=pricing.html';
    if (L.seq === 2) {
      const { data: P } = await sb.rpc('lesson_preview', { p_lesson: id });
      if (P && P.first) {
        m.innerHTML = `${crumb}<h1>${esc(L.title)}</h1><div class="x-prevnote">${ICON.lock.replace('width="30" height="30"', 'width="18" height="18"')} معاينة مجانية: الفكرة الأولى من هذا الدرس مفتوحة لك</div><div id="xp"></div>
          <div class="navl">${prev ? `<a class="btn" href="lesson.html?id=${prev.id}">→ الدرس السابق</a>` : '<span></span>'}${next ? `<a class="btn" href="lesson.html?id=${next.id}">الدرس التالي ←</a>` : '<span></span>'}</div>`;
        renderPreview($('#xp'), P, { cta: ctaHref, ctaText: s ? 'اطّلع على الباقات وأكمل الدرس' : 'أنشئ حسابًا مجانيًا', unitWord });
        return;
      }
    }
    // مقفول
    m.innerHTML = `${crumb}<h1>${esc(L.title)}</h1>
      <div class="locked"><div class="tile">${ICON.lock}</div><b style="font-size:24px;color:var(--green)">هذا الدرس متاح للمشتركين</b>
      <p class="muted" style="max-width:480px;margin:10px auto 22px">الدرس الأول من كل ${unitWord} مجاني. اشترك لتفتح هذا الدرس مع ملخّصه واختباره، وتتابع تقدّمك درسًا بعد درس.</p>
      <a class="cta" href="${s ? 'pricing.html?v=' + (u.track === 'tawjihi' ? 't09' : u.track) + (u.course ? '&c=' + u.course : '') : 'login.html?mode=signup&next=pricing.html'}">${s ? 'اطّلع على الباقات' : 'أنشئ حسابًا مجانيًا'} ${ARROW}</a></div>
      <div class="navl">${prev ? `<a class="btn" href="lesson.html?id=${prev.id}">→ الدرس السابق</a>` : '<span></span>'}${next ? `<a class="btn" href="lesson.html?id=${next.id}">الدرس التالي ←</a>` : '<span></span>'}</div>`;
    return;
  }
  const src = embed(C.video_url);
  const outcomes = Array.isArray(C.outcomes) ? C.outcomes : [];
  const mw = u.track === 'tawjihi' ? ministryText(L.ministry) : null;
  const videoHTML = `<div class="video">${src ? (src.startsWith('video:') ? `<video src="${esc(src.slice(6))}" controls controlslist="nodownload" playsinline></video>`
      : `<iframe src="${esc(src)}" title="${esc(L.title)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`)
      : '<div class="ph"><div><b style="font-size:20px;color:#fff">فيديو الدرس قيد الإعداد</b><br>ابدأ الآن بالشرح المكتوب والاختبار، فهما يكفيانك لبداية قوية.</div></div>'}</div>`;
  const outcomesHTML = outcomes.length ? `<h2 class="sec-t"><i>${ICON.goal}</i>في نهاية الدرس ستكون قادرًا على</h2><ul class="goals">${outcomes.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : '';
  const tail = `${ctx ? '<p style="margin:24px 0"><button class="btn done-btn" id="watched">✓ أنهيت هذا الدرس</button></p>' : ''}
    <div class="navl">${prev ? `<a class="btn" href="lesson.html?id=${prev.id}">→ الدرس السابق</a>` : '<span></span>'}${next ? `<a class="btn solid" href="lesson.html?id=${next.id}">الدرس التالي ←</a>` : '<span></span>'}</div>
    ${!s ? `<div class="card dark" style="padding:26px;display:flex;gap:18px;align-items:center;justify-content:space-between;flex-wrap:wrap"><div><b style="font-size:20px">أعجبك الدرس؟</b><p style="margin:4px 0 0;color:#D5E6D8">أنشئ حسابًا مجانيًا ليُحفظ تقدّمك ونتائج اختباراتك.</p></div><a class="cta" href="login.html?mode=signup&next=${encodeURIComponent('lesson.html?id=' + id)}">أنشئ حسابك ${ARROW}</a></div>` : ''}`;
  const head = `${crumb}<h1>${esc(L.title)}</h1>
    ${mw ? `<div class="mw ${mw.n ? '' : 'zero'}"><span class="b">${esc(mw.n ? String(mw.n) : '0')}</span><span>${esc(mw.full)}</span></div>` : ''}`;
  let titles = null;
  if (C.explain && Array.isArray(C.explain.chunks) && C.explain.chunks.length) {
    m.innerHTML = `${head}<div id="xh"></div>${tail}`;
    const who = ctx ? (ctx.learner?.name || ctx.p?.full_name || '') : '';
    ({ titles } = renderExplain($('#xh'), C.explain, { lessonId: id, questions: Q || [], outcomesHTML, videoHTML, learner: who }));
  } else {
    m.innerHTML = `${head}${videoHTML}${outcomesHTML}
    ${C.summary_html ? `<h2 class="sec-t"><i>${ICON.note}</i>الملخّص</h2><div class="summary">${DOMPurify.sanitize(C.summary_html)}</div>` : ''}
    <div id="quiz"></div>${tail}`;
  }
  $('#watched')?.addEventListener('click', async (e) => { e.target.disabled = true; e.target.classList.add('on'); await saveProgress(ctx, id, { watched: true }); toast('أحسنت، سُجّل إنهاؤك للدرس ✓'); });
  if (Q?.length) {
    let extra = [];
    if (prev && titles) { const { data: PQ } = await sb.from('questions').select('*').eq('lesson_id', prev.id); extra = [...(PQ || [])].sort(() => Math.random() - .5).slice(0, 2).map(q => ({ ...q, old: true })); }
    quiz(Q, titles, extra);
  }
}

function quiz(ALL, titles = null, extra = []) {
  const box = $('#x-quiz') || $('#quiz');
  const N = Math.min(10, ALL.length);
  const draw10 = () => [...[...ALL].sort(() => Math.random() - .5).slice(0, N - extra.length), ...extra];
  let Q = draw10(), i = 0, score = 0;
  const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
  box.innerHTML = `<h2 class="sec-t"><i>${ICON.quiz}</i>اختبر فهمك · ${N} أسئلة</h2><p class="muted" style="margin:-6px 0 12px;font-size:15px">تُسحب الأسئلة في كل مرة من بنك يضمّ ${ALL.length} سؤالًا. الخطأ هنا جزء من التعلّم، فاقرأ الشرح بعد كل إجابة.</p><div class="bar" style="margin-bottom:14px"><i id="qb"></i></div><div class="sheet q" id="qc"></div>`;
  const show = () => {
    $('#qb').style.width = Math.round(i / Q.length * 100) + '%';
    const q = Q[i], c = $('#qc');
    if (!q) {
      const r = score / Q.length, deg = Math.round(r * 360);
      const msg = r >= .8 ? ['عمل متقن!', 'جهدك في المذاكرة يظهر في نتيجتك. انتقل إلى الدرس التالي، أو جرّب اختبارًا جديدًا لتثبيت ما تعلّمته.']
        : r >= .5 ? ['تقدّم جيد', 'أنت في الطريق الصحيح. راجع الأسئلة التي أخطأت فيها؛ فهي أكثر ما يعلّمك، ثم جرّب اختبارًا جديدًا.']
        : ['لم تتقن هذا الدرس بعد', 'وهذا طبيعي في بداية التعلّم. أعد مشاهدة الفيديو، واقرأ الملخّص بتمهّل، ثم جرّب اختبارًا جديدًا، وستلاحظ الفرق.'];
      c.innerHTML = `<div class="score"><div class="ring" style="background:conic-gradient(var(--green) ${deg}deg,#EDEADF 0)"><span style="background:#fff;width:92px;height:92px;border-radius:50%;display:grid;place-items:center">${score}/${Q.length}</span></div>
        <div style="flex:1;min-width:220px"><b style="font-size:24px;color:var(--green)">${msg[0]}</b><p style="margin:6px 0 16px">${msg[1]}</p>
        <button class="btn solid" id="again">اختبار جديد (${N} أسئلة أخرى)</button></div></div>`;
      $('#again').onclick = () => { Q = draw10(); i = 0; score = 0; show(); };
      if (ctx) saveProgress(ctx, id, { last_score: score, total: Q.length, watched: true });
      return;
    }
    const opts = Array.isArray(q.options) ? q.options : [];
    c.innerHTML = `<div style="display:flex;justify-content:space-between" class="kicker"><span>السؤال ${i + 1} من ${Q.length}</span><span class="muted">${q.old ? 'سؤال من الدرس السابق للتذكّر' : esc(q.difficulty || '')}</span></div>
      <p style="font-size:18px;font-weight:600;margin:12px 0 18px;line-height:1.8">${esc(q.stem)}</p>
      ${opts.map((o, k) => `<button class="opt" data-k="${k}"><span class="k">${letters[k] || k + 1})</span><span>${esc(o)}</span></button>`).join('')}
      <div id="ex"></div>`;
    $$('.opt', c).forEach(b => b.onclick = () => {
      const k = +b.dataset.k, right = k === q.correct;
      if (right) score++;
      $$('.opt', c).forEach(x => { x.disabled = true; if (+x.dataset.k === q.correct) x.classList.add('right'); });
      if (!right) b.classList.add('wrong');
      $('#ex').innerHTML = `<div class="explain ${right ? '' : 'bad'}"><b>${right ? 'إجابة صحيحة، أحسنت.' : 'ليست هذه الإجابة، والخطأ فرصة للتعلّم. الإجابة الصحيحة: ' + esc(opts[q.correct] ?? '')}</b>${q.explanation ? '<br>' + esc(q.explanation) : ''}${!right && titles && !q.old && titles[q.chunk] != null ? `<br><a class="lnk" href="#idea-${q.chunk + 1}">راجع الفكرة ${q.chunk + 1}: ${esc(titles[q.chunk])} ↑</a>` : ''}</div>
        <button class="btn solid" id="nx">${i + 1 < Q.length ? 'السؤال التالي ←' : 'اعرض النتيجة'}</button>`;
      $('#nx').onclick = () => { i++; show(); };
      $('#nx').focus();
    });
  };
  show();
}
