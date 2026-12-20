import { sb, session, here } from './sb.js';
import { $, errText, toast } from './ui.js';
let ready = false;
sb.auth.onAuthStateChange((ev, s) => { if (s) ready = true; });
session().then(s => { if (s) ready = true; });
setTimeout(() => { if (!ready) $('#err').textContent = 'الرابط انتهى أو مش صحيح — اطلب رابط جديد من صفحة الدخول.'; }, 2500);
$('#f').onsubmit = async (e) => {
  e.preventDefault();
  const a = $('#p1').value, b = $('#p2').value;
  if (a.length < 8) return $('#err').textContent = 'كلمة السر لازم تكون 8 أحرف على الأقل';
  if (a !== b) return $('#err').textContent = 'الكلمتين مش متطابقات';
  $('#go').disabled = true;
  const { error } = await sb.auth.updateUser({ password: a });
  $('#go').disabled = false;
  if (error) return $('#err').textContent = errText(error);
  toast('انحفظت كلمة السر ✓'); setTimeout(() => location.replace(here('app.html')), 1000);
};
