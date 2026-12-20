// أدوات مشتركة لصفحات الطالب: الملف الحالي (العائلة)، الجهاز الواحد، اختيار المسار لأول مرة
import { sb, requireAuth, claimDevice, watchDevice, profile } from './sb.js';
import { $, h, toast, errText } from './ui.js';

export async function studentContext() {
  const p = await requireAuth();
  if (!p) return null;
  if (!p.onboarded && !p.is_admin) { await onboarding(p); return null; }
  let learners = [], learner = null;
  if (p.track === 'school') {
    const { data } = await sb.from('learners').select('*').eq('account_id', p.id).order('created_at');
    learners = data || [];
    let saved; try { saved = localStorage.getItem('mb_learner'); } catch (e) {}
    learner = learners.find(l => l.id === saved) || null;
  }
  const slot = learner ? learner.id : 'main';
  if (!p.is_admin) {
    await claimDevice(slot);
    watchDevice(slot, () => kicked(slot));
  }
  return { p, learners, learner, slot, grade: p.track === 'tawjihi' ? 12 : p.track === 'school' ? (learner?.grade || p.grade || 7) : null };
}

export function setLearner(id) { try { id ? localStorage.setItem('mb_learner', id) : localStorage.removeItem('mb_learner'); } catch (e) {} }

function kicked(slot) {
  const m = h('div', { class: 'done', style: 'position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:rgba(255,251,244,.97)' },
    h('div', { class: 'sheet', style: 'padding:28px;max-width:400px;text-align:center' },
      h('p', { style: 'font-size:24px;font-weight:700;color:var(--green);margin:0 0 8px' }, 'فُتح حسابك على جهاز آخر'),
      h('p', { class: 'muted' }, 'يعمل كلّ ملف طالب على جهاز واحد في الوقت نفسه. إن كنت أنت، فتابع من هنا، وسيخرج الجهاز الآخر.'),
      h('button', { class: 'btn solid block', onclick: async () => { await claimDevice(slot); m.remove(); watchDevice(slot, () => kicked(slot)); } }, 'تابع على هذا الجهاز')));
  document.body.append(m);
}

// اللي سجّل بـ Google بيختار مساره أول مرة
async function onboarding(p) {
  document.body.innerHTML = '';
  const wrap = h('main', { class: 'wrap', style: 'max-width:540px;padding:48px 22px' });
  wrap.innerHTML = `<h1 style="font-size:40px;color:var(--green)">أهلًا بك</h1><p class="muted">بقيت خطوة واحدة: أخبرنا بما تدرسه لنفتح لك دفترك.</p>
  <div class="sheet" style="padding:26px">
   <div class="field"><label for="ob-name">اسمك</label><input class="input" id="ob-name" maxlength="60"></div>
   <div class="field"><label for="ob-t">مسارك الدراسي</label><select class="input" id="ob-t">
     <option value="tawjihi|2009">التوجيهي · جيل 2009</option><option value="tawjihi|2008">التوجيهي · التكميلي 2008</option>
     <option value="school|">الثقافة المالية 7–11</option><option value="uni|">الجامعة</option></select></div>
   <div class="field hidden" id="ob-gf"><label for="ob-g">الصف</label><select class="input" id="ob-g"><option value="7">السابع</option><option value="8">الثامن</option><option value="9">التاسع</option><option value="10">العاشر</option><option value="11">الحادي عشر</option></select></div>
   <div class="field hidden" id="ob-rf"><label for="ob-r">أين تدرس؟</label><select class="input" id="ob-r"><option value="jo">الأردن</option><option value="gulf">الخليج</option><option value="na">شمال أفريقيا</option></select></div>
   <p class="err" id="ob-err"></p><button class="cta block" id="ob-go">افتح دفتري <span class="ar">←</span></button></div>`;
  document.body.append(wrap);
  $('#ob-name').value = p.full_name || '';
  const sync = () => { const t = $('#ob-t').value.split('|')[0]; $('#ob-gf').classList.toggle('hidden', t !== 'school'); $('#ob-rf').classList.toggle('hidden', t !== 'uni'); };
  $('#ob-t').onchange = sync;
  $('#ob-go').onclick = async () => {
    const [track, cohort] = $('#ob-t').value.split('|');
    const name = $('#ob-name').value.trim();
    if (name.length < 3) return $('#ob-err').textContent = 'اكتب اسمك.';
    const upd = { full_name: name, track, cohort: track === 'tawjihi' ? cohort : null, grade: track === 'school' ? +$('#ob-g').value : null,
      region: track === 'uni' ? $('#ob-r').value : 'jo', onboarded: true };
    const { error } = await sb.from('profiles').update(upd).eq('id', p.id);
    if (error) return $('#ob-err').textContent = errText(error);
    await profile(true); location.reload();
  };
}

// حفظ التقدّم (صف واحد لكل طالب ودرس)
export async function saveProgress(ctx, lessonId, patch) {
  let q = sb.from('progress').select('id,best_score').eq('account_id', ctx.p.id).eq('lesson_id', lessonId);
  q = ctx.learner ? q.eq('learner_id', ctx.learner.id) : q.is('learner_id', null);
  const { data } = await q.maybeSingle();
  const row = { ...patch, updated_at: new Date().toISOString() };
  if (patch.last_score != null) row.best_score = Math.max(patch.last_score, data?.best_score ?? 0);
  if (data) return sb.from('progress').update(row).eq('id', data.id);
  return sb.from('progress').insert({ account_id: ctx.p.id, learner_id: ctx.learner?.id || null, lesson_id: lessonId, ...row });
}

export async function loadProgress(ctx) {
  let q = sb.from('progress').select('lesson_id,watched,best_score,total').eq('account_id', ctx.p.id);
  q = ctx.learner ? q.eq('learner_id', ctx.learner.id) : q.is('learner_id', null);
  const { data } = await q;
  return new Map((data || []).map(r => [r.lesson_id, r]));
}

export { toast };
