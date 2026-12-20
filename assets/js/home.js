import { sb, session } from './sb.js';
import { $, $$, esc, reveals, priceOf, num } from './ui.js';
import { WHATSAPP } from './config.js';

$('#wa').href = `https://wa.me/${WHATSAPP}`;

// لو داخل، غيّر الأزرار
session().then(s => {
  if (s) $('#authBtns').innerHTML = '<a class="btn solid sm" href="app.html">افتح دفتري ←</a>';
});

// الأشرطة المتحركة
const words = ['القيد المزدوج', 'دفتر اليومية', 'دفتر الأستاذ', 'ميزان المراجعة', 'القوائم المالية', 'التحليل المالي', 'البنك المركزي', 'الاستثمار', 'الميزانية الشخصية', 'دراسة الجدوى'];
const row = (arr, sep) => arr.map(w => `<span>${esc(w)}</span><span style="color:var(--red)">${sep}</span>`).join('');
$('#tick1').innerHTML = row([...words, ...words], '✦');
$('#tick2').innerHTML = row(Array(10).fill('مدين = دائن'), '');

// عدّاد الأرقام
$$('[data-count]').forEach(el => {
  const to = +el.dataset.count, t0 = performance.now() + 1200, d = 1400;
  const step = (t) => {
    const k = Math.min(1, Math.max(0, (t - t0) / d));
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US');
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});

reveals();
$$('.acc').forEach(a => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { a.classList.add('in'); o.disconnect(); } }, { threshold: .5 }).observe(a));

// جرّب حالاً: سحب وإفلات، أو ضغط ثم ضغط
const answer = { car: 'dr', bank: 'cr' };
const label = { car: 'ح/ السيارة', bank: 'ح/ البنك' };
let picked = null;
const placed = {};
function place(acc, side, dropEl) {
  const msg = $('#tryMsg');
  if (answer[acc] !== side) {
    dropEl.classList.add('shake'); setTimeout(() => dropEl.classList.remove('shake'), 500);
    msg.style.color = 'var(--red)';
    msg.textContent = acc === 'car' ? 'السيارة دخلت للشركة — الأصل اللي بيزيد بيكون مدين.' : 'البنك طلع منه المبلغ — الأصل اللي بينقص بيكون دائن.';
    return;
  }
  dropEl.textContent = (side === 'dr' ? 'من ' : 'إلى ') + label[acc];
  dropEl.classList.add('ok'); placed[acc] = true;
  $(`.pill[data-acc="${acc}"]`).disabled = true;
  if (placed.car && placed.bank) { msg.style.color = 'var(--green)'; msg.textContent = 'مزبوط! القيد متوازن: مدين 10,000 = دائن 10,000 ✓'; }
  else { msg.style.color = 'var(--ink2)'; msg.textContent = 'تمام، كمّل الطرف الثاني.'; }
}
$$('.pill').forEach(p => {
  p.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', p.dataset.acc); });
  p.addEventListener('click', () => { picked = p.dataset.acc; $$('.pill').forEach(x => x.classList.toggle('solid', x === p)); });
});
$$('.drop').forEach(d => {
  d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('over'); });
  d.addEventListener('dragleave', () => d.classList.remove('over'));
  d.addEventListener('drop', e => { e.preventDefault(); d.classList.remove('over'); place(e.dataTransfer.getData('text/plain'), d.dataset.side, d); });
  d.addEventListener('click', () => { if (picked) { place(picked, d.dataset.side, d); picked = null; $$('.pill').forEach(x => x.classList.remove('solid')); } });
});

// فهرس الوحدة الأولى من قاعدة البيانات
(async () => {
  const { data: unit } = await sb.from('units').select('id,title').eq('track', 'tawjihi').eq('grade', 12).eq('seq', 1).maybeSingle();
  const body = $('#idxBody');
  if (!unit) { body.innerHTML = '<tr><td colspan="4" class="muted">الفهرس بيظهر قريباً.</td></tr>'; return; }
  $('#idxTitle').textContent = 'فهرس الوحدة الأولى: ' + unit.title;
  const { data: ls } = await sb.from('lessons').select('id,seq,title,pages,is_free').eq('unit_id', unit.id).order('seq');
  body.innerHTML = (ls || []).map(l => `<tr class="reveal"><td>1.${l.seq}</td><td><a href="lesson.html?id=${l.id}" style="text-decoration:none;font-weight:600">${esc(l.title)}</a></td>
    <td class="mono muted">${l.pages ? 'ص ' + esc(l.pages) : ''}</td><td>${l.is_free ? '<span class="tag-free">مجاني</span>' : '<span class="muted" style="font-size:13px">للمشتركين</span>'}</td></tr>`).join('');
  reveals();
})();

// البث الجاي
(async () => {
  const { data } = await sb.from('live_sessions').select('title,starts_at').gt('starts_at', new Date().toISOString()).order('starts_at').limit(1);
  const next = data?.[0];
  if (!next) { $('#cd').classList.add('hidden'); $('#liveNone').classList.remove('hidden'); return; }
  $('#liveTitle').textContent = next.title + ' — البث الجاي بعد:';
  const t = new Date(next.starts_at).getTime();
  const b = $$('#cd b');
  const tick = () => {
    let s = Math.max(0, Math.floor((t - Date.now()) / 1000));
    const v = [s % 60, Math.floor(s / 60) % 60, Math.floor(s / 3600) % 24, Math.floor(s / 86400)];
    v.forEach((x, i) => b[i].textContent = String(x).padStart(2, '0'));
  };
  tick(); setInterval(tick, 1000);
})();

// الفاتورة
(async () => {
  const { data } = await sb.from('plans').select('*').in('code', ['t09_full', 'sc_family', 'uni_course']);
  const order = { t09_full: 'توجيهي · المسار كامل', sc_family: 'الثقافة المالية 7–11 · العائلة', uni_course: 'جامعة · مبادئ المحاسبة 1' };
  const rows = (data || []).sort((a, b) => Object.keys(order).indexOf(a.code) - Object.keys(order).indexOf(b.code));
  $('#invRows').innerHTML = rows.map(p => { const pr = priceOf(p); return `<div class="r"><b class="display" style="font-size:20px">${esc(order[p.code])}</b><span class="dots"></span><span class="mono">${num(pr.v)} ${pr.cur}</span></div>`; }).join('')
    || '<div class="r muted">الأسعار بتظهر قريباً.</div>';
})();
