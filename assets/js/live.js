import { sb } from './sb.js';
import { $, esc, tabbar, fmtDate } from './ui.js';
import { studentContext } from './student.js';

const ctx = await studentContext();
if (ctx) {
  tabbar('live.html');
  const track = ctx.p.track;
  const since = new Date(Date.now() - 60 * 86400e3).toISOString();
  const { data: ss } = await sb.from('live_sessions').select('*').in('track', [track, 'all']).gt('starts_at', since).order('starts_at');
  const ids = (ss || []).map(s => s.id);
  const { data: links } = ids.length ? await sb.from('live_links').select('*').in('session_id', ids) : { data: [] };
  const L = new Map((links || []).map(l => [l.session_id, l]));
  const now = Date.now();
  const up = (ss || []).filter(s => new Date(s.starts_at).getTime() + s.duration_min * 60e3 > now);
  const past = (ss || []).filter(s => new Date(s.starts_at).getTime() + s.duration_min * 60e3 <= now).reverse();
  const hasAccess = links?.length > 0 || ctx.p.is_admin;
  const row = (s, isPast) => {
    const l = L.get(s.id), t = new Date(s.starts_at).getTime(), onNow = t - 15 * 60e3 < now && !isPast;
    const btn = isPast ? (l?.recording_url ? `<a class="btn sm" href="${esc(l.recording_url)}" target="_blank" rel="noopener">شوف التسجيل</a>` : '')
      : l?.join_url ? (onNow ? `<a class="btn solid sm" href="${esc(l.join_url)}" target="_blank" rel="noopener">ادخل البث ←</a>` : '<span class="muted" style="font-size:13px">الرابط بيظهر قبل البث بربع ساعة</span>')
      : '<a class="btn sm" href="pricing.html">🔒 للمشتركين</a>';
    return `<div class="lesson-row" style="align-items:flex-start"><div style="flex:1"><div class="kicker">${esc(fmtDate(s.starts_at))} · ${s.duration_min} دقيقة</div>
      <b style="font-size:18px">${esc(s.title)}</b>${s.description ? `<div class="muted" style="font-size:14px">${esc(s.description)}</div>` : ''}</div>${btn}</div>`;
  };
  $('#main').innerHTML = `<div class="kicker" style="color:var(--red)">● على الهواء من داخل المنصة</div><h1 class="display" style="font-size:48px;margin:4px 0 20px">البث المباشر.</h1>
    ${!hasAccess && up.length ? '<div class="card" style="margin-bottom:16px">البث للمشتركين. <a href="pricing.html">شوف الباقات</a></div>' : ''}
    <div class="unit-h"><b class="display" style="font-size:22px">الجاي</b></div>${up.map(s => row(s, false)).join('') || '<p class="muted">ما في مواعيد جديدة هلأ — بنعلن هون أول بأول.</p>'}
    ${past.length ? `<div class="unit-h"><b class="display" style="font-size:22px">السابق</b></div>${past.map(s => row(s, true)).join('')}` : ''}`;
}
