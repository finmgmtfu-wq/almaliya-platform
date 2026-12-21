// الدوسيات والملازم: تنزيل PDF بعلامة مائية باسم الطالب ورقمه + طلب نسخة مطبوعة
import { sb, session, profile } from './sb.js';
import { $, $$, esc, GRADE, focusOf, focusCached } from './ui.js';

const s = await session();
const p = s ? await profile().catch(() => null) : null;
const F = p ? focusOf(p) : focusCached();
const [{ data: B }, { data: ST }] = await Promise.all([
  sb.from('booklets').select('*').order('sort'),
  sb.from('booklet_settings').select('*').eq('id', 1).maybeSingle()
]);
const subT = p ? (p.is_admin || !!(await sb.rpc('has_active_sub', { p_track: 'tawjihi' })).data) : false;
const jd = (n) => `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })} د.أ`;
const KIND = { booklet: 'دوسية', intensive: 'مكثّف', malzama: 'ملزمة' };
const T = (B || []).filter(b => b.track === 'tawjihi');
const S = (B || []).filter(b => b.track === 'school');
const m = $('#main');

const card = (b) => `<article class="bk" data-code="${esc(b.code)}">
  <div class="cv">${b.cover ? `<img src="${esc(b.cover)}" alt="غلاف ${esc(b.title)}" loading="lazy">` : ''}</div>
  <div class="bd">
    <div class="tags"><span class="tg">${KIND[b.kind] || 'دوسية'}</span>${b.free_signup ? '<span class="tg o">مجاني بعد إنشاء حساب</span>' : '<span class="tg">PDF للمشتركين</span>'}${b.printable ? '<span class="tg">متاحة مطبوعة</span>' : ''}</div>
    <b>${esc(b.title)}</b>
    <span class="meta">${esc(b.subtitle || '')}${b.pages ? ` · ${b.pages} صفحة` : ''}</span>
    ${b.printable ? `<div class="pr">النسخة المطبوعة: <b style="font-size:15px">${jd(b.price_sub)}</b> للمشترك · ${jd(b.price_public)} لغير المشترك</div>` : ''}
  </div>
  <div class="act"><button class="btn solid" data-dl="${esc(b.code)}">تنزيل PDF</button>${b.printable ? '<a class="btn" href="#order">اطلبها مطبوعة</a>' : ''}</div>
  <div class="bk-msg" aria-live="polite"></div></article>`;

let html = '';
if (F === 'uni') {
  html = `<div class="card" style="padding:26px"><b style="font-size:20px;color:var(--green)">لا توجد دوسيات لمساقات الجامعة حاليًا</b><p class="muted" style="margin:6px 0 14px">نُعِدّ مواد مكتوبة لكل مساق، وستظهر هنا حين تجهز. وإلى ذلك الحين، شرح كل فصل متاح داخل صفحة المساق.</p><a class="btn solid" href="courses.html?t=uni">مساقاتي</a></div>`;
}
if (F !== 'uni' && F !== 'school' && T.length) {
  html += `<section class="bk-sec" data-trk="tawjihi">
    <div class="bk-h"><div><span class="kicker">التوجيهي · جيل 2009 والتكميلي 2008</span><h2>دوسيات «المدير المالي»</h2></div></div>
    <div class="bk-note"><span>ℹ️</span><div><b>لطلبة التكميلي (جيل 2008):</b> هذه الدوسيات مكتوبة على منهاج 2009 (الطبعة الجديدة من الكتاب)، فراجع مع معلّمك ما يختلف في طبعتك.</div></div>
    <div class="bk-grid">${T.map(card).join('')}</div>
    ${orderHTML()}
  </section>`;
}
if (F !== 'uni' && F !== 'tawjihi' && S.length) {
  const mine = p?.track === 'school' && p.grade ? p.grade : null;
  const list = mine ? [...S].sort((a, b) => (b.grade === mine) - (a.grade === mine)) : S;
  html += `<section class="bk-sec" data-trk="school">
    <div class="bk-h"><div><span class="kicker">الصفوف 7–11 · الفصل الدراسي الأول</span><h2>ملازم الثقافة المالية</h2></div>
    <p class="muted" style="margin:0;max-width:420px">تلخيص كامل لدروس الفصل، بأمثلة وأسئلة. تُنزَّل PDF لمشتركي الصف.</p></div>
    <div class="bk-grid">${list.map(card).join('')}</div>
  </section>`;
}
m.innerHTML = html || '<div class="card">لا توجد دوسيات متاحة الآن.</div>';
wireOrder();
$$('[data-dl]').forEach(b => b.onclick = () => download(b));

// ---------- التنزيل ----------
async function download(btn) {
  const b = (B || []).find(x => x.code === btn.dataset.dl);
  const box = btn.closest('.bk'), msg = $('.bk-msg', box);
  const say = (h) => { msg.innerHTML = h; msg.classList.add('on'); };
  if (!s) { location.href = 'login.html?mode=signup&next=' + encodeURIComponent('booklets.html'); return; }
  btn.disabled = true; const t0 = btn.textContent;
  try {
    const { data: ok } = await sb.rpc('can_download_booklet', { p_code: b.code });
    if (!ok) {
      const v = b.track === 'school' ? 'school' : (p?.cohort === '2008' ? 't08' : 't09');
      say(`هذه ${KIND[b.kind] || 'الدوسية'} متاحة لمشتركي ${b.track === 'school' ? 'الصف ' + GRADE[b.grade] : 'التوجيهي'}. <a class="lnk" href="pricing.html?v=${v}">اطّلع على الباقات</a>`);
      return;
    }
    btn.textContent = 'جارٍ التحضير…';
    const { data: su, error } = await sb.storage.from('booklets').createSignedUrl(b.file_path, 600);
    if (error || !su?.signedUrl) { say('نجهّز هذا الملف الآن، وسيكون متاحًا للتنزيل قريبًا.'); return; }
    const bytes = await fetchProgress(su.signedUrl, (pc) => { btn.textContent = `جارٍ التنزيل ${pc}٪`; });
    btn.textContent = 'نضع اسمك على النسخة…';
    const name = (p?.full_name || '').trim() || s.user.email;
    const phone = (p?.phone || '').trim();
    const out = await stamp(bytes, name, phone, b.title);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([out], { type: 'application/pdf' }));
    a.download = `${b.title} - ${name}.pdf`.replace(/[\\/:*?"<>|]/g, '');
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
    say('تمّ التنزيل. هذه النسخة تحمل اسمك ورقمك؛ فهي لاستخدامك الشخصي.');
  } catch (e) {
    console.error(e); say('تعذّر التنزيل الآن. أعد المحاولة بعد قليل.');
  } finally { btn.disabled = false; btn.textContent = t0; }
}

async function fetchProgress(url, onp) {
  const r = await fetch(url); if (!r.ok) throw new Error('fetch ' + r.status);
  const total = +r.headers.get('content-length') || 0;
  if (!r.body || !total) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onp(Math.min(99, Math.round(got / total * 100))); }
  const out = new Uint8Array(got); let o = 0; for (const x of parts) { out.set(x, o); o += x.length; }
  return out;
}

// العلامة المائية: نرسم النص العربي على لوحة (فيتشكّل الخط العربي صحيحًا) ثم نضعه صورةً قطرية في كل صفحة
function wmImage(lines, size, color, alpha) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = (w) => `${w} ${size}px "IBM Plex Sans Arabic", "Noto Sans Arabic", Tahoma, sans-serif`;
  x.font = font(700);
  const w = Math.ceil(Math.max(...lines.map(l => x.measureText(l).width))) + size * 2;
  c.width = w; c.height = Math.ceil(size * 1.6 * lines.length + size);
  x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = color; x.globalAlpha = alpha;
  lines.forEach((l, i) => { x.font = font(i ? 600 : 700); x.fillText(l, w / 2, size * (1.1 + i * 1.6)); });
  return new Promise(res => c.toBlob(bl => bl.arrayBuffer().then(ab => res({ bytes: new Uint8Array(ab), w: c.width, h: c.height })), 'image/png'));
}

async function stamp(bytes, name, phone, title) {
  const { PDFDocument, degrees } = await import('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm');
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const who = `نسخة خاصة بالطالب: ${name}${phone ? ' · ' + phone : ''}`;
  const big = await wmImage(['المالية ببساطة', who], 64, '#10512A', 1);
  const foot = await wmImage([who + ' · يُمنع تداول هذه النسخة'], 26, '#0B2D0E', 1);
  const im1 = await doc.embedPng(big.bytes), im2 = await doc.embedPng(foot.bytes);
  const th = Math.PI / 4;
  for (const pg of doc.getPages()) {
    const { width: W, height: H } = pg.getSize();
    const w = Math.hypot(W, H) * 0.62, h = w * big.h / big.w;
    const cx = W / 2, cy = H / 2;
    const x = cx - (w * Math.cos(th) - h * Math.sin(th)) / 2, y = cy - (w * Math.sin(th) + h * Math.cos(th)) / 2;
    pg.drawImage(im1, { x, y, width: w, height: h, rotate: degrees(45), opacity: 0.1 });
    const fw = Math.min(W * 0.8, foot.w * 0.5), fh = fw * foot.h / foot.w;
    pg.drawImage(im2, { x: (W - fw) / 2, y: 6, width: fw, height: fh, opacity: 0.45 });
  }
  doc.setTitle(title); doc.setAuthor('المالية ببساطة · أ. سهم هلالات العجارمة');
  doc.setSubject(who); doc.setKeywords([name, phone, new Date().toISOString()]);
  return doc.save();
}

// ---------- طلب نسخة مطبوعة ----------
function orderHTML() {
  const pr = T.filter(b => b.printable);
  if (!pr.length) return '';
  const cities = ['عمّان', 'مأدبا', 'الزرقاء', 'إربد', 'البلقاء', 'جرش', 'عجلون', 'المفرق', 'الكرك', 'الطفيلة', 'معان', 'العقبة'];
  return `<div class="ord" id="order">
    <h3>اطلب النسخة المطبوعة</h3>
    <p class="muted" style="margin:0">الدفع عند الاستلام. ${subT ? 'أنت مشترك: التوصيل مجاني داخل عمّان ومأدبا.' : `الدوسيات الثلاث معًا بـ${jd(ST?.bundle_public ?? 10)} شاملة التوصيل، ومشتركو المنصّة يحصلون عليها بـ${jd(ST?.bundle_sub ?? 5)}.`}</p>
    ${!s ? `<p style="margin:16px 0 0"><a class="cta" href="login.html?mode=signup&next=${encodeURIComponent('booklets.html#order')}">سجّل دخولك لتطلب</a></p>` : `
    <form id="of">
      <div class="full picks">${pr.map(b => `<label class="pk"><input type="checkbox" name="it" value="${esc(b.code)}" checked> ${esc(b.title)} <span class="muted">(${jd(subT ? b.price_sub : b.price_public)})</span></label>`).join('')}</div>
      <label>الاسم<input class="input" name="name" required value="${esc(p?.full_name || '')}"></label>
      <label>رقم الهاتف (واتساب)<input class="input" name="phone" required inputmode="tel" dir="ltr" value="${esc(p?.phone || '')}"></label>
      <label>المدينة<select class="input" name="city">${cities.map(c => `<option>${c}</option>`).join('')}</select></label>
      <label>العنوان بالتفصيل<input class="input" name="address" required placeholder="المنطقة، الشارع، أقرب معلم"></label>
      <label class="full">ملاحظات (اختياري)<input class="input" name="notes"></label>
      <div class="sum"><div><span class="muted" id="sumNote"></span><br><b id="sumT"></b></div><button class="cta" type="submit">أرسل الطلب</button></div>
    </form><div id="ores"></div><div class="myord" id="myord"></div>`}
  </div>`;
}

function calc(items, city) {
  const pr = T.filter(b => b.printable).map(b => b.code);
  const sel = T.filter(b => items.includes(b.code));
  if (!sel.length) return { t: 0, note: 'اختر دوسية واحدة على الأقل' };
  let sum = sel.reduce((a, b) => a + Number(subT ? b.price_sub : b.price_public), 0);
  const all = pr.every(c => items.includes(c));
  if (subT) {
    if (all) sum = Math.min(sum, Number(ST?.bundle_sub ?? 5));
    const free = (ST?.free_cities || ['عمّان', 'مأدبا']).includes(city);
    return { t: sum, note: free ? 'التوصيل مجاني' : 'أجرة التوصيل خارج عمّان ومأدبا بالتواصل' };
  }
  if (all) return { t: Number(ST?.bundle_public ?? 10), note: 'الباقة كاملة شاملة التوصيل' };
  return { t: sum + Number(ST?.delivery_public ?? 2), note: `يشمل أجرة التوصيل ${jd(ST?.delivery_public ?? 2)}` };
}

async function wireOrder() {
  const f = $('#of'); if (!f) return;
  const upd = () => {
    const it = $$('input[name=it]:checked', f).map(i => i.value);
    const r = calc(it, f.city.value);
    $('#sumT').textContent = r.t ? 'المجموع: ' + jd(r.t) : '—'; $('#sumNote').textContent = r.note;
  };
  f.addEventListener('change', upd); upd();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const bt = $('button[type=submit]', f); bt.disabled = true;
    const it = $$('input[name=it]:checked', f).map(i => i.value);
    const { data: o, error } = await sb.rpc('place_booklet_order', { p_items: it, p_name: f.name.value, p_phone: f.phone.value, p_city: f.city.value, p_address: f.address.value, p_notes: f.notes.value });
    bt.disabled = false;
    if (error) { $('#ores').innerHTML = `<div class="ok" style="background:#FFE2D2">${esc(error.message.replace(/^.*?: /, ''))}</div>`; return; }
    const names = T.filter(b => o.items.includes(b.code)).map(b => b.title).join('، ');
    const wa = `https://wa.me/962777478595?text=${encodeURIComponent(`طلب دوسيات رقم ${o.id}\n${names}\nالاسم: ${o.name}\nالهاتف: ${o.phone}\nالعنوان: ${o.city} – ${o.address}\nالمجموع: ${o.total} د.أ`)}`;
    f.remove();
    $('#ores').innerHTML = `<div class="ok"><b style="font-size:20px">وصل طلبك (رقم ${o.id})</b><p style="margin:6px 0 12px">المجموع ${jd(o.total)}${o.delivery_note ? ' · ' + esc(o.delivery_note) : ''}. الدفع عند الاستلام، وسنتواصل معك على واتساب لتأكيد موعد التوصيل.</p><a class="btn solid" href="${wa}" target="_blank" rel="noopener">أرسل الطلب على واتساب لتسريعه</a></div>`;
    mine();
  };
  mine();
}
async function mine() {
  const box = $('#myord'); if (!box) return;
  const { data } = await sb.from('booklet_orders').select('id,total,status,created_at').order('created_at', { ascending: false }).limit(5);
  const ST_AR = { new: 'قيد المراجعة', confirmed: 'مؤكَّد', shipped: 'في الطريق إليك', delivered: 'وصل', cancelled: 'ملغى' };
  box.innerHTML = data?.length ? '<b style="color:#fff">طلباتي</b>' + data.map(o => `<div><span>طلب رقم ${o.id} · ${new Date(o.created_at).toLocaleDateString('ar-JO')}</span><span>${jd(o.total)} · ${ST_AR[o.status] || o.status}</span></div>`).join('') : '';
}
