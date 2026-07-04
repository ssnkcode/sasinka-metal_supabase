/**
 * ============================================
 * SASINKA METAL - Configuración de Supabase
 * ============================================
 *
 * INSTRUCCIONES COMPLETAS:
 *
 * 1. Creá un proyecto GRATIS en https://supabase.com
 *
 * 2. Andá a Project Settings → API y copiá:
 *    - Project URL → SUPABASE_URL
 *    - anon/public key → SUPABASE_ANON_KEY
 *
 * 3. Pegá esos valores abajo donde corresponde.
 *
 * 4. Andá a Authentication > Settings y DESACTIVÁ:
 *    "Enable email confirmations"
 *    (Así el login funciona sin verificación de email)
 *
 * 5. Andá al SQL Editor, ejecutá TODO el archivo:
 *    supabase-setup.sql
 *    (Eso crea la tabla cms_data Y el usuario admin)
 *
 * 6. Cuando entrés al CMS, usá el email y contraseña que creaste en la SQL
 *
 * ⚠️ IMPORTANTE: No subas este archivo a GitHub
 *    con las keys reales si el repo es público.
 *    Para producción, usá variables de entorno
 *    de Cloudflare Pages.
 */

// ══════════════════════════════════════════════════
//  REEMPLAZÁ ESTOS VALORES CON LOS DE TU PROYECTO
// ══════════════════════════════════════════════════
const SUPABASE_URL = 'https://ejlmlhbreuxzcdirifox.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_IHEpBBOygNwKUr8lOcxmzQ_vXM3CS20';
// ══════════════════════════════════════════════════

// Exponer globalmente para que el login detecte si hay valores placeholder
window.SUPABASE_URL = SUPABASE_URL;
window.SUPABASE_ANON_KEY = SUPABASE_ANON_KEY;

// ============================================
// Inicialización del cliente Supabase
// ============================================
const supabaseClient = (() => {
  try {
    if (typeof supabase !== 'undefined' && supabase.createClient) {
      return supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false
        }
      });
    }
    console.warn('[Supabase] Librería no disponible. Usando localStorage como fallback.');
    return null;
  } catch (e) {
    console.error('[Supabase] Error al inicializar:', e);
    return null;
  }
})();

if (supabaseClient) {
  console.log('[Supabase] Cliente inicializado correctamente.');
} else {
  console.warn('[Supabase] Modo offline: los datos se guardarán en localStorage.');
}