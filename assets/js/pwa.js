// تسجيل التطبيق + زر «ثبّت المنصة على موبايلك»
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
let deferred = null;
const dismissed = () => { try { return localStorage.getItem('mb_install_x') === '1'; } catch (e) { return false; } };

addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; show(); });
addEventListener('appinstalled', () => document.getElementById('installBar')?.remove());

function show() {
  if (standalone || dismissed() || document.getElementById('installBar')) return;
  if (!/(^|\/)(app|account)\.html$/.test(location.pathname)) return;
  if (!deferred && !ios) return;
  const bar = document.createElement('div');
  bar.id = 'installBar'; bar.className = 'install';
  bar.innerHTML = `<div><b>ثبّت المنصة على هاتفك</b><span>${ios ? 'اضغط زر المشاركة <b>⎋</b> في الأسفل، ثم «إضافة إلى الشاشة الرئيسية».' : 'تفتح كأنها تطبيق، بلمسة واحدة.'}</span></div>
    ${ios ? '' : '<button class="btn solid sm" id="installGo">تثبيت</button>'}<button class="x" id="installX" aria-label="إغلاق">×</button>`;
  document.body.append(bar);
  document.getElementById('installGo')?.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; bar.remove(); });
  document.getElementById('installX').addEventListener('click', () => { try { localStorage.setItem('mb_install_x', '1'); } catch (e) {} bar.remove(); });
}
if (ios) addEventListener('load', () => setTimeout(show, 1500));
