import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export const here = (page) => new URL(page, location.href).href;

export async function session() {
  const { data } = await sb.auth.getSession();
  return data.session;
}

let _profile;
export async function profile(force = false) {
  if (_profile && !force) return _profile;
  const s = await session();
  if (!s) return null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', s.user.id).maybeSingle();
  if (error) throw error;
  _profile = data ? { ...data, email: s.user.email } : null;
  return _profile;
}

// صفحة بتحتاج دخول
export async function requireAuth({ admin = false } = {}) {
  const s = await session();
  if (!s) { location.replace(here('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search))); return null; }
  let p = await profile();
  if (!p) { // التريغر لسا ما خلّص — جرّب مرة ثانية
    await new Promise(r => setTimeout(r, 900)); p = await profile(true);
  }
  if (admin && !p?.is_admin) { location.replace(here('app.html')); return null; }
  return p;
}

export async function signOut() {
  try { localStorage.removeItem('mb_trk'); sessionStorage.removeItem('mb_all'); } catch (e) {}
  await sb.auth.signOut();
  location.replace(here('index.html'));
}

// جهاز واحد لكل ملف بنفس الوقت
export function deviceId() {
  let id;
  try { id = localStorage.getItem('mb_device'); } catch (e) {}
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
    try { localStorage.setItem('mb_device', id); } catch (e) {}
  }
  return id;
}
export async function claimDevice(slot = 'main') {
  await sb.rpc('claim_device', { p_slot: slot, p_device: deviceId() });
}
export function watchDevice(slot = 'main', onKicked) {
  const t = setInterval(async () => {
    if (document.hidden) return;
    const { data } = await sb.rpc('device_ok', { p_slot: slot, p_device: deviceId() });
    if (data === false) { clearInterval(t); onKicked?.(); }
  }, 45000);
  return () => clearInterval(t);
}
