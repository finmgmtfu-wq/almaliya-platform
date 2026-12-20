// إعدادات المنصة — هاي القيم عامة وآمنة للنشر (المفتاح العام publishable)
// ⚠️ لا تحط هون أبداً الـ secret key أو service_role
export const SUPABASE_URL = 'https://wpsztmnmbakhqrnpjaga.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_3WKevTXZ3ceSy5wFk1T1QQ_VmhLD9N6';

// الدفع عن طريق CliQ (عدّلهم قبل الإطلاق)
export const CLIQ_ALIAS = 'sahm1990';   // من إعدادات نتاجاتي — تأكد منه
export const CLIQ_NAME  = 'سهم هلالات العجارمة';

// الدفع بالبطاقة (Lemon Squeezy) — بيتفعّل لما نربطه
export const CARD_ENABLED = false;

// التواصل
export const WHATSAPP = '962777478595';
export const SITE_NAME = 'المالية ببساطة';

// Cloudflare Turnstile (حماية التسجيل من البوتات)
// حط هون «Site Key» من Cloudflare (عام وآمن). خليه فاضي لحد ما تفعّله بسوبابيس.
export const TURNSTILE_SITE_KEY = '0x4AAAAAAG46AC-Jb1r8eAZ2';
