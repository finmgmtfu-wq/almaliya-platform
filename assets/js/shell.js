// الرأس والتذييل المشتركان: القائمة على الموبايل، الرابط النشط، أزرار الدخول حسب الحالة
import { session, profile } from './sb.js';
import { $, $$, reveals } from './ui.js';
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

const ARROW = '<span class="ar"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>';
session().then(async (s) => {
  if (!s) return;
  const p = await profile().catch(() => null);
  const box = $('#authBtns');
  if (box) box.innerHTML = `${p?.is_admin ? '<a class="in" href="admin.html">الإدارة</a>' : ''}<a class="in" href="account.html">حسابي</a><a class="cta sm" href="app.html">دفتري ${ARROW}</a>`;
  const mob = $('#mobIn'); if (mob) { mob.textContent = 'حسابي'; mob.href = 'account.html'; }
});

reveals();
