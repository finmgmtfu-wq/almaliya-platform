import { sb, session, profile, here } from './sb.js';
import { $, $$, esc, priceOf, num, toast, errText, tabbar, GRADE, REGION, SEM, currentSemester, focusOf, focusCached } from './ui.js';
import { CLIQ_ALIAS, CLIQ_NAME, CARD_ENABLED } from './config.js';

const s = await session();
const p = s ? await profile() : null;
if (p) tabbar('pricing.html');

const ALL_TRACKS = [['t09', 'التوجيهي 2009', 'tawjihi'], ['t08', 'التكميلي 2008', 'tawjihi'], ['school', 'الثقافة المالية 7–11', 'school'], ['uni', 'الجامعة', 'uni']];
const FOCUS = p ? focusOf(p) : focusCached();
const TRACKS = FOCUS ? ALL_TRACKS.filter(t => t[2] === FOCUS) : ALL_TRACKS;
const qv = new URLSearchParams(location.search).get('v');
let view = TRACKS.some(t => t[0] === qv) ? qv : qv === 'tawjihi' ? 't09' : p ? (p.track === 'tawjihi' ? (p.cohort === '2008' ? 't08' : 't09') : p.track) : 't09';
if (!TRACKS.some(t => t[0] === view)) view = TRACKS[0][0];
let region = p?.region || 'jo';
const { data: COURSES } = await sb.from('courses').select('code,title,kind').eq('active', true).order('sort');
let course = new URLSearchParams(location.search).get('c') || (() => { try { return localStorage.getItem('mb_course'); } catch { return null; } })() || 'acc1';
let chosen = null, method = 'cliq';

const { data: plans } = await sb.from('plans').select('*').eq('active', true).order('sort');
const buyers = {};
for (const pl of plans || []) if (pl.max_buyers) { const { data } = await sb.rpc('plan_buyers', { p_code: pl.code }); buyers[pl.code] = data || 0; }

function seg() {
  $('#seg').classList.toggle('hidden', TRACKS.length < 2);
  $('#seg').innerHTML = TRACKS.map(([k, l]) => `<button data-k="${k}" class="${k === view ? 'on' : ''}">${l}</button>`).join('');
  $$('#seg button').forEach(b => b.onclick = () => { view = b.dataset.k; chosen = null; draw(); });
}
function regBar() {
  $('#reg').classList.toggle('hidden', view !== 'uni' || !!p);
  $('#reg').innerHTML = Object.entries(REGION).map(([k, l]) => `<button data-r="${k}" class="${k === region ? 'on' : ''}">${l}</button>`).join('');
  $$('#reg button').forEach(b => b.onclick = () => { region = b.dataset.r; draw(); });
  $('#crs').classList.toggle('hidden', view !== 'uni');
  $('#crs').innerHTML = (COURSES || []).map(c => `<button type="button" data-c="${c.code}" class="${c.code === course ? 'on' : ''}">${esc(c.title)}</button>`).join('');
  $$('#crs button').forEach(b => b.onclick = () => { course = b.dataset.c; chosen = null; try { localStorage.setItem('mb_course', course); } catch {} draw(); });
}
const IMGS = new Set(['t09_unit', 't09_full', 't09_first100', 'tk_unit', 'tk_intensive', 'tk_full', 'sc_grade', 'sc_family', 'uni_chapter', 'uni_course', 'uni_midterm']);
const imgOf = (pl) => IMGS.has(pl.code) ? pl.code : /^sc_g\d/.test(pl.code) ? 'sc_grade' : pl.track === 'uni' ? (pl.kind === 'chapter' ? 'uni_chapter' : 'uni_course') : 'uni_course';
const semNow = currentSemester();
const visible = () => (plans || []).filter(pl => pl.track === 'uni' || pl.semester == null || pl.semester === semNow || (pl.track === 'tawjihi' && semNow === 2)).filter(pl => view === 'school' ? pl.track === 'school' : view === 'uni' ? pl.track === 'uni' && (pl.course || 'acc1') === course
  : pl.track === 'tawjihi' && pl.cohort === (view === 't08' ? '2008' : '2009'))
  .filter(pl => !(pl.max_buyers && buyers[pl.code] >= pl.max_buyers))
  .filter(pl => !(pl.offer_ends_at && new Date(pl.offer_ends_at) < new Date()));

function cd(t) {
  let x = Math.max(0, Math.floor((new Date(t) - Date.now()) / 1000));
  return `${Math.floor(x / 86400)} يومًا و${String(Math.floor(x % 86400 / 3600)).padStart(2, '0')}:${String(Math.floor(x % 3600 / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
}

function draw() {
  seg(); regBar();
  $('#kick').textContent = 'الباقات · ' + TRACKS.find(t => t[0] === view)[1];
  const list = visible();
  if (view === 'school' && p?.grade) { const k = list.findIndex(x => x.grade === p.grade); if (k > 0) list.unshift(...list.splice(k, 1)); }
  const featIdx = view === 'school' ? list.findIndex(x => p?.grade ? x.grade === p.grade : x.pick_grades) : list.length >= 3 ? 1 : list.findIndex(x => x.badge);
  $('#cards').style.setProperty('--cols', Math.min(list.length || 1, 3));
  $('#cards').innerHTML = list.map((pl, i) => {
    const pr = priceOf(pl, region), feat = i === featIdx;
    const left = pl.max_buyers ? pl.max_buyers - (buyers[pl.code] || 0) : null;
    return `<article class="pc ${feat ? 'feat' : ''} ${chosen?.code === pl.code ? 'sel' : ''}" style="animation-delay:${i * .08}s">
      ${pl.badge ? `<span class="badge">${esc(pl.badge)}</span>` : p?.grade && pl.grade === p.grade ? '<span class="badge">صفّك</span>' : ''}
      <div class="img"><img src="assets/img/plans-clean/${esc(imgOf(pl))}.webp" alt="" loading="lazy"></div>
      <div class="in"><span class="muted" style="font-size:14px;font-weight:600">${esc(pl.tag || '')}</span>
      <b style="font-size:25px">${esc(pl.title)}${pl.track !== 'uni' && 'semester' in pl ? `<span class="semchip">${pl.semester ? SEM[pl.semester] : 'الفصلان'}</span>` : ''}</b>
      <div class="price"><b>${num(pr.v)}</b><span>${pr.cur}</span>${pl.old_price_jod && pr.code === 'JOD' ? `<s>${num(pl.old_price_jod)}</s>` : ''}</div>
      ${pl.offer_ends_at ? `<span class="timer" data-t="${esc(pl.offer_ends_at)}">ينتهي العرض بعد ${cd(pl.offer_ends_at)}</span>` : ''}
      ${left != null ? `<span class="timer">بقي ${left} من ${pl.max_buyers} مقعدًا</span>` : ''}
      <ul>${(pl.features || []).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <button class="${feat ? 'cta block' : 'btn solid block'} go" data-code="${esc(pl.code)}">${chosen?.code === pl.code ? 'تم الاختيار ✓' : 'اختر هذه الباقة'}</button></div></article>`;
  }).join('') || '<div class="card">لا توجد باقات متاحة لهذا المسار الآن، وستُضاف قريبًا.</div>';
  $$('#cards button[data-code]').forEach(b => b.onclick = () => choose(b.dataset.code));
  if (chosen && !list.find(x => x.code === chosen.code)) chosen = null;
  $('#checkout').classList.toggle('hidden', !chosen);
  if (chosen) checkout();
}
setInterval(() => $$('.timer[data-t]').forEach(t => t.textContent = 'ينتهي العرض بعد ' + cd(t.dataset.t)), 1000);

function choose(code) {
  if (!p) { location.href = here('login.html?mode=signup&next=pricing.html'); return; }
  chosen = plans.find(x => x.code === code); draw();
  $('#checkout').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function checkout() {
  const pr = priceOf(chosen, region);
  $('#iName').textContent = chosen.title; $('#iPrice').textContent = `${num(pr.v)} ${pr.cur}`; $('#iTotal').textContent = `${num(pr.v)} ${pr.cur}`;
  $('#iSave').textContent = chosen.old_price_jod && pr.code === 'JOD' ? `وفّرت ${num(chosen.old_price_jod - pr.v)} د.أ مقارنة بالسعر الأصلي` : 'دفعة واحدة، بلا اشتراك شهري';
  const sc = $('#iScope'); sc.innerHTML = '';
  if (chosen.needs_unit) {
    let q = sb.from('units').select('id,seq,title').eq('track', chosen.track).order('seq');
    q = chosen.track === 'uni' ? q.is('grade', null).eq('course', chosen.course || 'acc1') : q.eq('grade', 12);
    if (chosen.track !== 'uni' && chosen.semester) q = q.eq('semester', chosen.semester);
    const { data: us } = await q;
    sc.innerHTML = `<div class="field"><label for="unitSel">${chosen.track === 'uni' ? 'اختر الفصل' : 'اختر الوحدة'}</label><select class="input" id="unitSel">${(us || []).map(u => `<option value="${u.id}">${u.seq}. ${esc(u.title)}</option>`).join('')}</select></div>`;
  }
  if (chosen.pick_grades) {
    const def = [p.grade || 9];
    const opt = (sel, none) => `${none ? '<option value="">—</option>' : ''}${[7, 8, 9, 10, 11].map(g => `<option value="${g}" ${g === sel ? 'selected' : ''}>الصف ${GRADE[g]}</option>`).join('')}`;
    sc.innerHTML = `<div class="field"><label>اختر صفوف الطلاب (حتى ${chosen.pick_grades})</label><div style="display:grid;gap:8px">${Array.from({ length: chosen.pick_grades }, (_, i) => `<select class="input" data-gs aria-label="صف الطالب ${i + 1}">${opt(def[i], i > 0)}</select>`).join('')}</div>
      <p class="muted" style="font-size:14px;margin:6px 0 0">تفتح الباقة الصفوف التي تختارها هنا فقط.</p></div>`;
  }
  if (chosen.needs_grade) {
    sc.innerHTML = `<div class="field"><label for="gradeSel">اختر الصف</label><select class="input" id="gradeSel">${[7, 8, 9, 10, 11].map(g => `<option value="${g}" ${g === (p.grade || 9) ? 'selected' : ''}>الصف ${GRADE[g]}</option>`).join('')}</select></div>`;
  }
  const cliqOk = pr.code === 'JOD';
  if (!cliqOk) method = 'card';
  $('#methods').innerHTML = `
    <button class="method ${method === 'card' ? 'on' : ''}" data-m="card" ${CARD_ENABLED ? '' : 'disabled'}><b>بطاقة أو PayPal</b><br><span class="muted" style="font-size:13px">${CARD_ENABLED ? 'دفع آمن، ويُفعَّل الاشتراك فورًا' : 'قريبًا'}</span></button>
    ${cliqOk ? `<button class="method ${method === 'cliq' ? 'on' : ''}" data-m="cliq"><b>CliQ</b><br><span class="muted" style="font-size:13px">تحويل من تطبيق مصرفك، ونفعّل اشتراكك خلال 15 دقيقة</span></button>` : ''}`;
  $$('#methods .method').forEach(b => b.onclick = () => { method = b.dataset.m; checkout(); });
  const pay = $('#pay');
  if (method === 'cliq') {
    pay.innerHTML = `<div class="cliq"><div class="kicker">حوّل المبلغ عبر CliQ</div>
      <div>الاسم المستعار: <span class="mono" dir="ltr">${esc(CLIQ_ALIAS)}</span> <button class="link" id="cp" type="button">نسخ</button></div>
      <div class="muted" style="font-size:14px">باسم: ${esc(CLIQ_NAME)} · المبلغ: <b>${num(pr.v)} د.أ</b></div></div>
      <div class="field"><label for="payer">اسم صاحب الحساب المحوِّل</label><input class="input" id="payer" maxlength="80" value="${esc(p.full_name || '')}"></div>
      <div class="field"><label for="rc">صورة إيصال التحويل</label><input class="input" id="rc" type="file" accept="image/*,application/pdf" style="padding-top:12px"></div>
      <p class="err" id="perr"></p>
      <button class="cta block" id="send" type="button">أرسل طلب الاشتراك · ${num(pr.v)} د.أ <span class="ar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span></button>
      <p class="muted" style="font-size:13px;margin-top:10px">بعد التحقّق من التحويل نفعّل اشتراكك، ويمكنك متابعة حالة الطلب من صفحة «حسابي».</p>`;
    $('#cp').onclick = () => navigator.clipboard?.writeText(CLIQ_ALIAS).then(() => toast('نُسخ ✓'));
    $('#send').onclick = sendCliq;
  } else {
    pay.innerHTML = `<p class="muted">سيتوفّر الدفع بالبطاقة قريبًا. الدفع متاح الآن عبر CliQ${pr.code === 'JOD' ? '' : ' داخل الأردن، ومن خارج الأردن تواصل معنا عبر واتساب من صفحة «حسابي»'}.</p>`;
  }
}

async function sendCliq() {
  const pr = priceOf(chosen, region), btn = $('#send'), f = $('#rc').files[0], err = $('#perr');
  if (!f) return err.textContent = 'أرفق صورة إيصال التحويل.';
  if (f.size > 5 * 1024 * 1024) return err.textContent = 'حجم الملف أكبر من 5 ميغابايت.';
  btn.disabled = true; err.textContent = '';
  try {
    const ext = (f.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${p.id}/${Date.now()}.${ext}`;
    const up = await sb.storage.from('receipts').upload(path, f, { contentType: f.type, upsert: false });
    if (up.error) throw up.error;
    const row = { account_id: p.id, plan_code: chosen.code, amount: pr.v, currency: 'JOD', method: 'cliq', payer_name: $('#payer').value.trim(), receipt_path: path };
    if (chosen.needs_unit) row.unit_id = +$('#unitSel').value;
    if (chosen.needs_grade) row.grade = +$('#gradeSel').value;
    if (chosen.pick_grades) {
      row.grades = [...new Set($$('[data-gs]').map(x => +x.value).filter(Boolean))];
      if (!row.grades.length) throw new Error('اختر صفًّا واحدًا على الأقل.');
    }
    const { data: ins, error } = await sb.from('payment_requests').insert(row).select('id').single();
    if (error) throw error;
    const link = new URL('admin.html#pay=' + ins.id, location.href).href;
    const wa = 'https://wa.me/962777478595?text=' + encodeURIComponent(`السلام عليكم، أرسلت إيصال اشتراك في «المالية ببساطة».\nالاسم: ${p.full_name || ''}\nالباقة: ${chosen.title}\nالمبلغ: ${pr.v} د.أ\nرابط التفعيل: ${link}`);
    $('#pay').innerHTML = `<div class="sheet" style="padding:26px;text-align:center"><div class="stamp" style="margin:0 auto 14px">وصل ✓</div>
      <b style="font-size:24px;color:var(--green)">وصلنا طلبك</b><p class="muted">سنراجع التحويل ونفعّل اشتراكك خلال 15 دقيقة. لتسريع التفعيل، أرسل لنا رسالة جاهزة عبر واتساب بضغطة واحدة.</p>
      <p><a class="btn solid" href="${wa}" target="_blank" rel="noopener">أبلغنا عبر واتساب لتفعيل أسرع</a></p>
      <p class="muted" style="font-size:15px">تابع حالة الطلب من <a class="link" href="account.html">حسابي</a>، وإلى ذلك الحين، الدروس المجانية بانتظارك.</p></div>`;
  } catch (e) { err.textContent = errText(e); btn.disabled = false; }
}

draw();
