import { sb, session, here } from './sb.js';
import { $, $$, errText } from './ui.js';

const qs = new URLSearchParams(location.search);
const next = qs.get('next');
const safeNext = next && /^[a-z]+\.html(\?[\w=&%-]*)?$/i.test(next) ? next : 'app.html';
let mode = 'login', forgot = false;
let sel = { t: qs.get('track') || null, c: '2009' };

// خلفية أعمدة أرقام خافتة
$('#lines').innerHTML = Array.from({ length: 14 }, () => `<div>${Array.from({ length: 22 }, () => Math.floor(Math.random() * 10)).join(' ')}</div>`).join('');

session().then(s => { if (s) location.replace(here(safeNext)); });

function setMode(m) {
  mode = m; forgot = false;
  $('#mLogin').classList.toggle('on', m === 'login'); $('#mSignup').classList.toggle('on', m === 'signup');
  $('#signupOnly').classList.toggle('hidden', m !== 'signup');
  $('#passF').classList.remove('hidden'); $('#google').classList.remove('hidden');
  $('#h1').textContent = m === 'login' ? 'ادخل حسابك.' : 'افتح حسابك.';
  $('#go').textContent = m === 'login' ? 'ادخل' : 'افتح الحساب';
  $('#pass').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  $('#err').textContent = '';
}
$('#mLogin').onclick = () => setMode('login');
$('#mSignup').onclick = () => setMode('signup');
if (qs.get('mode') === 'signup') setMode('signup');

function pickType(t, c) {
  sel = { t, c: c || sel.c };
  $$('#types button').forEach(b => b.classList.toggle('on', b.dataset.t === t && (t !== 'tawjihi' || b.dataset.c === sel.c)));
  $('#gradeF').classList.toggle('hidden', t !== 'school');
  $('#regionF').classList.toggle('hidden', t !== 'uni');
}
$$('#types button').forEach(b => b.onclick = () => pickType(b.dataset.t, b.dataset.c));
if (sel.t) pickType(sel.t, sel.c);

// حساب T: البريد مدين، كلمة السر دائن
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
function syncT() {
  const e = $('#email').value.trim(), p = $('#pass').value;
  $('#drv').textContent = e || '—';
  $('#crv').textContent = p ? '•'.repeat(Math.min(p.length, 18)) : '—';
  $('#drn').textContent = e.length; $('#crn').textContent = p.length;
  $('#tacc').classList.toggle('ok', emailOk(e) && (forgot || p.length >= 8));
}
$('#email').oninput = syncT; $('#pass').oninput = syncT;

function fail(msg) {
  $('#err').textContent = msg;
  const f = $('#tacc'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
}
function stamped(title, sub, go) {
  $('#doneT').textContent = title; $('#doneS').textContent = sub || '';
  $('#done').classList.remove('hidden');
  if (go) setTimeout(() => location.replace(here(go)), 1300);
}

$('#form').onsubmit = async (e) => {
  e.preventDefault();
  const email = $('#email').value.trim(), pass = $('#pass').value, btn = $('#go');
  if (!emailOk(email)) return fail('اكتب بريد إلكتروني صحيح — غير متوازن.');
  if (forgot) {
    btn.disabled = true;
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here('reset.html') });
    btn.disabled = false;
    if (error) return fail(errText(error));
    return stamped('شيّك بريدك', 'بعتنالك رابط تغيّر فيه كلمة السر.');
  }
  if (pass.length < 8) return fail('كلمة السر لازم تكون 8 أحرف على الأقل — غير متوازن.');
  btn.disabled = true;
  try {
    if (mode === 'login') {
      const { error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) throw error;
      stamped('أهلاً فيك من جديد!', 'بنفتحلك دفترك…', safeNext);
    } else {
      const name = $('#name').value.trim();
      if (name.length < 3) throw new Error('اكتب اسمك');
      if (!sel.t) throw new Error('اختار حسابك: توجيهي، ثقافة مالية، أو جامعة');
      const data = { full_name: name, track: sel.t, phone: $('#phone').value.trim() || null };
      if (sel.t === 'tawjihi') data.cohort = sel.c;
      if (sel.t === 'school') data.grade = $('#grade').value;
      if (sel.t === 'uni') data.region = $('#region').value;
      const { data: res, error } = await sb.auth.signUp({ email, password: pass, options: { data, emailRedirectTo: here('app.html') } });
      if (error) throw error;
      if (res.user && res.user.identities && res.user.identities.length === 0) throw new Error('already registered');
      if (res.session) stamped('انفتح حسابك!', 'بنفتحلك دفترك…', 'app.html');
      else stamped('ضايل خطوة', 'بعتنالك رسالة تفعيل على بريدك. اضغط الرابط اللي فيها وبتدخل على طول.');
    }
  } catch (err) { fail(err.message === 'اكتب اسمك' || err.message.startsWith('اختار') ? err.message : errText(err)); }
  btn.disabled = false;
};

$('#forgot').onclick = () => {
  forgot = !forgot;
  $('#passF').classList.toggle('hidden', forgot); $('#signupOnly').classList.add('hidden'); $('#google').classList.toggle('hidden', forgot);
  $('#h1').textContent = forgot ? 'نسيت كلمة السر؟' : (mode === 'login' ? 'ادخل حسابك.' : 'افتح حسابك.');
  $('#go').textContent = forgot ? 'ابعتلي رابط' : (mode === 'login' ? 'ادخل' : 'افتح الحساب');
  $('#forgot').textContent = forgot ? 'رجوع للدخول' : 'نسيت كلمة السر؟';
  if (!forgot && mode === 'signup') $('#signupOnly').classList.remove('hidden');
  syncT();
};

$('#google').onclick = async () => {
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here(safeNext) } });
  if (error) fail(errText(error));
};
