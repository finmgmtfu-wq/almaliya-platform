import { sb, session, profile, here } from './sb.js';
import { $, $$, esc, priceOf, num, toast, errText, tabbar, GRADE, REGION } from './ui.js';
import { CLIQ_ALIAS, CLIQ_NAME, CARD_ENABLED } from './config.js';

const s = await session();
const p = s ? await profile() : null;
if (p) { $('#topR').innerHTML = '<a class="btn sm" href="app.html">دفتري</a>'; tabbar('pricing.html'); }

const TRACKS = [['t09', 'توجيهي 2009'], ['t08', 'تكميلي 2008'], ['school', '7–11'], ['uni', 'جامعة']];
let view = p ? (p.track === 'tawjihi' ? (p.cohort === '2008' ? 't08' : 't09') : p.track) : 't09';
let region = p?.region || 'jo';
let chosen = null, method = 'cliq';

const { data: plans } = await sb.from('plans').select('*').eq('active', true).order('sort');
const buyers = {};
for (const pl of plans || []) if (pl.max_buyers) { const { data } = await sb.rpc('plan_buyers', { p_code: pl.code }); buyers[pl.code] = data || 0; }

if (!p) { $('#pick').classList.remove('hidden'); }
function seg() {
  $('#seg').innerHTML = TRACKS.map(([k, l]) => `<button data-k="${k}" class="${k === view ? 'on' : ''}">${l}</button>`).join('');
  $$('#seg button').forEach(b => b.onclick = () => { view = b.dataset.k; chosen = null; draw(); });
}
function regBar() {
  $('#regionBar').classList.toggle('hidden', view !== 'uni' || !!p);
  $('#reg').innerHTML = Object.entries(REGION).map(([k, l]) => `<button data-r="${k}" class="${k === region ? 'on' : ''}">${l}</button>`).join('');
  $$('#reg button').forEach(b => b.onclick = () => { region = b.dataset.r; draw(); });
}
const visible = () => (plans || []).filter(pl => view === 'school' ? pl.track === 'school' : view === 'uni' ? pl.track === 'uni'
  : pl.track === 'tawjihi' && pl.cohort === (view === 't08' ? '2008' : '2009'))
  .filter(pl => !(pl.max_buyers && buyers[pl.code] >= pl.max_buyers))
  .filter(pl => !(pl.offer_ends_at && new Date(pl.offer_ends_at) < new Date()));

function cd(t) {
  let x = Math.max(0, Math.floor((new Date(t) - Date.now()) / 1000));
  return `${Math.floor(x / 86400)} يوم ${String(Math.floor(x % 86400 / 3600)).padStart(2, '0')}:${String(Math.floor(x % 3600 / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
}

function draw() {
  seg(); regBar();
  $('#kick').textContent = '§ الاشتراك · ' + TRACKS.find(t => t[0] === view)[1];
  const list = visible();
  const featIdx = list.length >= 3 ? 1 : list.findIndex(x => x.badge);
  $('#cards').style.gridTemplateColumns = `repeat(${Math.min(list.length || 1, 3)}, minmax(0,1fr))`;
  $('#cards').innerHTML = list.map((pl, i) => {
    const pr = priceOf(pl, region), feat = i === featIdx;
    const left = pl.max_buyers ? pl.max_buyers - (buyers[pl.code] || 0) : null;
    return `<article class="pc ${feat ? 'feat' : ''} ${chosen?.code === pl.code ? 'sel' : ''}" style="animation-delay:${i * .08}s">
      ${pl.badge ? `<span class="badge">${esc(pl.badge)}</span>` : ''}
      ${pl.image ? `<div class="img"><img src="assets/img/plans/${esc(pl.image)}" alt="" loading="lazy"></div>` : ''}
      <div class="in"><span class="kicker" style="${feat ? 'color:#B8AE9C' : ''}">${esc(pl.tag || '')}</span>
      <b class="display" style="font-size:26px">${esc(pl.title)}</b>
      <div class="price"><b>${num(pr.v)}</b><span>${pr.cur}</span>${pl.old_price_jod && pr.code === 'JOD' ? `<s>${num(pl.old_price_jod)}</s>` : ''}</div>
      ${pl.offer_ends_at ? `<span class="timer" data-t="${esc(pl.offer_ends_at)}">ينتهي العرض بعد ${cd(pl.offer_ends_at)}</span>` : ''}
      ${left != null ? `<span class="timer">باقي ${left} من ${pl.max_buyers}</span>` : ''}
      <ul>${(pl.features || []).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <button class="btn ${feat ? '' : 'solid'} block" data-code="${esc(pl.code)}" style="${feat ? 'background:var(--paper);color:var(--ink);border-color:var(--paper)' : ''}">${chosen?.code === pl.code ? 'مختارة ✓' : 'اختار هاي'}</button></div></article>`;
  }).join('') || '<p class="muted">ما في باقات فعّالة هلأ.</p>';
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
  $('#iSave').textContent = chosen.old_price_jod && pr.code === 'JOD' ? `وفّرت ${num(chosen.old_price_jod - pr.v)} د.أ عن السعر الأصلي` : 'دفعة وحدة، بدون اشتراك شهري';
  const sc = $('#iScope'); sc.innerHTML = '';
  if (chosen.needs_unit) {
    let q = sb.from('units').select('id,seq,title').eq('track', chosen.track).order('seq');
    q = chosen.track === 'uni' ? q.is('grade', null) : q.eq('grade', 12);
    const { data: us } = await q;
    sc.innerHTML = `<div class="field"><label for="unitSel">${chosen.track === 'uni' ? 'أي فصل؟' : 'أي وحدة؟'}</label><select class="input" id="unitSel">${(us || []).map(u => `<option value="${u.id}">${u.seq}. ${esc(u.title)}</option>`).join('')}</select></div>`;
  }
  if (chosen.needs_grade) {
    sc.innerHTML = `<div class="field"><label for="gradeSel">أي صف؟</label><select class="input" id="gradeSel">${[7, 8, 9, 10, 11].map(g => `<option value="${g}" ${g === (p.grade || 9) ? 'selected' : ''}>الصف ${GRADE[g]}</option>`).join('')}</select></div>`;
  }
  const cliqOk = pr.code === 'JOD';
  if (!cliqOk) method = 'card';
  $('#methods').innerHTML = `
    <button class="method ${method === 'card' ? 'on' : ''}" data-m="card" ${CARD_ENABLED ? '' : 'disabled'}><b>بطاقة أو PayPal</b><br><span class="muted" style="font-size:13px">${CARD_ENABLED ? 'دفع آمن، والاشتراك بيتفعّل لحاله فوراً' : 'قريباً'}</span></button>
    ${cliqOk ? `<button class="method ${method === 'cliq' ? 'on' : ''}" data-m="cliq"><b>CliQ</b><br><span class="muted" style="font-size:13px">تحويل من تطبيق بنكك، وبنفعّلك خلال ساعات</span></button>` : ''}`;
  $$('#methods .method').forEach(b => b.onclick = () => { method = b.dataset.m; checkout(); });
  const pay = $('#pay');
  if (method === 'cliq') {
    pay.innerHTML = `<div class="cliq"><div class="kicker">حوّل على CliQ</div>
      <div>الاسم المستعار: <span class="mono" dir="ltr">${esc(CLIQ_ALIAS)}</span> <button class="link" id="cp">نسخ</button></div>
      <div class="muted" style="font-size:14px">باسم: ${esc(CLIQ_NAME)} · المبلغ: <b class="mono">${num(pr.v)} د.أ</b></div></div>
      <div class="field"><label for="payer">اسم صاحب الحساب اللي حوّل</label><input class="input" id="payer" maxlength="80" value="${esc(p.full_name || '')}"></div>
      <div class="field"><label for="rc">صورة إيصال التحويل</label><input class="input" id="rc" type="file" accept="image/*,application/pdf" style="padding-top:12px"></div>
      <p class="err" id="perr"></p>
      <button class="btn solid block" id="send">أرسل طلب CliQ · ${num(pr.v)} د.أ</button>
      <p class="muted" style="font-size:13px;margin-top:10px">بعد ما نتأكد من التحويل بنفعّل اشتراكك وبتشوف الحالة بصفحة «حسابي».</p>`;
    $('#cp').onclick = () => navigator.clipboard?.writeText(CLIQ_ALIAS).then(() => toast('انتسخ ✓'));
    $('#send').onclick = sendCliq;
  } else {
    pay.innerHTML = `<p class="muted">الدفع بالبطاقة بيتفعّل قريباً. هلأ الدفع عن طريق CliQ${pr.code === 'JOD' ? '' : ' للأردن، ولبرّا الأردن تواصل معنا على واتساب من صفحة «حسابي»'}.</p>`;
  }
}

async function sendCliq() {
  const pr = priceOf(chosen, region), btn = $('#send'), f = $('#rc').files[0], err = $('#perr');
  if (!f) return err.textContent = 'ارفع صورة إيصال التحويل';
  if (f.size > 5 * 1024 * 1024) return err.textContent = 'الملف أكبر من 5 ميغا';
  btn.disabled = true; err.textContent = '';
  try {
    const ext = (f.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${p.id}/${Date.now()}.${ext}`;
    const up = await sb.storage.from('receipts').upload(path, f, { contentType: f.type, upsert: false });
    if (up.error) throw up.error;
    const row = { account_id: p.id, plan_code: chosen.code, amount: pr.v, currency: 'JOD', method: 'cliq', payer_name: $('#payer').value.trim(), receipt_path: path };
    if (chosen.needs_unit) row.unit_id = +$('#unitSel').value;
    if (chosen.needs_grade) row.grade = +$('#gradeSel').value;
    const { error } = await sb.from('payment_requests').insert(row);
    if (error) throw error;
    $('#pay').innerHTML = `<div class="sheet" style="padding:22px;text-align:center"><div class="stamp" style="margin:0 auto 12px">وصل ✓</div>
      <b class="display" style="font-size:24px">وصلنا طلبك</b><p class="muted">بنراجع التحويل وبنفعّل اشتراكك خلال ساعات. تابع الحالة من <a href="account.html">حسابي</a>.</p></div>`;
  } catch (e) { err.textContent = errText(e); btn.disabled = false; }
}

draw();
