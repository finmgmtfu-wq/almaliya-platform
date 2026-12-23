import { sb } from './sb.js';
import { $, $$, esc, priceOf, num, focusCached } from './ui.js';

const ARROW = '<span class="ar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>';
const PLUS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const GR = { 7: 'السابع', 8: 'الثامن', 9: 'التاسع', 10: 'العاشر', 11: 'الحادي عشر', 12: 'الثاني عشر' };

// ===== الأسئلة المتكرّرة =====
// ===== تخصيص الرئيسية حسب مسار الطالب (المسجّل أو الزائر الذي اختار) =====
const FT = focusCached();
const HERO = {
  uni: { imgs: ['sahm-photo.webp', 'paths/uni.webp', 'plans-clean/uni_course.webp'], chip: 'الفصل الأول من كل مساق مجاني',
    stats: [['مجانًا', 'الفصل الأول<br>من كل مساق'], ['', 'مساقات في المحاسبة<br>والمالية'], ['مباشر', 'بثّ لحلّ تمارين<br>المساق']] },
  school: { imgs: ['sahm-photo.webp', 'hero/fam.webp', 'paths/school.webp'], chip: 'الدرس الأول من كل وحدة مجاني',
    stats: [['49', 'درسًا مشروحًا<br>للصفوف 7–11'], ['2730', 'سؤالًا مع تفسير<br>كل إجابة'], ['5', 'صفوف من السابع<br>إلى الحادي عشر']] },
  tawjihi: { imgs: ['sahm-photo.webp', 'hero/t09.webp', 'paths/tawjihi.webp'], chip: 'الدرس الأول من كل وحدة مجاني',
    stats: [['14', 'درسًا للفصل الأول<br>وفق الطبعة الجديدة'], ['420', 'سؤالًا على<br>نمط الوزارة'], ['50', 'فقرة في<br>الامتحان التجريبي']] }
};
if (FT && HERO[FT]) {
  $$(`[data-x-${FT}]`).forEach(el => { el.textContent = el.getAttribute(`data-x-${FT}`); });
  const H = HERO[FT];
  $$('.hero .fr img').forEach((im, i) => { if (H.imgs[i]) im.src = 'assets/img/' + H.imgs[i]; });
  const fc = $('#fchip'); if (fc) fc.lastChild.textContent = H.chip;
  $('#hstats').innerHTML = H.stats.map(([b, t], i) => `<div class="hstat in" style="animation-delay:${.3 + i * .1}s"><b data-k="${i}">${b}</b><span>${t}</span></div>`).join('');
  if (FT === 'uni') sb.from('courses').select('code', { count: 'exact', head: true }).eq('active', true).then(({ count }) => { const b = $('#hstats b[data-k="1"]'); if (b) b.textContent = count || 1; });
}
$$('[data-pick]').forEach(b => b.onclick = () => { try { localStorage.setItem('mb_trk', b.dataset.pick); } catch (e) {} location.reload(); });
$$('.pcard[data-trk]').forEach(a => a.addEventListener('click', () => { try { localStorage.setItem('mb_trk', a.dataset.trk); } catch (e) {} }));

const FAQ0 = [
  ['كيف أشترك وأدفع؟', 'تختار باقتك، ثم تحوّل المبلغ عبر CliQ وترفع صورة الإيصال، فنفعّل اشتراكك خلال 15 دقيقة. وسيتوفّر الدفع بالبطاقة قريبًا.'],
  ['هل توجد دروس مجانية؟', 'نعم. الدرس الأول من كل وحدة متاح للجميع مع ملخّصه واختباره، حتى قبل إنشاء حساب.'],
  ['على كم جهاز أستطيع الدخول؟', 'يفتح حسابك على أيّ جهاز، غير أنّ كلّ ملف طالب يعمل على جهاز واحد في الوقت نفسه.'],
  ['هل الشرح وفق المنهاج الجديد؟', 'الدروس مبنيّة على أحدث طبعة من كتب المنهاج الأردني، ودروس التكميلي مبنيّة على طبعة 2025 الخاصّة به.'],
  ['ماذا أفعل إذا لم أفهم فكرة ما؟', 'هذا جزء طبيعي من التعلّم. أعد مشاهدة الفيديو، واقرأ شرح الإجابات في الاختبار، ثم احضر البثّ المباشر لنحلّ أسئلتك معًا.']
];
const FAQ_SCHOOL = [
  ['ما الصفوف المشمولة؟', 'الثقافة المالية للصفوف من السابع إلى الحادي عشر، والدروس مرتّبة كما في الكتاب المدرسي.'],
  ['هل أستطيع التجربة قبل الاشتراك؟', 'نعم. الدرس الأول من كل وحدة مجاني كاملًا مع أسئلته، ويُعرض لك جزء من الدرس الثاني كذلك.'],
  ['عندي إخوة في صفوف مختلفة، فماذا نفعل؟', 'باقة العائلة تتّسع لثلاثة طلاب في حساب واحد، ويختار كلّ طالب صفّه، ويرى نتائجه وحده.'],
  ['كيف يدفع وليّ الأمر؟', 'يختار الباقة، ثم يحوّل المبلغ عبر CliQ ويرفع صورة الإيصال، فنفعّل الاشتراك خلال 15 دقيقة.'],
  ['أخطأت في السؤال، فماذا أفعل؟', 'لا بأس، فالخطأ جزء من التعلّم. لكلّ سؤال محاولة ثانية وتفسير للإجابة، وتستطيع إعادة الاختبار متى شئت.']
];
const FAQ_UNI = [
  ['هل يناسب الشرح مساق جامعتي؟', 'المساقات مبنيّة على الموضوعات الأساسية التي تُدرَّس في الجامعات، ومرتّبة فصلًا بعد فصل، فتجد فيها مادّة مساقك أيًّا كانت جامعتك.'],
  ['هل يوجد محتوى مجاني؟', 'نعم. الفصل الأول من كل مساق متاح كاملًا مع تمارينه.'],
  ['كيف أشترك وأدفع؟', 'تختار المساق أو الفصل، ثم تحوّل المبلغ عبر CliQ وترفع صورة الإيصال، فنفعّل اشتراكك خلال 15 دقيقة.'],
  ['على كم جهاز أستطيع الدخول؟', 'يفتح حسابك على أيّ جهاز، غير أنّ الحساب يعمل على جهاز واحد في الوقت نفسه.'],
  ['ماذا أفعل إذا لم أفهم فكرة ما؟', 'اقرأ تفسير إجابات التمارين، ثم احضر البثّ المباشر لنحلّ أسئلتك معًا.']
];
const FAQ_T = [
  FAQ0[0],
  ['هل يناسب الشرح جيل 2009 والتكميلي 2008؟', 'الدروس مبنيّة على الطبعة الجديدة من الكتاب لجيل 2009، ونوضّح لطلبة التكميلي ما يختلف في طبعتهم.'],
  ['كيف أعرف الدروس الأهمّ للامتحان؟', 'بجانب كلّ درس وزنه في امتحان الوزارة السابق، فتعرف أين تركّز جهدك، ثم تتدرّب على أسئلة بنمط الوزارة.'],
  FAQ0[1], FAQ0[4]
];
const FAQ = FT === 'school' ? FAQ_SCHOOL : FT === 'uni' ? FAQ_UNI : FT === 'tawjihi' ? FAQ_T : FAQ0;
$('#faq').innerHTML = FAQ.map(([q, a], i) => `<div class="q${i === 0 ? ' open' : ''}"><button type="button" aria-expanded="${i === 0}">${esc(q)}<i>${PLUS}</i></button><div class="a"><div>${esc(a)}</div></div></div>`).join('');
$$('#faq .q button').forEach(b => b.onclick = () => { const q = b.parentElement; const o = q.classList.toggle('open'); b.setAttribute('aria-expanded', o); });

// ===== جرّب بنفسك: سحب وإفلات، أو ضغط ثم ضغط =====
const answer = { car: 'dr', bank: 'cr' };
const label = { car: 'ح/ السيارة', bank: 'ح/ البنك' };
const UNI_TRY = FT === 'uni';
if (UNI_TRY) {
  label.car = 'ح/ اللوازم'; label.bank = 'ح/ الدائنين';
  const q = $('#tryQ'); if (q) q.textContent = 'اشترت منشأةٌ لوازم مكتبية بمبلغ 10,000 دينار على الحساب. اسحب كلّ حساب إلى جهته الصحيحة، أو اضغط عليه ثم اضغط على الجهة.';
  $$('.acc-pill').forEach(p => { p.textContent = label[p.dataset.acc]; });
}
let picked = null; const placed = {};
const msg = $('#tryMsg');
function say(t, c) { msg.textContent = t; msg.style.color = c; }
function place(acc, side, dropEl) {
  if (!acc || placed[acc]) return;
  if (answer[acc] !== side) {
    dropEl.classList.remove('shake'); void dropEl.offsetWidth; dropEl.classList.add('shake');
    say(UNI_TRY ? (acc === 'car' ? 'فكّر مرة أخرى: اللوازم أصل زاد لدى المنشأة، والأصل الذي يزيد يُسجَّل مدينًا.' : 'اقتربت! الشراء على الحساب يزيد الالتزامات، والالتزام الذي يزيد يُسجَّل دائنًا.') : (acc === 'car' ? 'فكّر مرة أخرى: السيارة دخلت إلى الشركة، والأصل الذي يزيد يُسجَّل في الجانب المدين.' : 'اقتربت! المبلغ خرج من البنك، والأصل الذي ينقص يُسجَّل في الجانب الدائن.'), 'var(--orange2)');
    return;
  }
  dropEl.textContent = (side === 'dr' ? 'من ' : 'إلى ') + label[acc];
  dropEl.classList.add('ok'); placed[acc] = true;
  $(`.acc-pill[data-acc="${acc}"]`).disabled = true; $(`.acc-pill[data-acc="${acc}"]`).style.opacity = .4;
  if (placed.car && placed.bank) { say('أحسنت! القيد متوازن: مدين 10,000 = دائن 10,000. هكذا يفكّر المحاسب.', 'var(--green)'); $('#tTotal').style.opacity = 1; }
  else say('خطوة صحيحة، أكمل الطرف الآخر.', 'var(--green)');
}
$$('.acc-pill').forEach(p => {
  p.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', p.dataset.acc));
  p.addEventListener('click', () => { picked = p.dataset.acc; $$('.acc-pill').forEach(x => x.classList.toggle('on', x === p)); });
});
$$('.drop').forEach(d => {
  d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('over'); });
  d.addEventListener('dragleave', () => d.classList.remove('over'));
  d.addEventListener('drop', e => { e.preventDefault(); d.classList.remove('over'); place(e.dataTransfer.getData('text/plain'), d.dataset.side, d); });
  d.addEventListener('click', () => { if (picked) { place(picked, d.dataset.side, d); picked = null; $$('.acc-pill').forEach(x => x.classList.remove('on')); } });
});
$('#tryReset').onclick = () => {
  for (const k in placed) delete placed[k];
  $$('.drop').forEach(d => { d.classList.remove('ok'); d.textContent = 'أفلت الحساب هنا'; });
  $$('.acc-pill').forEach(p => { p.disabled = false; p.style.opacity = 1; p.classList.remove('on'); });
  $('#tTotal').style.opacity = .2; say('لا تقلق من الخطأ؛ كلّ محاولة تقرّبك من الفهم.', 'var(--mut)');
};

// ===== دروس مجانية (من قاعدة البيانات) =====
(async () => {
  const { data } = await sb.from('lessons').select('id,seq,title,unit_id,units(seq,title,track,grade)').eq('is_free', true).order('seq');
  const L = (data || []).filter(l => l.units);
  const pickOne = (t, g) => L.filter(l => l.units.track === t && (g == null || l.units.grade === g)).sort((a, b) => a.units.seq - b.units.seq)[0];
  const F = focusCached();
  const items = (F === 'tawjihi' ? [pickOne('tawjihi', 12)] : F === 'school' ? [pickOne('school', 9), pickOne('school', 7), pickOne('school', 11)] : F === 'uni' ? [pickOne('uni')] : [pickOne('tawjihi', 12), pickOne('school', 9) || pickOne('school'), pickOne('uni')]).filter(Boolean);
  const box = $('#cTxt'), imgs = $('#cImgs');
  if (!items.length) { box.innerHTML = '<h3>الدروس المجانية متاحة قريبًا</h3>'; return; }
  const ids = items.map(x => x.id);
  const { data: C } = await sb.from('lesson_content').select('lesson_id,outcomes').in('lesson_id', ids);
  const OC = new Map((C || []).map(c => [c.lesson_id, Array.isArray(c.outcomes) ? c.outcomes : []]));
  const meta = (l) => {
    const u = l.units;
    const who = u.track === 'tawjihi' ? 'التوجيهي' : u.track === 'school' ? `الصف ${GR[u.grade] || ''}` : 'الجامعة';
    const unitW = u.track === 'uni' ? 'الفصل' : 'الوحدة';
    const oc = OC.get(l.id)?.[0];
    return { img: `assets/img/paths/${u.track}.webp`, kick: `درس مجاني · ${who}`, title: l.title,
      desc: oc ? `من أهداف الدرس: ${oc}` : `الدرس الأول من ${unitW} «${u.title}»: شرح مصوّر، وملخّص، واختبار قصير مع شرح كل إجابة.` };
  };
  const M = items.map(meta);
  imgs.innerHTML = M.map((m, i) => `<img src="${m.img}" alt="" style="opacity:${i ? 0 : 1}" ${i ? 'loading="lazy"' : ''}>`).join('');
  let k = 0, timer;
  const show = (n) => {
    k = (n + M.length) % M.length; const m = M[k];
    $$('#cImgs img').forEach((im, i) => { im.style.opacity = i === k ? 1 : 0; im.classList.toggle('on', i === k); });
    box.innerHTML = `<div class="fade" style="display:flex;flex-direction:column;gap:16px"><span class="kicker">${esc(m.kick)}</span><h3>${esc(m.title)}</h3><p>${esc(m.desc)}</p>
      <a class="cta sm" style="align-self:flex-start" href="lesson.html?id=${items[k].id}">افتح الدرس ${ARROW}</a></div>`;
    $('#cCnt').textContent = `${k + 1} / ${M.length}`;
    clearInterval(timer); timer = setInterval(() => show(k + 1), 7000);
  };
  $('#cNext').onclick = () => show(k + 1); $('#cPrev').onclick = () => show(k - 1);
  show(0);
})();

// ===== البث القادم =====
(async () => {
  const { data } = await sb.from('live_sessions').select('title,starts_at').gt('starts_at', new Date().toISOString()).order('starts_at').limit(1);
  const next = data?.[0];
  if (!next) { $('#cd').classList.add('hidden'); $('#liveNone').classList.remove('hidden'); return; }
  $('#liveTitle').textContent = `${next.title}. يبدأ البثّ القادم بعد:`;
  const t = new Date(next.starts_at).getTime(), b = $$('#cd b');
  const tick = () => {
    const s = Math.max(0, Math.floor((t - Date.now()) / 1000));
    [s % 60, Math.floor(s / 60) % 60, Math.floor(s / 3600) % 24, Math.floor(s / 86400)].forEach((x, i) => b[i].textContent = String(x).padStart(2, '0'));
  };
  tick(); setInterval(tick, 1000);
})();

// ===== الباقات + شريط العرض =====
(async () => {
  const { data } = await sb.from('plans').select('*').in('code', ['sc_family', 't09_full', 'uni_course', 't09_first100']).eq('active', true);
  const by = Object.fromEntries((data || []).map(p => [p.code, p]));
  const off = by.t09_first100;
  if (off && (!focusCached() || focusCached() === 'tawjihi')) {
    const { data: n } = await sb.rpc('plan_buyers', { p_code: 't09_first100' });
    if (!off.max_buyers || (n || 0) < off.max_buyers) {
      const bar = $('#offerBar');
      bar.innerHTML = `باب التسجيل مفتوح: عرض أول ${off.max_buyers || ''} مشترك من جيل 2009 بـ ${num(off.price_jod)} د.أ${off.old_price_jod ? ` بدلًا من ${num(off.old_price_jod)}` : ''}<a href="pricing.html">اطّلع على العرض</a>`;
      bar.classList.remove('hidden');
    }
  }
  const LBL = { sc_family: 'الثقافة المالية 7–11', t09_full: 'التوجيهي · جيل 2009', uni_course: 'الجامعة' };
  const F = focusCached();
  const cards = ['sc_family', 't09_full', 'uni_course'].map(c => by[c]).filter(Boolean).filter(p => !F || p.track === F);
  $('#plans').innerHTML = cards.map(p => {
    const ft = p.code === 't09_full', pr = priceOf(p);
    return `<div class="pl ${ft ? 'ft' : ''} reveal in">${ft && p.badge ? `<span class="tag">${esc(p.badge)}</span>` : ''}<span class="muted" style="font-size:14px">${esc(LBL[p.code])}</span>
      <h3 style="font-size:24px">${esc(p.title)}</h3><div class="pr"><b>${num(pr.v)}</b><span>${pr.cur}</span>${p.old_price_jod ? `<s>${num(p.old_price_jod)}</s>` : ''}</div>
      <ul>${(p.features || []).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      ${ft ? `<a class="cta block" style="margin-top:auto" href="pricing.html?v=t09">اشترك الآن ${ARROW}</a>` : `<a class="pill" style="margin-top:auto" href="pricing.html?v=${p.track}">اختر الباقة</a>`}</div>`;
  }).join('') || '<p class="muted">ستظهر الباقات قريبًا.</p>';
})();

// ===== تحدّي المصروف (مسار المدرسة) =====
(function game() {
  const st = $('#gStage'); if (!st) return;
  const ITEMS = [
    ['🥪', 'سندويشة الاستراحة', 0.75, 'need', 'الطعام حاجة أساسية لا تستغني عنها في يومك المدرسي.'],
    ['🎮', 'شحن جواهر للعبتك', 2.00, 'want', 'ممتعة، لكنّك تستطيع أن تعيش من دونها أو تؤجّلها.'],
    ['🚌', 'مواصلات الأسبوع', 1.50, 'need', 'من دونها لن تصل إلى مدرستك، فهي حاجة.'],
    ['🥤', 'مشروب غازي وشيبس', 0.75, 'want', 'طعمها لذيذ، لكنّها ليست ضرورية لصحّتك أو دراستك.'],
    ['📓', 'دفتر وأقلام للمدرسة', 1.00, 'need', 'أدوات الدراسة حاجة؛ من دونها لا تستطيع أن تتعلّم.'],
    ['📱', 'غطاء جديد للجوال', 1.50, 'want', 'غطاؤك القديم يؤدّي الغرض، فالجديد رغبة.']
  ];
  const WALLET = 5, GOAL = 12;
  const f2 = (n) => n.toFixed(2);
  let i = 0, res = [];
  function sortView(msg = '', cls = '') {
    const it = ITEMS[i];
    st.innerHTML = `<div class="gtop"><span>المشترى ${i + 1} من ${ITEMS.length}</span><span class="dots">${ITEMS.map((_, k) => `<i class="${k < res.length ? (res[k] ? 'ok' : 'no') : k === i ? 'cur' : ''}"></i>`).join('')}</span></div>
      <div class="gcard ${cls}" id="gCard"><div class="em">${it[0]}</div><b>${it[1]}</b><span class="pr">${f2(it[2])} د.أ</span></div>
      <div class="gbtns"><button class="gb-need" data-a="need">حاجة<small>لا أستغني عنها</small></button><button class="gb-want" data-a="want">رغبة<small>يمكن تأجيلها</small></button></div>
      <p class="gmsg">${msg}</p>`;
    $$('.gbtns button', st).forEach(b => b.onclick = () => choose(b.dataset.a));
  }
  let tried = false;
  function choose(a) {
    const it = ITEMS[i], card = $('#gCard');
    if (a !== it[3] && !tried) {
      tried = true; card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      $('.gmsg', st).innerHTML = `<span style="color:var(--orange2)">فكّر مرة أخرى 🤔 اسأل نفسك: هل أستطيع أن أعيش يومي من دونها؟</span>`;
      return;
    }
    res.push(!tried); tried = false;
    card.classList.add(it[3] === 'need' ? 'out-r' : 'out-l');
    $$('.gbtns button', st).forEach(b => b.disabled = true);
    $('.gmsg', st).innerHTML = `<span style="color:var(--green)">${res[res.length - 1] ? 'صحيح! ' : ''}${it[4]}</span>`;
    setTimeout(() => { i++; i < ITEMS.length ? sortView() : summary(); }, 1500);
  }
  function summary() {
    const needs = ITEMS.filter(x => x[3] === 'need'), wants = ITEMS.filter(x => x[3] === 'want');
    const nT = needs.reduce((a, x) => a + x[2], 0), wT = wants.reduce((a, x) => a + x[2], 0), left = WALLET - nT;
    const score = res.filter(Boolean).length;
    st.innerHTML = `<div class="gtop"><span>نتيجتك</span><span class="stars">${'⭐'.repeat(score)}${'☆'.repeat(ITEMS.length - score)}</span></div>
      <div class="bins"><div><b>الحاجات · ${f2(nT)} د.أ</b>${needs.map(x => `<span>${x[0]}</span>`).join('')}</div><div><b>الرغبات · ${f2(wT)} د.أ</b>${wants.map(x => `<span>${x[0]}</span>`).join('')}</div></div>
      <p class="gres">بعد الحاجات يبقى معك <b>${f2(left)} د.أ</b>، والرغبات كلّها تكلّف ${f2(wT)} د.أ. لن يكفيك المصروف لكلّ شيء، وهنا يبدأ التخطيط!</p>
      <button class="btn solid" id="gNext" style="align-self:flex-start">إلى الحصّالة 🐷</button>`;
    $('#gNext').onclick = () => jar(left);
  }
  function jar(left) {
    st.innerHTML = `<div class="gtop"><span>هدفك: سمّاعات لاسلكية 🎧</span><span>${GOAL} د.أ</span></div>
      <div class="jarw"><div class="jar"><i id="jFill"></i><em>🐷</em></div>
        <div style="flex:1"><label for="jRng" style="font-weight:700">كم تدّخر كلّ أسبوع؟ <b id="jVal" style="color:var(--green)"></b></label>
        <input type="range" class="rng" id="jRng" min="0.25" max="${left}" step="0.25" value="0.50"><p class="gres" id="jOut"></p></div></div>
      <p class="gmsg" id="jTip"></p>
      <button class="link" id="gAgain" type="button" style="align-self:flex-start">العب مرة أخرى</button>`;
    const r = $('#jRng'), upd = () => {
      const v = +r.value, w = Math.ceil(GOAL / v);
      $('#jVal').textContent = f2(v) + ' د.أ';
      $('#jOut').innerHTML = `تشتري السمّاعات بعد <b>${w}</b> ${w <= 10 && w > 2 ? 'أسابيع' : 'أسبوعًا'}، ويبقى لرغباتك ${f2(left - v)} د.أ كلّ أسبوع.`;
      $('#jFill').style.height = Math.min(100, Math.round(v / left * 100)) + '%';
      $('#jTip').textContent = v >= left ? 'ادّخرت كلّ الباقي: أسرع طريق إلى هدفك، لكن لا شيء لرغباتك هذا الأسبوع.' : v <= 0.5 ? 'ادّخار قليل يعني انتظارًا طويلًا. جرّب أن تزيده قليلًا.' : 'توازن جميل بين الادّخار والاستمتاع بمصروفك 👏';
    };
    r.oninput = upd; upd();
    $('#gAgain').onclick = () => { i = 0; res = []; sortView(); };
  }
  sortView('اختر: حاجة أم رغبة؟');
})();
