import { sb, signOut, profile } from './sb.js';
import { $, $$, esc, tabbar, toast, errText, TRACK, GRADE, REGION, fmtDate } from './ui.js';
import { studentContext, setLearner } from './student.js';
import { WHATSAPP } from './config.js';

const ctx = await studentContext();
if (ctx) draw();

async function draw() {
  tabbar('account.html');
  const p = await profile(true);
  const [{ data: subs }, { data: reqs }, { data: plans }, { data: learners }] = await Promise.all([
    sb.from('subscriptions').select('*, units(title,seq)').eq('account_id', p.id).order('created_at', { ascending: false }),
    sb.from('payment_requests').select('*').eq('account_id', p.id).order('created_at', { ascending: false }).limit(20),
    sb.from('plans').select('code,title'),
    p.track === 'school' ? sb.from('learners').select('*').eq('account_id', p.id).order('created_at') : Promise.resolve({ data: [] })
  ]);
  const PT = Object.fromEntries((plans || []).map(x => [x.code, x.title]));
  const hasFamily = (subs || []).some(s => s.plan_code === 'sc_family' && s.status === 'active');
  const st = { pending: ['بانتظار المراجعة', 'var(--muted)'], approved: ['مفعّل ✓', 'var(--green)'], rejected: ['مرفوض', 'var(--red)'] };
  $('#main').innerHTML = `<h1 class="display" style="font-size:46px;margin:0 0 4px">حسابي.</h1><p class="muted mono" dir="ltr" style="text-align:right">${esc(p.email)}</p>
  <section class="sheet" style="padding:22px;margin:18px 0">
    <div class="field"><label for="n">الاسم</label><input class="input" id="n" value="${esc(p.full_name)}" maxlength="60"></div>
    <div class="field"><label for="ph">الموبايل</label><input class="input" id="ph" value="${esc(p.phone || '')}" dir="ltr" inputmode="tel"></div>
    <div class="field"><label for="t">حسابي</label><select class="input" id="t">
      <option value="tawjihi|2009">توجيهي جيل 2009</option><option value="tawjihi|2008">تكميلي جيل 2008</option>
      <option value="school|">الثقافة المالية 7–11</option><option value="uni|">جامعة · مبادئ المحاسبة 1</option></select></div>
    <div class="field ${p.track === 'school' ? '' : 'hidden'}" id="gf"><label for="g">الصف</label><select class="input" id="g">${[7, 8, 9, 10, 11].map(g => `<option value="${g}">${GRADE[g]}</option>`).join('')}</select></div>
    <div class="field ${p.track === 'uni' ? '' : 'hidden'}" id="rf"><label for="r">المنطقة</label><select class="input" id="r">${Object.entries(REGION).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    <button class="btn solid" id="save">احفظ</button>
  </section>
  ${p.track === 'school' ? `<section style="margin:26px 0"><div class="unit-h"><b class="display" style="font-size:22px">ملفات الطلاب</b><span class="kicker">${(learners || []).length} / 3</span></div>
    <p class="muted" style="font-size:14px">${hasFamily ? 'باقة العائلة: ضيف لحد 3 طلاب، كل واحد بصفّه وتقدّمه.' : 'ملفات الطلاب بتشتغل مع باقة العائلة (لحد 3 طلاب).'}</p>
    ${(learners || []).map(l => `<div class="lesson-row"><span class="t">${esc(l.name)}</span><span class="muted">الصف ${GRADE[l.grade]}</span><button class="link" data-del="${l.id}">حذف</button></div>`).join('')}
    ${hasFamily && (learners || []).length < 3 ? `<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><input class="input" id="ln" placeholder="اسم الطالب" style="flex:2;min-width:160px"><select class="input" id="lg" style="flex:1;min-width:120px">${[7, 8, 9, 10, 11].map(g => `<option value="${g}">${GRADE[g]}</option>`).join('')}</select><button class="btn solid" id="ladd">ضيف</button></div>` : ''}
  </section>` : ''}
  <section style="margin:26px 0"><div class="unit-h"><b class="display" style="font-size:22px">اشتراكاتي</b></div>
    ${(subs || []).map(s => { const on = s.status === 'active' && (!s.ends_at || new Date(s.ends_at) > new Date());
      return `<div class="lesson-row"><span class="t">${esc(PT[s.plan_code] || s.plan_code || 'اشتراك')}${s.units ? ' · ' + esc(s.units.title) : ''}${s.grade ? ' · الصف ' + GRADE[s.grade] : ''}</span>
        <span style="color:${on ? 'var(--green)' : 'var(--muted)'};font-size:14px">${on ? (s.ends_at ? 'لحد ' + fmtDate(s.ends_at, false) : 'فعّال') : 'منتهي'}</span></div>`; }).join('') || '<p class="muted">ما عندك اشتراكات لسا. <a href="pricing.html">شوف الباقات</a></p>'}
  </section>
  ${reqs?.length ? `<section style="margin:26px 0"><div class="unit-h"><b class="display" style="font-size:22px">طلبات الدفع</b></div>
    ${reqs.map(r => `<div class="lesson-row"><span class="t">${esc(PT[r.plan_code] || r.plan_code)} · <span class="mono">${r.amount} د.أ</span></span><span class="muted" style="font-size:13px">${esc(fmtDate(r.created_at, false))}</span>
      <span style="color:${st[r.status][1]};font-weight:600;font-size:14px">${st[r.status][0]}</span></div>${r.admin_note ? `<p class="muted" style="font-size:13px;margin:4px 0 0">${esc(r.admin_note)}</p>` : ''}`).join('')}</section>` : ''}
  <section style="margin:26px 0 40px;display:flex;gap:10px;flex-wrap:wrap">
    <a class="btn" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">تواصل على واتساب</a>
    <a class="btn" href="reset.html">غيّر كلمة السر</a>
    <button class="btn" id="out">اطلع من الحساب</button>
  </section>`;
  $('#t').value = p.track === 'tawjihi' ? `tawjihi|${p.cohort || '2009'}` : `${p.track}|`;
  $('#g').value = p.grade || 9; $('#r').value = p.region || 'jo';
  $('#t').onchange = () => { const t = $('#t').value.split('|')[0]; $('#gf').classList.toggle('hidden', t !== 'school'); $('#rf').classList.toggle('hidden', t !== 'uni'); };
  $('#save').onclick = async () => {
    const [track, cohort] = $('#t').value.split('|');
    const { error } = await sb.from('profiles').update({ full_name: $('#n').value.trim(), phone: $('#ph').value.trim() || null, track,
      cohort: track === 'tawjihi' ? cohort : null, grade: track === 'school' ? +$('#g').value : null, region: track === 'uni' ? $('#r').value : 'jo' }).eq('id', p.id);
    if (error) return toast(errText(error), true);
    toast('انحفظ ✓'); draw();
  };
  $('#ladd')?.addEventListener('click', async () => {
    const name = $('#ln').value.trim(); if (name.length < 2) return toast('اكتب اسم الطالب', true);
    const { error } = await sb.from('learners').insert({ account_id: p.id, name, grade: +$('#lg').value });
    if (error) return toast(errText(error), true); draw();
  });
  $$('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm('حذف ملف الطالب وتقدّمه؟')) return;
    await sb.from('learners').delete().eq('id', b.dataset.del); setLearner(null); draw();
  });
  $('#out').onclick = signOut;
}
