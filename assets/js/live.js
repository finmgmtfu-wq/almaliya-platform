// مواعيد البث متاحة للجميع؛ رابط الدخول والتسجيلات للمشتركين فقط
import { sb, session } from './sb.js';
import { $, esc, tabbar } from './ui.js';
import { studentContext } from './student.js';

const s = await session();
const ctx = s ? await studentContext() : null;
if (!s || ctx) draw();

async function draw() {
  if (ctx) tabbar('live.html');
  const track = ctx?.p.track;
  const since = new Date(Date.now() - 60 * 86400e3).toISOString();
  let q = sb.from('live_sessions').select('*').gt('starts_at', since).order('starts_at');
  if (track) q = q.in('track', [track, 'all']);
  const { data: ss } = await q;
  const ids = (ss || []).map(x => x.id);
  const { data: links } = ctx && ids.length ? await sb.from('live_links').select('*').in('session_id', ids) : { data: [] };
  const L = new Map((links || []).map(l => [l.session_id, l]));
  const now = Date.now();
  const end = (x) => new Date(x.starts_at).getTime() + x.duration_min * 60e3;
  const up = (ss || []).filter(x => end(x) > now), past = (ss || []).filter(x => end(x) <= now).reverse();
  const hasAccess = (links || []).length > 0 || ctx?.p.is_admin;
  const day = (d) => new Date(d).toLocaleDateString('ar-JO', { day: 'numeric' });
  const mon = (d) => new Date(d).toLocaleDateString('ar-JO', { month: 'long' });
  const tm = (d) => new Date(d).toLocaleString('ar-JO', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
  const row = (x, isPast) => {
    const l = L.get(x.id), t = new Date(x.starts_at).getTime(), onNow = !isPast && t - 15 * 60e3 < now;
    const act = !s ? '<a class="btn sm" href="login.html?mode=signup&next=live.html">أنشئ حسابًا</a>'
      : isPast ? (l?.recording_url ? `<a class="btn sm" href="${esc(l.recording_url)}" target="_blank" rel="noopener">شاهد التسجيل</a>` : '')
      : l?.join_url ? (onNow ? `<a class="cta sm" href="${esc(l.join_url)}" target="_blank" rel="noopener">ادخل البثّ الآن</a>` : '<span class="muted" style="font-size:13px">يظهر الرابط قبل البثّ بربع ساعة</span>')
      : '<a class="btn sm" href="pricing.html">للمشتركين</a>';
    return `<div class="ses ${onNow ? 'now' : ''} ${isPast ? 'past' : ''}"><div class="d"><b>${day(x.starts_at)}</b><span>${mon(x.starts_at)}</span></div>
      <div style="flex:1;min-width:0"><div class="muted" style="font-size:14px">${esc(tm(x.starts_at))} · ${x.duration_min} دقيقة</div><b style="font-size:18px">${esc(x.title)}</b>${x.description ? `<div class="muted" style="font-size:14.5px">${esc(x.description)}</div>` : ''}</div>
      <div class="act">${act}</div></div>`;
  };
  $('#main').innerHTML = `${s && !hasAccess && up.length ? '<div class="card dark" style="margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap"><span>البثّ المباشر متاح للمشتركين، ويمكنك متابعة المواعيد من هنا.</span><a class="pill" href="pricing.html">اطّلع على الباقات</a></div>' : ''}
    <h2 class="lh">المواعيد القادمة</h2>${up.map(x => row(x, false)).join('') || '<div class="card">لا توجد مواعيد جديدة الآن، وسنعلن عنها هنا أولًا بأول.</div>'}
    ${past.length && s ? `<h2 class="lh">بثوث سابقة</h2>${past.map(x => row(x, true)).join('')}` : ''}`;
}
