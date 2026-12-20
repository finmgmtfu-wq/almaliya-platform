import { sb, session, here } from './sb.js';
import { $, $$, esc, errText } from './ui.js';
import { TURNSTILE_SITE_KEY } from './config.js';

const qs = new URLSearchParams(location.search);
const next = qs.get('next');
const safeNext = next && /^[a-z]+\.html(\?[\w=&%-]*)?$/i.test(next) ? next : 'app.html';
let mode = 'login', step = 2, forgot = false, busy = false;
const sel = { t: ['tawjihi', 'school', 'uni'].includes(qs.get('track')) ? qs.get('track') : null, c: '2009', g: '9', r: 'jo' };
const NAMES = { tawjihi: 'التوجيهي', school: 'الثقافة المالية', uni: 'الجامعة' };
const GR = { 7: 'السابع', 8: 'الثامن', 9: 'التاسع', 10: 'العاشر', 11: 'الحادي عشر' };
const RG = { jo: 'الأردن', gulf: 'الخليج', na: 'شمال أفريقيا' };
const ARROW = '<span class="ar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>';

$('#qn').textContent = String(Math.floor(1000 + Math.random() * 8999));
session().then(s => { if (s) location.replace(here(safeNext)); });

const show = (id, on) => $(id).classList.toggle('hidden', !on);
function trackName() {
  if (!sel.t) return '';
  if (sel.t === 'tawjihi') return sel.c === '2008' ? 'التوجيهي · التكميلي 2008' : 'التوجيهي · جيل 2009';
  if (sel.t === 'school') return `الثقافة المالية · ${GR[sel.g]}`;
  return `الجامعة · ${RG[sel.r]}`;
}

// يرسم الشاشة حسب الوضع (دخول / حساب جديد / نسيت) والخطوة
function render() {
  const su = mode === 'signup';
  $('#mLogin').classList.toggle('on', !su); $('#mSignup').classList.toggle('on', su);
  show('#steps', su && !forgot); show('#s1', su && step === 1 && !forgot); show('#s2', !su || step === 2 || forgot);
  $('#st2').classList.toggle('on', su && step === 2);
  show('#picked', su && step === 2 && !forgot && !!sel.t);
  show('#nameF', su && !forgot); show('#phoneF', su && !forgot);
  show('#passF', !forgot); show('#google', !forgot); show('#orLine', !forgot);
  show('#forgotRow', !su && !forgot); show('#backLogin', forgot);
  if (sel.t) { $('#pkName').textContent = trackName(); $('#pkImg').src = `assets/img/paths/${sel.t}.webp`; }
  const T = forgot ? ['نسيت كلمة المرور؟', 'اكتب بريدك الإلكتروني، وسنرسل إليك رابطًا لتعيين كلمة مرور جديدة.', 'أرسل الرابط']
    : su ? (step === 1 ? ['أنشئ حسابك مجانًا', 'اختر مسارك لنعرض لك دروسه وباقاته.', ''] : ['بقيت خطوة واحدة', 'أدخل بياناتك، ثم نفتح لك دفترك.', 'إنشاء الحساب'])
    : ['أهلًا بعودتك', 'سجّل الدخول وتابع من حيث توقّفت.', 'تسجيل الدخول'];
  $('#ttl').textContent = T[0]; $('#lede').textContent = T[1]; if (T[2]) $('#goT').textContent = T[2];
  $('#sideT').textContent = forgot ? 'نعيد إليك حسابك.' : su ? 'افتح حسابًا جديدًا.' : 'لكلّ قيدٍ طرفان.';
  $('#sideP').textContent = forgot ? 'يكفي البريد هذه المرة، ويبقى الجانب الدائن بانتظار كلمة المرور الجديدة.' : 'البريد الإلكتروني في الجانب المدين، وكلمة المرور في الجانب الدائن. حين يتوازن الطرفان، تدخل.';
  $('#pass').autocomplete = su ? 'new-password' : 'current-password';
  $('#err').textContent = ''; $('#err1').textContent = ''; clearBad(); syncT();
}
function setMode(m) { mode = m; forgot = false; step = m === 'signup' ? 1 : 2; render(); }
$('#mLogin').onclick = () => setMode('login');
$('#mSignup').onclick = () => setMode('signup');

// خطوة 1: المسار
function pick(t) {
  sel.t = t;
  $$('#tracks .tk').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  show('#subT', t === 'tawjihi'); show('#subS', t === 'school'); show('#subU', t === 'uni');
  $('#err1').textContent = '';
}
$$('#tracks .tk').forEach(b => b.onclick = () => pick(b.dataset.t));
for (const [box, key] of [['#cohort', 'c'], ['#grade', 'g'], ['#region', 'r']])
  $$(box + ' button').forEach(b => b.onclick = () => { sel[key] = b.dataset.v; $$(box + ' button').forEach(x => x.classList.toggle('on', x === b)); });
if (sel.t) pick(sel.t);
$('#next1').onclick = () => {
  if (!sel.t) { $('#err1').textContent = 'اختر مسارك أولًا: التوجيهي، أو الثقافة المالية، أو الجامعة.'; return; }
  step = 2; render(); $('#name').focus();
};
$('#pkBack').onclick = () => { step = 1; render(); };

// إظهار كلمة السر
$('#eye').onclick = () => { const p = $('#pass'); p.type = p.type === 'password' ? 'text' : 'password'; $('#eye').setAttribute('aria-label', p.type === 'password' ? 'إظهار كلمة المرور' : 'إخفاء كلمة المرور'); };

// حساب T حيّ: البريد مدين، كلمة السر دائن
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
let lastLen = 0;
function syncT() {
  const e = $('#email').value.trim(), p = $('#pass').value;
  const eOk = emailOk(e), pOk = forgot || p.length >= 8;
  $('#drv').innerHTML = `<span style="color:${eOk ? 'var(--ink)' : (e ? 'var(--mut)' : '#9AA79C')}">${esc(e)}</span><span class="caret">|</span>`;
  const crv = $('#crv');
  if (forgot) crv.innerHTML = '<span style="animation:none;color:#9AA79C;letter-spacing:0">—</span>';
  else if (p.length < lastLen || p.length === 0 || !crv.children.length && p.length > 1) crv.innerHTML = Array.from({ length: Math.min(p.length, 16) }, () => '<span style="animation:none">●</span>').join('');
  else for (let i = crv.children.length; i < Math.min(p.length, 16); i++) crv.insertAdjacentHTML('beforeend', '<span>●</span>');
  $$('#crv span').forEach(s => s.style.color = pOk ? 'var(--ink)' : '#9AA79C');
  lastLen = p.length;
  $('#drn').textContent = e.length; $('#crn').textContent = forgot ? '—' : p.length;
  $('#drn').classList.toggle('ok', eOk); $('#crn').classList.toggle('ok', pOk);
  $('#tcard').classList.toggle('ok', eOk && pOk);
}
$('#email').oninput = () => { clearBad(); syncT(); };
$('#pass').oninput = () => { clearBad(); syncT(); };

function clearBad() { $('#tcard .bad-stamp')?.remove(); $$('.input.bad').forEach(i => i.classList.remove('bad')); }
function fail(msg, field) {
  $('#err').textContent = msg;
  clearBad();
  if (field) $(field).classList.add('bad');
  $('#tcard').insertAdjacentHTML('beforeend', '<div class="bad-stamp">غير متوازن</div>');
  for (const el of [$('#auth'), $('#tcard')]) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  resetCaptcha();
}
function stamp() {
  clearBad();
  const t = $('#tcard'); t.classList.remove('thud', 'shake'); void t.offsetWidth; t.classList.add('thud');
  t.insertAdjacentHTML('beforeend', '<div class="seal"><div class="rg"></div><div class="st">مُرحَّل<br>✓</div></div>');
}
function welcome({ big, line, href, label }) {
  const w = document.createElement('div'); w.className = 'welcome';
  w.innerHTML = `<div class="in"><span class="k">قيد رقم ${$('#qn').textContent} · مُرحَّل</span>
    <b class="big">${big}</b><span class="l">${line}</span>
    ${href ? `<a class="cta" href="${href}" style="align-self:flex-start">${label} ${ARROW}</a>` : ''}<button class="back" type="button" style="align-self:flex-start">العودة إلى شاشة الدخول</button></div>`;
  document.body.append(w);
  w.querySelector('.back').onclick = () => { w.remove(); $('#tcard .seal')?.remove(); };
}

// Turnstile (حماية من البوتات)
let captchaId = null, captchaToken = null;
function resetCaptcha() { if (captchaId != null && window.turnstile) { window.turnstile.reset(captchaId); captchaToken = null; } }
if (TURNSTILE_SITE_KEY) {
  window.onTurnstileLoad = () => {
    captchaId = window.turnstile.render('#captcha', { sitekey: TURNSTILE_SITE_KEY, language: 'ar', theme: 'light', size: 'flexible',
      callback: (t) => { captchaToken = t; }, 'expired-callback': () => { captchaToken = null; }, 'error-callback': () => { captchaToken = null; } });
  };
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad&render=explicit';
  s.async = true; document.head.append(s);
}
const cap = () => (TURNSTILE_SITE_KEY ? { captchaToken } : {});

$('#form').onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  const email = $('#email').value.trim(), pass = $('#pass').value, btn = $('#go');
  if (mode === 'signup' && !forgot && $('#name').value.trim().length < 3) return fail('اكتب اسمك.', '#name');
  if (!emailOk(email)) return fail('اكتب بريدًا إلكترونيًا صحيحًا.', '#email');
  if (!forgot && pass.length < 8) return fail('يجب ألّا تقلّ كلمة المرور عن 8 أحرف.', '#pass');
  if (TURNSTILE_SITE_KEY && !captchaToken) return fail('انتظر لحظة حتى يكتمل التحقّق، ثم حاول مرة أخرى.');
  busy = true; btn.disabled = true;
  try {
    if (forgot) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here('reset.html'), ...cap() });
      if (error) throw error;
      stamp(); setTimeout(() => welcome({ big: 'تفقّد بريدك.', line: 'أرسلنا إليك رابطًا لتغيير كلمة المرور. إن لم يصلك خلال دقيقتين، فتفقّد مجلّد الرسائل غير المرغوب فيها (Spam).' }), 700);
    } else if (mode === 'login') {
      const { error } = await sb.auth.signInWithPassword({ email, password: pass, options: cap() });
      if (error) throw error;
      stamp(); setTimeout(() => location.replace(here(safeNext)), 950);
    } else {
      if (!sel.t) { step = 1; render(); throw new Error('__type'); }
      const name = $('#name').value.trim();
      const data = { full_name: name, track: sel.t, phone: $('#phone').value.trim() || null };
      if (sel.t === 'tawjihi') data.cohort = sel.c;
      if (sel.t === 'school') data.grade = sel.g;
      if (sel.t === 'uni') data.region = sel.r;
      const { data: res, error } = await sb.auth.signUp({ email, password: pass, options: { data, emailRedirectTo: here(safeNext), ...cap() } });
      if (error) throw error;
      if (res.user && res.user.identities && res.user.identities.length === 0) throw new Error('already registered');
      stamp();
      setTimeout(() => res.session
        ? welcome({ big: 'أهلًا بك.<br>دفترك جاهز.', line: `${esc(name.split(' ')[0])}، فتحنا لك حساب ${esc(trackName())}. الدرس الأول من كل وحدة متاح لك مجانًا، فابدأ خطوتك الأولى.`, href: safeNext, label: 'ادخل دفترك' })
        : welcome({ big: 'بقيت خطوة.', line: `أرسلنا رسالة تفعيل إلى <span dir="ltr">${esc(email)}</span>. اضغط الرابط الذي فيها لتدخل إلى دفترك مباشرة. إن لم تصلك خلال دقيقتين، فتفقّد مجلّد Spam.` }), 800);
    }
  } catch (err) {
    const m = err.message;
    if (m === '__type') $('#err1').textContent = 'اختر مسارك أولًا.';
    else fail(/captcha/i.test(m) ? 'لم ينجح التحقّق من أنك لست روبوتًا، حاول مرة أخرى.' : errText(err));
  }
  busy = false; btn.disabled = false;
};

$('#forgot').onclick = () => { forgot = true; render(); $('#email').focus(); };
$('#back').onclick = () => { forgot = false; render(); };

$('#google').onclick = async () => {
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here(safeNext) } });
  if (error) fail(errText(error));
};

if (qs.get('mode') === 'signup') { mode = 'signup'; step = 1; }
render();
