import { sb, requireAuth, signOut } from './sb.js';
import { $, $$, esc, h, toast, errText, fmtDate, GRADE, TRACK, num } from './ui.js';


const TABS = [['home', 'الملخص'], ['pay', 'طلبات الدفع'], ['students', 'الطلاب'], ['lessons', 'الدروس'], ['questions', 'الأسئلة'], ['live', 'البث'], ['plans', 'الباقات'], ['books', 'الدوسيات']];
let PLANS = [], UNITS = [];

async function init() {
  $('#out').onclick = signOut;
  $('#tabs').innerHTML = TABS.map(([k, l]) => `<button data-k="${k}">${l}</button>`).join('');
  $$('#tabs button').forEach(b => b.onclick = () => go(b.dataset.k));
  [{ data: PLANS }, { data: UNITS }] = await Promise.all([sb.from('plans').select('*').order('track').order('sort'), sb.from('units').select('*').order('track').order('grade').order('seq')]);
  const [k0, arg] = location.hash.slice(1).split('=');
  go(k0 || 'home', arg);
  liveAlerts();
}
function go(k, arg) {
  if (!arg) location.hash = k;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  const v = $('#view'); v.innerHTML = '<p class="muted">جارٍ التحميل…</p>';
  k === 'pay' ? pay(v, 'pending', arg) : ({ home, pay, students, lessons, questions, live, plans, books })[k]?.(v);
}
const semL = (n) => n === 1 ? 'ف1' : n === 2 ? 'ف2' : 'الفصلان';
const planTitle = (c) => { const p = PLANS.find(x => x.code === c); return p ? `${p.title} (${p.track === 'tawjihi' ? (p.cohort === '2008' ? 'التكميلي' : 'التوجيهي 2009') : p.track === 'school' ? '7–11' : 'جامعة'}${p.track !== 'uni' && 'semester' in p ? ' · ' + semL(p.semester) : ''})` : c; };
const unitLabel = (u) => `${u.track === 'uni' ? 'جامعة/' + (u.course || 'acc1') : (u.track === 'school' ? 'الصف ' + GRADE[u.grade] : 'توجيهي') + (u.semester === 2 ? ' · ف2' : ' · ف1')} · ${u.seq}. ${u.title}`;
const trackSel = (id, val, all = false) => `<select class="input" id="${id}">${all ? `<option value="all" ${val === 'all' ? 'selected' : ''}>الكل</option>` : ''}${Object.entries(TRACK).map(([k, v]) => `<option value="${k}" ${k === val ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
const localDT = (d) => { if (!d) return ''; const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };

// ================= الملخص =================
async function home(v) {
  const { data: s } = await sb.rpc('admin_stats');
  v.innerHTML = `<div class="grid g4">
    <div class="stat"><span class="muted">الطلاب</span><b>${s?.students ?? 0}</b></div>
    <div class="stat"><span class="muted">اشتراكات فعّالة</span><b>${s?.active_subs ?? 0}</b></div>
    <div class="stat" style="${s?.pending ? 'background:var(--orange)' : ''}"><span class="muted">طلبات بانتظار المراجعة</span><b>${s?.pending ?? 0}</b></div>
    <div class="stat"><span class="muted">مقبوض (د.أ)</span><b>${num(+(s?.revenue_jod ?? 0))}</b></div></div>
    <p class="muted" style="margin-top:20px">تصل طلبات CliQ إلى تبويب «طلبات الدفع». تحقّق من التحويل في تطبيق المصرف قبل التفعيل.</p>`;
}

// ================= طلبات الدفع =================
async function pay(v, status = 'pending', focus = null) {
  const { data: rs, error } = await sb.from('payment_requests').select('*, profiles(full_name,phone,track,cohort), units(title,seq)').eq('status', status).order('created_at', { ascending: status === 'pending' }).limit(100);
  if (error) return v.innerHTML = `<p class="err">${esc(errText(error))}</p>`;
  v.innerHTML = `<div class="seg" style="display:inline-flex;margin-bottom:16px">${[['pending', 'قيد المراجعة'], ['approved', 'مفعّلة'], ['rejected', 'مرفوضة']].map(([k, l]) => `<button data-s="${k}" class="${k === status ? 'on' : ''}">${l}</button>`).join('')}</div>
    <table class="ledger"><thead><tr><th>التاريخ</th><th>الطالب</th><th>الباقة</th><th>المبلغ</th><th>المحوِّل</th><th>الإيصال</th><th></th></tr></thead><tbody>
    ${(rs || []).map(r => `<tr data-id="${r.id}"><td class="mono" style="font-size:13px">${esc(fmtDate(r.created_at))}</td>
      <td><b>${esc(r.profiles?.full_name || '')}</b><br><span class="muted mono" style="font-size:12px" dir="ltr">${esc(r.profiles?.phone || '')}</span></td>
      <td>${esc(planTitle(r.plan_code))}${r.units ? '<br><span class="muted" style="font-size:13px">' + esc(r.units.seq + '. ' + r.units.title) + '</span>' : ''}${r.grade ? '<br><span class="muted">الصف ' + GRADE[r.grade] + '</span>' : ''}${r.grades?.length ? '<br><span class="muted">الصفوف: ' + r.grades.map(g => GRADE[g]).join('، ') + '</span>' : ''}</td>
      <td class="mono">${r.amount} ${r.currency === 'JOD' ? 'د.أ' : '$'}</td><td>${esc(r.payer_name || '')}</td>
      <td>${r.receipt_path ? `<button class="link" data-rc="${esc(r.receipt_path)}">عرض</button>` : '—'}</td>
      <td>${status === 'pending' ? `<button class="btn solid sm" data-ok="${r.id}">تفعيل</button> <button class="btn sm" data-no="${r.id}">رفض</button>` : esc(r.admin_note || '')}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">لا توجد طلبات.</td></tr>'}
    </tbody></table>`;
  $$('[data-s]', v).forEach(b => b.onclick = () => pay(v, b.dataset.s));
  $$('[data-rc]', v).forEach(b => b.onclick = async () => {
    const { data, error } = await sb.storage.from('receipts').createSignedUrl(b.dataset.rc, 300);
    if (error) return toast(errText(error), true); window.open(data.signedUrl, '_blank', 'noopener');
  });
  $$('[data-ok]', v).forEach(b => b.onclick = async () => {
    b.disabled = true; const { error } = await sb.rpc('approve_payment', { p_request: b.dataset.ok, p_note: null });
    if (error) { b.disabled = false; return toast(errText(error), true); } toast('فُعّل الاشتراك ✓'); pay(v, status);
  });
  $$('[data-no]', v).forEach(b => b.onclick = async () => {
    const note = prompt('سبب الرفض (سيظهر للطالب):', 'لم يصلنا التحويل، يُرجى التواصل معنا عبر واتساب.'); if (note === null) return;
    const { error } = await sb.rpc('reject_payment', { p_request: b.dataset.no, p_note: note });
    if (error) return toast(errText(error), true); toast('رُفض الطلب'); pay(v, status);
  });  if (focus) {
    const r = (rs || []).find(x => String(x.id) === String(focus));
    if (!r) { const { data: o } = await sb.from('payment_requests').select('status').eq('id', focus).maybeSingle();
      toast(o ? (o.status === 'approved' ? 'هذا الطلب مفعَّل مسبقًا ✓' : 'هذا الطلب مرفوض مسبقًا') : 'الطلب غير موجود'); return; }
    const tr = $(`tr[data-id="${r.id}"]`, v); tr.style.background = 'var(--lime2)';
    const card = document.createElement('div'); card.className = 'card'; card.style.cssText = 'margin-bottom:18px;display:flex;gap:18px;flex-wrap:wrap;align-items:center;border:2px solid var(--green)';
    card.innerHTML = `<div id="fRc" style="width:150px;min-height:120px;border-radius:14px;background:var(--cream);display:grid;place-items:center;overflow:hidden"><span class="muted">…</span></div>
      <div style="flex:1;min-width:220px"><span class="kicker">طلب جديد</span><h3 style="margin:6px 0">${esc(r.profiles?.full_name || '')} · ${r.amount} د.أ</h3><p class="muted" style="margin:0 0 12px">${esc(planTitle(r.plan_code))}${r.payer_name ? ' · المحوِّل: ' + esc(r.payer_name) : ''}</p>
      <button class="btn solid" id="fOk" style="font-size:18px;padding:14px 28px">تفعيل الآن ✓</button></div>`;
    v.prepend(card); card.scrollIntoView({ block: 'start' });
    if (r.receipt_path) sb.storage.from('receipts').createSignedUrl(r.receipt_path, 300).then(({ data }) => {
      if (!data) return; const isPdf = /\.pdf$/i.test(r.receipt_path);
      $('#fRc').innerHTML = isPdf ? `<a class="link" href="${data.signedUrl}" target="_blank" rel="noopener">فتح الإيصال (PDF)</a>` : `<a href="${data.signedUrl}" target="_blank" rel="noopener"><img src="${data.signedUrl}" alt="الإيصال" style="width:100%;display:block"></a>`;
    });
    $('#fOk').onclick = async (e) => { e.target.disabled = true; const { error } = await sb.rpc('approve_payment', { p_request: r.id, p_note: null });
      if (error) { e.target.disabled = false; return toast(errText(error), true); } toast('فُعّل الاشتراك ✓'); location.hash = 'pay'; pay(v, 'pending'); refreshBadges(); };
  }
}

// ================= تنبيه فوري بالطلبات الجديدة =================
async function refreshBadges() {
  const [a, b] = await Promise.all([
    sb.from('payment_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    sb.from('booklet_orders').select('id', { count: 'exact', head: true }).eq('status', 'new')]);
  const set = (k, n, base) => { const btn = $(`#tabs [data-k="${k}"]`); if (btn) btn.textContent = n ? `${base} (${n})` : base; };
  set('pay', a.count || 0, 'طلبات الدفع'); set('books', b.count || 0, 'الدوسيات');
  const n = (a.count || 0) + (b.count || 0); document.title = (n ? `(${n}) ` : '') + document.title.replace(/^\(\d+\) /, '');
}
function beep() { try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(.2, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .6); o.start(); o.stop(c.currentTime + .6); } catch (e) {} }
function liveAlerts() {
  refreshBadges();
  document.addEventListener('click', () => { try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} }, { once: true });
  const notify = (t, b, hash) => {
    beep(); toast(t + ' — ' + b); refreshBadges();
    try { if (window.Notification && Notification.permission === 'granted') { const n = new Notification(t, { body: b, icon: 'assets/img/icon-192.png' }); n.onclick = () => { window.focus(); location.hash = hash; go(hash.split('=')[0], hash.split('=')[1]); }; } } catch (e) {}
    const cur = location.hash.slice(1).split('=')[0]; if (cur === hash.split('=')[0]) go(cur);
  };
  sb.channel('admin-alerts')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'payment_requests' }, ({ new: r }) => notify('إيصال دفع جديد', `${r.amount} د.أ · ${planTitle(r.plan_code)}`, 'pay=' + r.id))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'booklet_orders' }, ({ new: o }) => notify('طلب دوسية مطبوعة', `${o.name} · ${o.city} · ${o.total} د.أ`, 'books'))
    .subscribe();
  setInterval(refreshBadges, 120000);
}

// ================= الطلاب =================
async function students(v, q = '') {
  const { data: rs, error } = await sb.rpc('admin_students', { p_search: q || null });
  if (error) return v.innerHTML = `<p class="err">${esc(errText(error))}</p>`;
  v.innerHTML = `<div style="display:flex;gap:8px;margin-bottom:14px"><input class="input" id="sq" placeholder="ابحث بالاسم أو البريد أو الموبايل" value="${esc(q)}"><button class="btn solid" id="sgo">ابحث</button></div>
   <table class="ledger"><thead><tr><th>الاسم</th><th>البريد</th><th>المسار</th><th>اشتراكات</th><th>تسجّل</th><th></th></tr></thead><tbody>
   ${(rs || []).map(r => `<tr><td><b>${esc(r.full_name)}</b><br><span class="muted mono" style="font-size:12px" dir="ltr">${esc(r.phone || '')}</span></td><td class="mono" style="font-size:13px" dir="ltr">${esc(r.email)}</td>
     <td>${esc(TRACK[r.track])}${r.cohort ? ' · ' + r.cohort : ''}${r.grade ? ' · ' + GRADE[r.grade] : ''}</td><td class="mono">${r.active_subs}</td><td class="mono" style="font-size:12px">${esc(new Date(r.created_at).toLocaleDateString('en-GB'))}</td>
     <td><button class="btn sm" data-st="${r.id}" data-n="${esc(r.full_name)}" data-t="${r.track}">فتح</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">لا توجد نتائج.</td></tr>'}
   </tbody></table><div id="stu"></div>`;
  $('#sgo').onclick = () => students(v, $('#sq').value.trim());
  $('#sq').onkeydown = (e) => { if (e.key === 'Enter') students(v, $('#sq').value.trim()); };
  $$('[data-st]', v).forEach(b => b.onclick = () => student($('#stu'), b.dataset.st, b.dataset.n, b.dataset.t));
}
async function student(box, id, name, track) {
  const { data: subs } = await sb.from('subscriptions').select('*, units(title,seq)').eq('account_id', id).order('created_at', { ascending: false });
  box.innerHTML = `<div class="sheet" style="padding:22px;margin-top:22px"><b class="display" style="font-size:24px">${esc(name)}</b>
   <table class="ledger" style="margin-top:12px"><thead><tr><th>الباقة</th><th>النطاق</th><th>حتى</th><th>المصدر</th><th>الحالة</th><th></th></tr></thead><tbody>
   ${(subs || []).map(s => `<tr><td>${esc(planTitle(s.plan_code))}</td><td>${s.units ? esc(s.units.seq + '. ' + s.units.title) : s.grade ? 'الصف ' + GRADE[s.grade] : s.unit_seqs ? 'فصول ' + s.unit_seqs.join('،') : 'كامل'}</td>
     <td class="mono" style="font-size:13px">${s.ends_at ? esc(new Date(s.ends_at).toLocaleDateString('en-GB')) : 'مفتوح'}</td><td>${esc(s.source)}</td><td>${s.status === 'active' ? 'فعّال' : 'ملغى'}</td>
     <td>${s.status === 'active' ? `<button class="btn sm" data-rv="${s.id}">إلغاء</button>` : `<button class="btn sm" data-ra="${s.id}">إرجاع</button>`}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">لا توجد اشتراكات.</td></tr>'}</tbody></table>
   <div class="grid g3" style="margin-top:16px;align-items:end">
     <div class="field"><label>منح باقة يدويًا</label><select class="input" id="gp">${PLANS.filter(p => p.track === track).map(p => `<option value="${p.code}">${esc(planTitle(p.code))}</option>`).join('')}</select></div>
     <div class="field" id="gx"></div><button class="btn solid" id="gg">منح</button></div></div>`;
  const sync = () => {
    const p = PLANS.find(x => x.code === $('#gp').value);
    $('#gx').innerHTML = p?.needs_unit ? `<label>الوحدة</label><select class="input" id="gu">${UNITS.filter(u => u.track === p.track && (p.track === 'uni' ? (u.course || 'acc1') === (p.course || 'acc1') : u.grade === 12)).map(u => `<option value="${u.id}">${esc(u.seq + '. ' + u.title)}</option>`).join('')}</select>`
      : p?.needs_grade ? `<label>الصف</label><select class="input" id="gr">${[7, 8, 9, 10, 11].map(g => `<option value="${g}">${GRADE[g]}</option>`).join('')}</select>` : '';
  };
  $('#gp').onchange = sync; sync();
  $('#gg').onclick = async () => {
    const { error } = await sb.rpc('admin_grant', { p_account: id, p_plan: $('#gp').value, p_unit: $('#gu') ? +$('#gu').value : null, p_grade: $('#gr') ? +$('#gr').value : null });
    if (error) return toast(errText(error), true); toast('مُنحت الباقة ✓'); student(box, id, name, track);
  };
  $$('[data-rv]', box).forEach(b => b.onclick = async () => { await sb.from('subscriptions').update({ status: 'revoked' }).eq('id', b.dataset.rv); student(box, id, name, track); });
  $$('[data-ra]', box).forEach(b => b.onclick = async () => { await sb.from('subscriptions').update({ status: 'active' }).eq('id', b.dataset.ra); student(box, id, name, track); });
  box.scrollIntoView({ behavior: 'smooth' });
}

// ================= الدروس =================
function unitPicker(id, sel) {
  return `<select class="input" id="${id}">${UNITS.map(u => `<option value="${u.id}" ${u.id === sel ? 'selected' : ''}>${esc(unitLabel(u))}</option>`).join('')}</select>`;
}
async function lessons(v, unitId) {
  unitId = unitId || +(sessionStorage.getItem('adm_unit') || UNITS[0]?.id);
  sessionStorage.setItem('adm_unit', unitId);
  const { data: ls } = await sb.from('lessons').select('*').eq('unit_id', unitId).order('seq');
  const u = UNITS.find(x => x.id === unitId);
  v.innerHTML = `<div class="grid g2" style="align-items:end"><div class="field"><label>الوحدة</label>${unitPicker('up', unitId)}</div>
    <div style="display:flex;gap:8px;margin-bottom:14px"><button class="btn sm" id="ue">تعديل اسم الوحدة</button><button class="btn sm" id="un">وحدة جديدة</button></div></div>
    <table class="ledger"><thead><tr><th>رقم</th><th>الدرس</th><th>مجاني</th><th>منشور</th><th></th></tr></thead><tbody>
    ${(ls || []).map(l => `<tr><td class="mono">${u.seq}.${l.seq}</td><td>${esc(l.title)}</td><td>${l.is_free ? '✓' : ''}</td><td>${l.published ? '✓' : '—'}</td><td><button class="btn sm" data-ed="${l.id}">تعديل</button></td></tr>`).join('')}
    </tbody></table><button class="btn" id="ln" style="margin-top:12px">+ درس جديد</button><div id="led"></div>`;
  $('#up').onchange = () => lessons(v, +$('#up').value);
  $('#ue').onclick = async () => { const t = prompt('اسم الوحدة:', u.title); if (!t) return; await sb.from('units').update({ title: t }).eq('id', u.id); u.title = t; lessons(v, unitId); };
  $('#un').onclick = async () => {
    const t = prompt('اسم الوحدة الجديدة (في المسار والصف نفسيهما):'); if (!t) return;
    let semester = u.semester || 1;
    if (u.track !== 'uni') { const a = prompt('للفصل الأول اكتب 1، وللفصل الثاني اكتب 2:', String(semester)); if (a === null) return; semester = +a === 2 ? 2 : 1; }
    const seq = Math.max(0, ...UNITS.filter(x => x.track === u.track && x.grade === u.grade && (x.course || null) === (u.course || null)).map(x => x.seq)) + 1;
    const row = { track: u.track, grade: u.grade, seq, title: t, course: u.course || null };
    if ('semester' in u) row.semester = semester;
    const { data, error } = await sb.from('units').insert(row).select().single();
    if (error) return toast(errText(error), true); UNITS.push(data); lessons(v, data.id);
  };
  $('#ln').onclick = () => lessonForm($('#led'), { unit_id: unitId, seq: (ls?.length || 0) + 1, title: '', published: true, is_free: !(ls?.length) }, () => lessons(v, unitId));
  $$('[data-ed]', v).forEach(b => b.onclick = () => lessonForm($('#led'), ls.find(l => l.id === +b.dataset.ed), () => lessons(v, unitId)));
}
async function lessonForm(box, l, done) {
  const { data: c } = l.id ? await sb.from('lesson_content').select('*').eq('lesson_id', l.id).maybeSingle() : { data: null };
  box.innerHTML = `<div class="sheet" style="padding:22px;margin-top:22px"><b class="display" style="font-size:22px">${l.id ? 'تعديل درس' : 'درس جديد'}</b>
    <div class="grid g3" style="margin-top:12px"><div class="field"><label>رقم الدرس</label><input class="input" id="fs" type="number" min="1" value="${l.seq}"></div>
    <div class="field" style="grid-column:span 2"><label>العنوان</label><input class="input" id="ft" value="${esc(l.title)}"></div></div>
    <div class="grid g3"><div class="field"><label>صفحات الكتاب</label><input class="input" id="fp" value="${esc(l.pages || '')}" placeholder="8–12"></div>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="ff" ${l.is_free ? 'checked' : ''}> مجاني</label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="fu" ${l.published ? 'checked' : ''}> منشور</label></div>
    <div class="field"><label>رابط الفيديو (YouTube غير مدرج، Vimeo، Bunny، أو Google Drive)</label><input class="input" id="fv" dir="ltr" value="${esc(c?.video_url || '')}"></div>
    <div class="field"><label>نتاجات الدرس (كل نتاج بسطر)</label><textarea class="input" id="fo">${esc((c?.outcomes || []).join('\n'))}</textarea></div>
    <div class="field"><label>الملخص (HTML بسيط: &lt;p&gt; &lt;b&gt; &lt;ul&gt;&lt;li&gt; &lt;table&gt;)</label><textarea class="input" id="fm" style="min-height:220px" dir="rtl">${esc(c?.summary_html || '')}</textarea></div>
    <div style="display:flex;gap:8px"><button class="btn solid" id="fsv">حفظ</button>${l.id ? '<button class="btn" id="fdl" style="border-color:var(--red);color:var(--red)">حذف الدرس</button>' : ''}</div></div>`;
  box.scrollIntoView({ behavior: 'smooth' });
  $('#fsv').onclick = async () => {
    const row = { unit_id: l.unit_id, seq: +$('#fs').value, title: $('#ft').value.trim(), pages: $('#fp').value.trim() || null, is_free: $('#ff').checked, published: $('#fu').checked };
    if (!row.title) return toast('اكتب العنوان.', true);
    let id = l.id;
    if (id) { const { error } = await sb.from('lessons').update(row).eq('id', id); if (error) return toast(errText(error), true); }
    else { const { data, error } = await sb.from('lessons').insert(row).select().single(); if (error) return toast(errText(error), true); id = data.id; }
    const { error } = await sb.from('lesson_content').upsert({ lesson_id: id, video_url: $('#fv').value.trim() || null, summary_html: $('#fm').value.trim() || null,
      outcomes: $('#fo').value.split('\n').map(x => x.trim()).filter(Boolean), updated_at: new Date().toISOString() });
    if (error) return toast(errText(error), true);
    toast('حُفظ ✓'); done();
  };
  $('#fdl')?.addEventListener('click', async () => { if (!confirm('هل تريد حذف الدرس مع أسئلته؟')) return; await sb.from('lessons').delete().eq('id', l.id); done(); });
}

// ================= الأسئلة =================
async function questions(v, lessonId) {
  const unitId = +(sessionStorage.getItem('adm_qunit') || UNITS[0]?.id);
  const { data: ls } = await sb.from('lessons').select('id,seq,title').eq('unit_id', unitId).order('seq');
  lessonId = lessonId || ls?.[0]?.id;
  const { data: qs } = lessonId ? await sb.from('questions').select('*').eq('lesson_id', lessonId).order('seq') : { data: [] };
  v.innerHTML = `<div class="grid g2"><div class="field"><label>الوحدة</label>${unitPicker('qu', unitId)}</div>
    <div class="field"><label>الدرس</label><select class="input" id="ql">${(ls || []).map(l => `<option value="${l.id}" ${l.id === lessonId ? 'selected' : ''}>${l.seq}. ${esc(l.title)}</option>`).join('')}</select></div></div>
    <p class="muted">${qs?.length || 0} سؤال · <button class="link" id="qn">+ سؤال جديد</button> · <button class="link" id="qi">استيراد JSON</button></p>
    <div id="qed"></div>
    ${(qs || []).map((q, i) => `<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${i + 1}. ${esc(q.stem)}</b><span><button class="link" data-qe="${esc(q.id)}">تعديل</button> · <button class="link" data-qd="${esc(q.id)}">حذف</button></span></div>
      <ol style="margin:6px 0 0">${(q.options || []).map((o, k) => `<li style="${k === q.correct ? 'color:var(--green);font-weight:700' : ''}">${esc(o)}</li>`).join('')}</ol>
      ${q.explanation ? `<p class="muted" style="font-size:14px;margin:6px 0 0">${esc(q.explanation)}</p>` : ''}</div>`).join('')}`;
  $('#qu').onchange = () => { sessionStorage.setItem('adm_qunit', $('#qu').value); questions(v); };
  $('#ql').onchange = () => questions(v, +$('#ql').value);
  const form = (q) => {
    const box = $('#qed');
    box.innerHTML = `<div class="sheet" style="padding:20px;margin:12px 0 20px"><div class="field"><label>نص السؤال</label><textarea class="input" id="qs">${esc(q.stem || '')}</textarea></div>
      ${[0, 1, 2, 3].map(k => `<div class="field" style="flex-direction:row;align-items:center;gap:8px"><input type="radio" name="qc" value="${k}" ${k === (q.correct ?? 0) ? 'checked' : ''} aria-label="الإجابة الصحيحة">
        <input class="input" id="qo${k}" placeholder="الخيار ${k + 1}" value="${esc((q.options || [])[k] || '')}"></div>`).join('')}
      <div class="field"><label>الشرح (لماذا هذه الإجابة صحيحة)</label><textarea class="input" id="qx">${esc(q.explanation || '')}</textarea></div>
      <button class="btn solid" id="qsv">حفظ السؤال</button></div>`;
    $('#qsv').onclick = async () => {
      const opts = [0, 1, 2, 3].map(k => $('#qo' + k).value.trim()).filter(Boolean);
      if (!$('#qs').value.trim() || opts.length < 2) return toast('اكتب السؤال وخيارين على الأقل.', true);
      const row = { id: q.id || `q-${lessonId}-${Date.now()}`, lesson_id: lessonId, seq: q.seq ?? (qs?.length || 0) + 1, stem: $('#qs').value.trim(), options: opts,
        correct: Math.min(+document.querySelector('input[name=qc]:checked').value, opts.length - 1), explanation: $('#qx').value.trim() || null };
      const { error } = await sb.from('questions').upsert(row); if (error) return toast(errText(error), true);
      toast('حُفظ ✓'); questions(v, lessonId);
    };
  };
  $('#qn').onclick = () => form({});
  $$('[data-qe]', v).forEach(b => b.onclick = () => form(qs.find(q => q.id === b.dataset.qe)));
  $$('[data-qd]', v).forEach(b => b.onclick = async () => { if (!confirm('هل تريد حذف السؤال؟')) return; await sb.from('questions').delete().eq('id', b.dataset.qd); questions(v, lessonId); });
  $('#qi').onclick = () => {
    $('#qed').innerHTML = `<div class="sheet" style="padding:20px;margin:12px 0"><p class="muted" style="font-size:14px">ألصق مصفوفة JSON بصيغة «نتاجاتي»: [{"id","s","opts":[…],"c","e","b","d"}]</p>
      <textarea class="input" id="qj" dir="ltr" style="min-height:200px"></textarea><button class="btn solid" id="qjg">استيراد</button></div>`;
    $('#qjg').onclick = async () => {
      let arr; try { arr = JSON.parse($('#qj').value); } catch (e) { return toast('صيغة JSON غير صحيحة.', true); }
      const rows = arr.map((x, i) => ({ id: 'imp-' + lessonId + '-' + (x.id || i), lesson_id: lessonId, seq: (qs?.length || 0) + i + 1, stem: x.s || x.stem, options: x.opts || x.options, correct: +(x.c ?? x.correct ?? 0), explanation: x.e || x.explanation || null, bloom: x.b || null, difficulty: x.d || null }));
      const { error } = await sb.from('questions').upsert(rows); if (error) return toast(errText(error), true);
      toast(`أُضيف ${rows.length} سؤالًا ✓`); questions(v, lessonId);
    };
  };
}

// ================= البث =================
async function live(v) {
  const { data: ss } = await sb.from('live_sessions').select('*, live_links(*)').order('starts_at', { ascending: false }).limit(50);
  v.innerHTML = `<button class="btn solid" id="ln">+ بث جديد</button><div id="led"></div>
   <table class="ledger" style="margin-top:16px"><thead><tr><th>الموعد</th><th>المسار</th><th>العنوان</th><th>الرابط</th><th></th></tr></thead><tbody>
   ${(ss || []).map(s => `<tr><td class="mono" style="font-size:13px">${esc(fmtDate(s.starts_at))}</td><td>${s.track === 'all' ? 'الكل' : esc(TRACK[s.track])}</td><td>${esc(s.title)}</td>
     <td>${s.live_links?.join_url ? '✓' : '—'}${s.live_links?.recording_url ? ' · تسجيل' : ''}</td><td><button class="btn sm" data-ed="${s.id}">تعديل</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">لا توجد بثوث.</td></tr>'}</tbody></table>`;
  const form = (s) => {
    const box = $('#led'), L = s.live_links || {};
    box.innerHTML = `<div class="sheet" style="padding:20px;margin:16px 0"><div class="grid g3"><div class="field"><label>المسار</label>${trackSel('lt', s.track || 'tawjihi', true)}</div>
      <div class="field"><label>الموعد</label><input class="input" id="ld" type="datetime-local" value="${localDT(s.starts_at)}"></div>
      <div class="field"><label>المدة (دقيقة)</label><input class="input" id="lm" type="number" value="${s.duration_min || 60}"></div></div>
      <div class="field"><label>العنوان</label><input class="input" id="ln2" value="${esc(s.title || '')}"></div>
      <div class="field"><label>وصف قصير</label><input class="input" id="lx" value="${esc(s.description || '')}"></div>
      <div class="field"><label>رابط الدخول (YouTube Live / Zoom / Meet) — يظهر للمشتركين فقط</label><input class="input" id="lj" dir="ltr" value="${esc(L.join_url || '')}"></div>
      <div class="field"><label>رابط التسجيل بعد البث (اختياري)</label><input class="input" id="lr" dir="ltr" value="${esc(L.recording_url || '')}"></div>
      <div style="display:flex;gap:8px"><button class="btn solid" id="lsv">حفظ</button>${s.id ? '<button class="btn" id="ldl">حذف</button>' : ''}</div></div>`;
    $('#lsv').onclick = async () => {
      if (!$('#ld').value || !$('#ln2').value.trim()) return toast('اكتب العنوان والموعد.', true);
      const row = { track: $('#lt').value, title: $('#ln2').value.trim(), description: $('#lx').value.trim() || null, starts_at: new Date($('#ld').value).toISOString(), duration_min: +$('#lm').value || 60 };
      let id = s.id;
      if (id) { const { error } = await sb.from('live_sessions').update(row).eq('id', id); if (error) return toast(errText(error), true); }
      else { const { data, error } = await sb.from('live_sessions').insert(row).select().single(); if (error) return toast(errText(error), true); id = data.id; }
      const { error } = await sb.from('live_links').upsert({ session_id: id, join_url: $('#lj').value.trim() || null, recording_url: $('#lr').value.trim() || null });
      if (error) return toast(errText(error), true); toast('حُفظ ✓'); live(v);
    };
    $('#ldl')?.addEventListener('click', async () => { if (!confirm('هل تريد حذف البث؟')) return; await sb.from('live_sessions').delete().eq('id', s.id); live(v); });
  };
  $('#ln').onclick = () => form({});
  $$('[data-ed]', v).forEach(b => b.onclick = () => form(ss.find(s => s.id === +b.dataset.ed)));
}

// ================= الباقات =================
async function plans(v) {
  const { data } = await sb.from('plans').select('*').order('track').order('cohort').order('sort');
  PLANS = data || [];
  v.innerHTML = `<p class="muted">عدّل واضغط «احفظ» بنفس السطر. الأسعار بالدولار للجامعة برّا الأردن. «الفصل» يحدّد ما تفتحه الباقة للمشترين الجدد؛ اشتراكات من اشترى سابقًا لا تتغيّر.</p>
   <div style="overflow-x:auto"><table class="ledger"><thead><tr><th>الباقة</th><th>د.أ</th><th>قبل الخصم</th><th>$ خليج</th><th>$ شمال أفريقيا</th><th>شارة</th><th>حد المشترين</th><th>ينتهي العرض</th><th>الاشتراك حتى</th><th>الفصل</th><th>فعّالة</th><th></th></tr></thead><tbody>
   ${PLANS.map(p => `<tr data-c="${esc(p.code)}"><td style="min-width:170px">${esc(planTitle(p.code))}</td>
     <td><input class="input" style="width:80px;min-height:38px" data-f="price_jod" type="number" step="0.5" value="${p.price_jod}"></td>
     <td><input class="input" style="width:80px;min-height:38px" data-f="old_price_jod" type="number" step="0.5" value="${p.old_price_jod ?? ''}"></td>
     <td><input class="input" style="width:80px;min-height:38px" data-f="price_usd_gulf" type="number" step="0.5" value="${p.price_usd_gulf ?? ''}" ${p.track === 'uni' ? '' : 'disabled'}></td>
     <td><input class="input" style="width:80px;min-height:38px" data-f="price_usd_na" type="number" step="0.5" value="${p.price_usd_na ?? ''}" ${p.track === 'uni' ? '' : 'disabled'}></td>
     <td><input class="input" style="width:130px;min-height:38px" data-f="badge" value="${esc(p.badge || '')}"></td>
     <td><input class="input" style="width:80px;min-height:38px" data-f="max_buyers" type="number" value="${p.max_buyers ?? ''}"></td>
     <td><input class="input" style="min-height:38px" data-f="offer_ends_at" type="datetime-local" value="${localDT(p.offer_ends_at)}"></td>
     <td><input class="input" style="min-height:38px" data-f="access_until" type="datetime-local" value="${localDT(p.access_until)}"></td>
     <td>${p.track !== 'uni' && 'semester' in p ? `<select class="input" style="min-height:38px;width:110px" data-f="semester"><option value="1" ${p.semester === 1 ? 'selected' : ''}>الأول</option><option value="2" ${p.semester === 2 ? 'selected' : ''}>الثاني</option><option value="" ${p.semester == null ? 'selected' : ''}>الفصلان</option></select>` : '—'}</td>
     <td><input type="checkbox" data-f="active" ${p.active ? 'checked' : ''}></td><td><button class="btn sm solid" data-sv>حفظ</button></td></tr>`).join('')}
   </tbody></table></div>`;
  $$('[data-sv]', v).forEach(b => b.onclick = async () => {
    const tr = b.closest('tr'), row = {};
    $$('[data-f]', tr).forEach(i => {
      const f = i.dataset.f;
      if (i.type === 'checkbox') row[f] = i.checked;
      else if (i.type === 'number') row[f] = i.value === '' ? null : +i.value;
      else if (i.type === 'datetime-local') row[f] = i.value ? new Date(i.value).toISOString() : null;
      else if (f === 'semester') row[f] = i.value === '' ? null : +i.value;
      else row[f] = i.value.trim() || null;
    });
    if (row.price_jod == null) return toast('السعر بالدينار مطلوب.', true);
    const { error } = await sb.from('plans').update(row).eq('code', tr.dataset.c);
    if (error) return toast(errText(error), true); toast('حُفظ ✓');
  });
}

const me = await requireAuth({ admin: true });
if (me) init();

// ---------- الدوسيات: الطلبات المطبوعة + الأسعار ----------
async function books(v) {
  const ST_AR = { new: 'جديد', confirmed: 'مؤكَّد', shipped: 'خرج للتوصيل', delivered: 'وصل', cancelled: 'ملغى' };
  const [{ data: O }, { data: B }, { data: S }] = await Promise.all([
    sb.from('booklet_orders').select('*').order('created_at', { ascending: false }).limit(200),
    sb.from('booklets').select('*').order('sort'),
    sb.from('booklet_settings').select('*').eq('id', 1).maybeSingle()]);
  const title = (c) => (B || []).find(b => b.code === c)?.title || c;
  const open = (O || []).filter(o => ['new', 'confirmed', 'shipped'].includes(o.status));
  v.innerHTML = `<h3>الطلبات المطبوعة <span class="muted">(${open.length} مفتوحة)</span></h3>
  <div style="overflow-x:auto"><table class="ledger"><thead><tr><th>#</th><th>التاريخ</th><th>الطالب</th><th>العنوان</th><th>الدوسيات</th><th>المجموع</th><th>الحالة</th><th></th></tr></thead><tbody>
  ${(O || []).map(o => `<tr data-id="${o.id}"><td>${o.id}</td><td>${new Date(o.created_at).toLocaleString('ar-JO', { dateStyle: 'short', timeStyle: 'short' })}</td>
    <td>${esc(o.name)}<br><a dir="ltr" href="https://wa.me/${esc(o.phone.replace(/\D/g, '').replace(/^0/, '962'))}" target="_blank" rel="noopener">${esc(o.phone)}</a>${o.is_sub ? ' <span class="chip">مشترك</span>' : ''}</td>
    <td>${esc(o.city)} – ${esc(o.address)}${o.notes ? '<br><span class="muted">' + esc(o.notes) + '</span>' : ''}</td>
    <td>${o.items.map(title).map(esc).join('<br>')}${o.bundle ? '<br><span class="chip">الباقة</span>' : ''}</td>
    <td><b>${o.total} د.أ</b>${o.delivery_note ? '<br><span class="muted">' + esc(o.delivery_note) + '</span>' : ''}</td>
    <td><select class="input" style="min-height:38px">${Object.entries(ST_AR).map(([k, l]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
    <td><button class="btn sm solid" data-sv>حفظ</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted">لا طلبات بعد.</td></tr>'}
  </tbody></table></div>
  <h3 style="margin-top:28px">الأسعار</h3>
  <div class="card" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end">
    <label>باقة الثلاث للمشترك<input class="input" type="number" step="0.5" id="bs" value="${S?.bundle_sub ?? 5}"></label>
    <label>باقة الثلاث لغير المشترك (شاملة التوصيل)<input class="input" type="number" step="0.5" id="bp" value="${S?.bundle_public ?? 10}"></label>
    <label>التوصيل لغير المشترك<input class="input" type="number" step="0.5" id="dp" value="${S?.delivery_public ?? 2}"></label>
    <button class="btn solid" id="svS">حفظ</button></div>
  <div style="overflow-x:auto;margin-top:12px"><table class="ledger"><thead><tr><th>الدوسية</th><th>ملف التخزين</th><th>للمشترك</th><th>لغير المشترك</th><th>مجانية بعد التسجيل</th><th>فعّالة</th><th></th></tr></thead><tbody>
  ${(B || []).map(b => `<tr data-code="${esc(b.code)}"><td>${esc(b.title)}</td><td dir="ltr" class="muted">booklets/${esc(b.file_path || '')}</td>
    <td>${b.printable ? `<input class="input" style="width:80px" type="number" step="0.5" data-f="price_sub" value="${b.price_sub ?? ''}">` : '—'}</td>
    <td>${b.printable ? `<input class="input" style="width:80px" type="number" step="0.5" data-f="price_public" value="${b.price_public ?? ''}">` : '—'}</td>
    <td><input type="checkbox" data-f="free_signup" ${b.free_signup ? 'checked' : ''}></td><td><input type="checkbox" data-f="active" ${b.active ? 'checked' : ''}></td>
    <td><button class="btn sm solid" data-svb>حفظ</button></td></tr>`).join('')}</tbody></table></div>
  <p class="muted">ملفات PDF تُرفع في Supabase ← Storage ← booklets بالأسماء المكتوبة في عمود «ملف التخزين».</p>`;
  $$('[data-sv]', v).forEach(b => b.onclick = async () => {
    const tr = b.closest('tr'); const { error } = await sb.from('booklet_orders').update({ status: $('select', tr).value }).eq('id', +tr.dataset.id);
    toast(error ? 'تعذّر الحفظ' : 'حُفظ');
  });
  $('#svS', v).onclick = async () => {
    const { error } = await sb.from('booklet_settings').update({ bundle_sub: +$('#bs').value, bundle_public: +$('#bp').value, delivery_public: +$('#dp').value }).eq('id', 1);
    toast(error ? 'تعذّر الحفظ' : 'حُفظت الأسعار');
  };
  $$('[data-svb]', v).forEach(b => b.onclick = async () => {
    const tr = b.closest('tr'), row = {};
    $$('[data-f]', tr).forEach(i => { row[i.dataset.f] = i.type === 'checkbox' ? i.checked : (i.value === '' ? null : +i.value); });
    const { error } = await sb.from('booklets').update(row).eq('code', tr.dataset.code);
    toast(error ? 'تعذّر الحفظ' : 'حُفظ');
  });
}
