// الرأس والتذييل المشتركان: القائمة على الموبايل، الرابط النشط، أزرار الدخول حسب الحالة
import { session, profile } from './sb.js';
import { $, $$, reveals, focusCached, focusOf, showAll } from './ui.js';
import { WHATSAPP } from './config.js';

const page = location.pathname.split('/').pop() || 'index.html';
$$('#siteNav a').forEach(a => { if (a.getAttribute('href') === page) a.classList.add('on'); });

const burger = $('#burger'), nav = $('#siteNav');
burger?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
nav?.addEventListener('click', (e) => { if (e.target.closest('a')) nav.classList.remove('open'); });

$$('[data-wa]').forEach(a => { a.href = `https://wa.me/${WHATSAPP}`; a.target = '_blank'; });

const applyTrk = (t) => { if (t) document.body.dataset.trk = t; else delete document.body.dataset.trk; };
applyTrk(focusCached());
const ARROW = '<span class="ar"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>';
session().then(async (s) => {
  if (!s) { // زائر: نحترم اختياره إن اختار مساره، ونعرض له رابط «عرض كل المسارات»
    const sw = $('#trkSwitch'), v = focusCached() || (showAll() ? 'x' : null);
    if (sw && v) { sw.hidden = false; sw.textContent = showAll() ? ' · العودة إلى مساري' : ' · عرض كل المسارات'; sw.onclick = (e) => { e.preventDefault(); try { showAll() ? sessionStorage.removeItem('mb_all') : sessionStorage.setItem('mb_all', '1'); } catch (er) {} location.reload(); }; }
    return;
  }
  const p = await profile().catch(() => null);
  const ft = p && !p.is_admin ? p.track : null;
  try { ft ? localStorage.setItem('mb_trk', ft) : localStorage.removeItem('mb_trk'); } catch (e) {}
  applyTrk(focusOf(p));
  const sw = $('#trkSwitch');
  if (sw && ft) {
    sw.hidden = false;
    sw.textContent = showAll() ? ' · العودة إلى مساري' : ' · عرض كل المسارات';
    sw.onclick = (e) => { e.preventDefault(); try { showAll() ? sessionStorage.removeItem('mb_all') : sessionStorage.setItem('mb_all', '1'); } catch (er) {} location.reload(); };
  }
  const box = $('#authBtns');
  if (box) box.innerHTML = `${p?.is_admin ? '<a class="in" href="admin.html">الإدارة</a>' : ''}<a class="in" href="account.html">حسابي</a><a class="cta sm" href="app.html">دفتري ${ARROW}</a>`;
  const mob = $('#mobIn'); if (mob) { mob.textContent = 'حسابي'; mob.href = 'account.html'; }
});

reveals();
