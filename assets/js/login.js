import { sb, session, here } from './sb.js';
import { $, $$, esc, errText } from './ui.js';
import { TURNSTILE_SITE_KEY } from './config.js';

const qs = new URLSearchParams(location.search);
const next = qs.get('next');
const safeNext = next && /^[a-z]+\.html(\?[\w=&%-]*)?$/i.test(next) ? next : 'app.html';
let mode = 'login', forgot = false, bad = 0, busy = false;
let sel = { t: ['tawjihi', 'school', 'uni'].includes(qs.get('track')) ? qs.get('track') : null, c: '2009' };
const NAMES = { tawjihi: 'التوجيهي', school: 'الثقافة المالية', uni: 'الجامعة' };

// العدّادات بالخلفية
const col = (seq) => Array.from({ length: 42 }, (_, i) => seq[i % seq.length]).join('<br>');
$('#odo1').innerHTML = col('0123456789'); $('#odo2').innerHTML = col('5820941736');
$('#qn').textContent = String(Math.floor(1000 + Math.random() * 8999)).padStart(4, '0');

session().then(s => { if (s) location.replace(here(safeNext)); });

// العنوان المكتوب بخط اليد — بينعاد رسمه كل ما يتغير
function title(t) {
  const svg = $('#htitle'); svg.setAttribute('aria-label', t);
  svg.innerHTML = `<text x="388" y="60" direction="rtl" text-anchor="start" font-size="${t.length > 12 ? 46 : 54}">${esc(t)}</text>`;
}

function setMode(m) {
  mode = m; forgot = false;
  $('#mLogin').classList.toggle('on', m === 'login'); $('#mSignup').classList.toggle('on', m === 'signup');
  $('#signupOnly').classList.toggle('hidden', m !== 'signup');
  $('#passF').classList.remove('hidden'); $('#google').classList.remove('hidden');
  title(m === 'login' ? 'ادخل حسابك.' : 'افتح حسابك.');
  $('#go').textContent = m === 'login' ? 'رحّل وادخل' : 'رحّل وافتح الحساب';
  $('#forgot').textContent = 'نسيت كلمة السر؟';
  $('#pass').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  $('#err').textContent = ''; clearBad(); syncT();
}
$('#mLogin').onclick = () => setMode('login');
$('#mSignup').onclick = () => setMode('signup');

function pickType(t, c) {
  sel = { t, c: c || sel.c };
  $$('#types button').forEach(b => b.classList.toggle('on', b.dataset.t === t && (t !== 'tawjihi' || b.dataset.c === sel.c)));
  $('#gradeF').classList.toggle('hidden', t !== 'school');
  $('#regionF').classList.toggle('hidden', t !== 'uni');
}
$$('#types button').forEach(b => b.onclick = () => pickType(b.dataset.t, b.dataset.c));
if (sel.t) pickType(sel.t, sel.c);

// حساب T حيّ: البريد مدين، كلمة السر دائن
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
let lastLen = 0;
function syncT() {
  const e = $('#email').value.trim(), p = $('#pass').value;
  const eOk = emailOk(e), pOk = forgot || p.length >= 8;
  $('#drv').innerHTML = `<span style="color:${eOk ? 'var(--ink)' : (e ? 'var(--ink2)' : 'var(--muted)')}">${esc(e)}</span><span class="caret">|</span>`;
  const crv = $('#crv');
  if (forgot) crv.innerHTML = '<span style="color:var(--muted);letter-spacing:0;font-size:12px">—</span>';
  else if (p.length < lastLen || p.length === 0) crv.innerHTML = Array.from({ length: Math.min(p.length, 16) }, () => `<span style="animation:none;color:${pOk ? 'var(--ink)' : 'var(--muted)'}">●</span>`).join('');
  else for (let i = crv.children.length; i < Math.min(p.length, 16); i++) crv.insertAdjacentHTML('beforeend', '<span>●</span>');
  $$('#crv span').forEach(s => s.style.color = pOk ? 'var(--ink)' : 'var(--muted)');
  lastLen = p.length;
  $('#drn').textContent = e.length; $('#crn').textContent = forgot ? '—' : p.length;
  $('#drn').style.color = eOk ? 'var(--green)' : 'var(--muted)'; $('#crn').style.color = pOk ? 'var(--green)' : 'var(--muted)';
  $('#tcard').classList.toggle('ok', eOk && pOk);
}
$('#email').oninput = () => { clearBad(); syncT(); };
$('#pass').oninput = () => { clearBad(); syncT(); };
syncT();
if (qs.get('mode') === 'signup') setMode('signup');

function clearBad() { $('#tcard .bad-stamp')?.remove(); }
function fail(msg) {
  $('#err').textContent = msg;
  clearBad();
  $('#tcard').insertAdjacentHTML('beforeend', '<div class="bad-stamp">غير متوازن</div>');
  const a = $('#auth'); a.classList.remove('shakeA', 'shakeB'); void a.offsetWidth; a.classList.add(++bad % 2 ? 'shakeA' : 'shakeB');
  resetCaptcha();
}
function stamp() {
  clearBad();
  const t = $('#tcard'); t.classList.remove('thud'); void t.offsetWidth; t.classList.add('thud');
  t.insertAdjacentHTML('beforeend', '<div class="seal"><div class="rg"></div><div class="st">مُرحَّل<br>✓</div></div>');
}
function welcome({ big, line, href, label }) {
  const w = document.createElement('div'); w.className = 'welcome';
  w.innerHTML = `<div class="in"><span class="mono" style="font-size:12px;color:#B8AE9C">قيد رقم ${$('#qn').textContent} · مُرحَّل</span>
    <b class="big">${big}</b><span style="font-size:16px;line-height:1.8;color:#CFC7B8">${line}</span>
    ${href ? `<a class="go" href="${href}">${label} ←</a>` : ''}<button class="back" type="button">رجّعني لشاشة الدخول</button></div>`;
  document.body.append(w);
  w.querySelector('.back').onclick = () => { w.remove(); $('#tcard .seal')?.remove(); };
}

// Turnstile (حماية من البوتات) — بيشتغل بس لما تحط مفتاح الموقع بـ config.js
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
  if (!emailOk(email)) return fail('اكتب بريد إلكتروني صحيح.');
  if (TURNSTILE_SITE_KEY && !captchaToken) return fail('استنى لحظة لحتى يخلص التحقق تحت، وجرّب مرة ثانية.');
  busy = true; btn.disabled = true;
  try {
    if (forgot) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here('reset.html'), ...cap() });
      if (error) throw error;
      stamp(); setTimeout(() => welcome({ big: 'شيّك بريدك.', line: 'بعتنالك رابط تغيّر فيه كلمة السر. إذا ما وصل خلال دقيقتين، شيّك على Spam.' }), 700);
    } else if (pass.length < 8) {
      throw new Error('__short');
    } else if (mode === 'login') {
      const { error } = await sb.auth.signInWithPassword({ email, password: pass, options: cap() });
      if (error) throw error;
      stamp(); setTimeout(() => location.replace(here(safeNext)), 950);
    } else {
      const name = $('#name').value.trim();
      if (name.length < 3) throw new Error('__name');
      if (!sel.t) throw new Error('__type');
      const data = { full_name: name, track: sel.t, phone: $('#phone').value.trim() || null };
      if (sel.t === 'tawjihi') data.cohort = sel.c;
      if (sel.t === 'school') data.grade = $('#grade').value;
      if (sel.t === 'uni') data.region = $('#region').value;
      const { data: res, error } = await sb.auth.signUp({ email, password: pass, options: { data, emailRedirectTo: here('app.html'), ...cap() } });
      if (error) throw error;
      if (res.user && res.user.identities && res.user.identities.length === 0) throw new Error('already registered');
      const nm = sel.t === 'tawjihi' ? (sel.c === '2008' ? 'التوجيهي · تكميلي' : 'التوجيهي · جيل 2009') : NAMES[sel.t];
      stamp();
      setTimeout(() => res.session
        ? welcome({ big: 'أهلاً فيك.<br>دفترك جاهز.', line: `${esc(name.split(' ')[0])}، فتحنالك ح/ ${esc(nm)}. أول درس من كل وحدة مفتوح إلك ببلاش.`, href: 'app.html', label: `ادخل ح/ ${esc(NAMES[sel.t])}` })
        : welcome({ big: 'ضايل خطوة.', line: `بعتنا رسالة تفعيل على <span dir="ltr">${esc(email)}</span>. اضغط الرابط اللي فيها وبتدخل على دفترك على طول. إذا ما وصلت خلال دقيقتين، شيّك على Spam.` }), 800);
    }
  } catch (err) {
    const m = err.message;
    fail(m === '__short' ? 'كلمة السر لازم تكون 8 أحرف على الأقل.' : m === '__name' ? 'اكتب اسمك.' : m === '__type' ? 'اختار حسابك: توجيهي، ثقافة مالية، أو جامعة.' : /captcha/i.test(m) ? 'التحقق من إنك مش روبوت ما زبط — جرّب مرة ثانية.' : errText(err));
  }
  busy = false; btn.disabled = false;
};

$('#forgot').onclick = () => {
  forgot = !forgot; clearBad();
  $('#passF').classList.toggle('hidden', forgot); $('#signupOnly').classList.toggle('hidden', forgot || mode !== 'signup'); $('#google').classList.toggle('hidden', forgot);
  title(forgot ? 'نسيت كلمة السر؟' : (mode === 'login' ? 'ادخل حسابك.' : 'افتح حسابك.'));
  $('#go').textContent = forgot ? 'ابعتلي رابط' : (mode === 'login' ? 'رحّل وادخل' : 'رحّل وافتح الحساب');
  $('#forgot').textContent = forgot ? 'رجوع للدخول' : 'نسيت كلمة السر؟';
  syncT();
};

$('#google').onclick = async () => {
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here(safeNext) } });
  if (error) fail(errText(error));
};
