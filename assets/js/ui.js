export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}

let tt;
export function toast(msg, bad = false) {
  let t = document.getElementById('toast');
  if (!t) { t = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
  t.textContent = msg; t.classList.toggle('bad', bad); t.classList.add('on');
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200);
}

export const TRACK = { tawjihi: 'التوجيهي', school: 'الثقافة المالية 7–11', uni: 'الجامعة · مبادئ المحاسبة 1' };
export const GRADE = { 7: 'السابع', 8: 'الثامن', 9: 'التاسع', 10: 'العاشر', 11: 'الحادي عشر', 12: 'الثاني عشر' };
export const REGION = { jo: 'الأردن', gulf: 'الخليج', na: 'شمال أفريقيا' };

// السعر حسب المنطقة: الأردن بالدينار، الجامعة برّا الأردن بالدولار
export function priceOf(plan, region = 'jo') {
  if (plan.track === 'uni' && region === 'gulf' && plan.price_usd_gulf) return { v: +plan.price_usd_gulf, cur: '$', code: 'USD' };
  if (plan.track === 'uni' && region === 'na' && plan.price_usd_na) return { v: +plan.price_usd_na, cur: '$', code: 'USD' };
  return { v: +plan.price_jod, cur: 'د.أ', code: 'JOD' };
}
export const num = (v) => (Math.round(v * 100) / 100).toString();

export function fmtDate(d, withTime = true) {
  const x = new Date(d);
  return x.toLocaleString('ar-JO', { weekday: 'long', day: 'numeric', month: 'long', ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}) });
}

export function errText(e) {
  const m = (e && (e.message || e.error_description)) || String(e || '');
  if (/Invalid login/i.test(m)) return 'البريد الإلكتروني أو كلمة المرور غير صحيحين.';
  if (/Email not confirmed/i.test(m)) return 'أكّد بريدك الإلكتروني أولًا من خلال رسالة التفعيل.';
  if (/already registered|already been registered/i.test(m)) return 'هذا البريد مسجّل لدينا، فسجّل الدخول بدلًا من إنشاء حساب جديد.';
  if (/Password should be/i.test(m)) return 'يجب ألّا تقلّ كلمة المرور عن 8 أحرف.';
  if (/rate limit/i.test(m)) return 'محاولات كثيرة متتالية، انتظر قليلًا ثم حاول مرة أخرى.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'تعذّر الاتصال، تحقّق من الإنترنت ثم حاول مرة أخرى.';
  return m || 'حدث خطأ، حاول مرة أخرى.';
}

// ظهور العناصر عند النزول
export function reveals() {
  const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  $$('.reveal').forEach(e => io.observe(e));
}

const ICON = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  live: '<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/>',
  card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

export function tabbar(active) {
  const items = [['app.html', 'home', 'دفتري'], ['live.html', 'live', 'البثّ'], ['pricing.html', 'card', 'الباقات'], ['account.html', 'user', 'حسابي']];
  const nav = h('nav', { class: 'tabbar', 'aria-label': 'التنقل' });
  for (const [href, ic, label] of items) nav.append(h('a', { href, class: href === active ? 'on' : null, html: svg(ic) + `<span>${label}</span>` }));
  document.body.append(nav); document.body.classList.add('has-tabbar');
}

export function topbar({ right = '' } = {}) {
  const t = h('header', { class: 'top' }, h('div', { class: 'wrap', html:
    `<a class="brand" href="index.html"><b>المالية ببساطة</b><span>RS—25</span></a><span class="grow"></span>${right}` }));
  document.body.prepend(t);
  return t;
}

// العدد مع المعدود: درس واحد، درسان، 3 دروس، 11 درسًا
export const nLessons = (n) => n === 0 ? 'لا دروس بعد' : n === 1 ? 'درس واحد' : n === 2 ? 'درسان' : n <= 10 ? `${n} دروس` : `${n} درسًا`;

// وزن الدرس في امتحان الوزارة: نص قصير للشريحة ونص كامل لصفحة الدرس
export function ministryText(m, year = '2026') {
  const q = m?.[year]; if (!Array.isArray(q)) return null;
  const n = q.length, pct = Math.round(n / 25 * 100);
  const list = q.length > 1 ? q.slice(0, -1).join(' و') + ' و' + q[q.length - 1] : String(q[0] ?? '');
  const count = n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : `${n} أسئلة`;
  const items = n === 1 ? `الفقرة ${list}` : n === 2 ? `الفقرتان ${list}` : `الفقرات ${list}`;
  return {
    n, chip: n ? `وزاري ${year}: ${n === 1 ? 'سؤال' : n === 2 ? 'سؤالان' : n + ' أسئلة'}` : `وزاري ${year}: —`,
    full: n ? `${n > 2 ? 'جاءت' : 'جاء'} من هذا الدرس ${count} في امتحان الوزارة لعام ${year} (${items})، أي ${pct}٪ من أسئلة الفصل الأول.`
            : `لم يأتِ من هذا الدرس سؤال في امتحان الوزارة لعام ${year}، لكنّ فهمه أساس للدروس التي تليه.`
  };
}

// الفصل الدراسي: الثاني من 10 كانون الثاني حتى نهاية آب، والأول من أيلول حتى 9 كانون الثاني.
export const SEM = { 1: 'الفصل الأول', 2: 'الفصل الثاني' };
export function currentSemester(d = new Date()) {
  const m = d.getMonth() + 1, day = d.getDate();
  return (m === 1 && day >= 10) || (m >= 2 && m <= 8) ? 2 : 1;
}
// وحدات فصل معيّن؛ إن لم يُشغَّل ملف 12 بعد في قاعدة البيانات نعامل كل الوحدات على أنها الفصل الأول.
export async function unitsOf(build, sem) {
  const r = await build().eq('semester', sem);
  if (r.error && /semester/.test(r.error.message || '')) return sem === 1 ? await build() : { data: [] };
  return r;
}
export function semSeg(el, sem, onPick) {
  el.innerHTML = [1, 2].map(n => `<button type="button" data-s="${n}" class="${n === sem ? 'on' : ''}">${SEM[n]}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => onPick(+b.dataset.s));
}

// مسار الطالب: إذا سجّل الطالب دخوله تختفي عنه المسارات الأخرى. تبقى متاحة عبر رابط خفيّ في التذييل («عرض كل المسارات»).
export function showAll() { try { return sessionStorage.getItem('mb_all') === '1'; } catch { return false; } }
export function focusOf(p) { return p && !p.is_admin && !showAll() ? p.track : null; }
export function focusCached() { if (showAll()) return null; try { return localStorage.getItem('mb_trk') || null; } catch { return null; } }
