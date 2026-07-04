/**
 * ============================================
 * SASINKA METAL - Panel de Administración (CMS)
 * Sistema completo de gestión de contenido
 * ============================================
 *
 * Incluye:
 * - AdminStore: Almacenamiento y gestión de datos
 * - AdminAuth: Autenticación de administrador
 * - AdminCMS: Panel de edición de contenido
 * - AdminPreview: Vista previa en tiempo real
 *
 * @author SASINKA METAL
 * @version 2.0.0
 */

'use strict';

// ============================================
// AdminStore - Almacenamiento de datos del CMS
// (Respaldado por Supabase)
// ============================================
const AdminStore = (() => {
  const TABLE = 'cms_data';
  const RECORD_ID = 1;

  /**
   * Datos predeterminados del sitio
   */
  const defaultData = {
    hero: {
      title: 'SASINKA \nMETALES',
      subtitle: 'Compramos chatarra, cobre, aluminio y más en el acto.'
    },
    prices: [
      { id: 'acero', name: 'ACERO', price: 200 },
      { id: 'aluminio', name: 'ALUMINIO', price: 1200 },
      { id: 'bateria', name: 'BATERIA', price: 350 },
      { id: 'bateria-moto', name: 'BATERIA MOTO', price: 300 },
      { id: 'bocha-heladera', name: 'BOCHA HELADERA', price: 5000 },
      { id: 'bronce', name: 'BRONCE', price: 4500 },
      { id: 'cobre', name: 'COBRE', price: 12500 },
      { id: 'plomo', name: 'PLOMO', price: 600 },
      { id: 'radiador', name: 'RADIADOR', price: 3000 },
      { id: 'calefon', name: 'CALEFON', price: 3000 }
    ],
    materials: [
      { id: 'acero', name: 'Acero', image: 'assets/materiales/acero.jpeg', alt: 'Planchas y piezas de acero', price: 200, isFlip: true, offers: [{ condition: '30 kilos o más', price: 250 }] },
      { id: 'aluminio', name: 'Aluminio', image: 'assets/materiales/aluminio.jpeg', alt: 'Perfiles y piezas de aluminio', price: 1200, isFlip: false, offers: [] },
      { id: 'bateria', name: 'Batería', image: 'assets/materiales/bateria.jpeg', alt: 'Baterías en desuso', price: 350, isFlip: false, offers: [] },
      { id: 'bateria-moto', name: 'Batería Moto', image: 'assets/materiales/bateria-moto.jpeg', alt: 'Baterías de moto en desuso', price: 300, isFlip: false, offers: [] },
      { id: 'bocha-heladera', name: 'Bocha Heladera', image: 'assets/materiales/bocha-heladera.jpeg', alt: 'Bocha de heladera', price: 5000, isFlip: false, offers: [] },
      { id: 'bronce', name: 'Bronce', image: 'assets/materiales/bronce.jpeg', alt: 'Piezas de bronce', price: 4500, isFlip: true, offers: [{ condition: '30 kilo o más', price: 5000 }] },
      { id: 'cobre', name: 'Cobre', image: 'assets/materiales/cobre.jpeg', alt: 'Cables y piezas de cobre', price: 12500, isFlip: true, offers: [{ condition: '50 kilo o más', price: 13000 }] },
      { id: 'plomo', name: 'Plomo', image: 'assets/materiales/plomo.jpeg', alt: 'Piezas y bloques de plomo', price: 600, isFlip: true, offers: [{ condition: '30 kilo o más', price: 800 }] },
      { id: 'radiador', name: 'Radiador', image: 'assets/materiales/radiador.jpeg', alt: 'Radiadores en desuso', price: 3000, isFlip: false, offers: [] },
      { id: 'calefon', name: 'Calefón', image: 'assets/materiales/calefon.jpeg', alt: 'Calefones en desuso', price: 3000, isFlip: false, offers: [] }
    ],
    contact: {
      address: 'Santa María de Punilla, Córdoba.',
      phone: '543541682310',
      whatsappMessage: 'Hola SASINKA Metal, quiero información sobre la venta de materiales.',
      ctaText: '¿Querés una página como esta?',
      ctaWhatsApp: '543541682310'
    },
    site: {
      title: 'SASINKA Metal - Compra de Chatarra, Cobre, Aluminio',
      description: 'Compramos chatarra, cobre, aluminio y más en el acto. Planta de reciclaje en Santa María de Punilla, Córdoba. Consultanos sin compromiso.',
      footerBrand: 'SASINKA METALES'
    }
  };

  /** @type {Object|null} Caché en memoria para evitar llamadas repetidas */
  let cachedData = null;

  /**
   * Obtiene todos los datos del CMS desde Supabase (con fallback a defaultData)
   * @returns {Promise<Object>}
   */
  async function getData() {
    // Si ya tenemos caché, devolverlo inmediatamente
    if (cachedData) return clone(cachedData);

    try {
      if (typeof supabaseClient !== 'undefined' && supabaseClient) {
        const { data, error } = await supabaseClient
          .from(TABLE)
          .select('data')
          .eq('id', RECORD_ID)
          .single();

        if (!error && data && data.data) {
          // Merge con defaults para asegurar que todas las claves existan
          cachedData = deepMerge(clone(defaultData), data.data);
          return clone(cachedData);
        }
        if (error) console.warn('[AdminStore] Error en Supabase:', error.message);
      }
    } catch (e) {
      console.warn('[AdminStore] Error leyendo de Supabase, usando defaults:', e);
    }

    // Fallback: si hay datos en localStorage (migración), usarlos
    try {
      const stored = localStorage.getItem('sasinka-cms-data');
      if (stored) {
        const parsed = JSON.parse(stored);
        cachedData = deepMerge(clone(defaultData), parsed);
        return clone(cachedData);
      }
    } catch (_) { /* ignorar */ }

    cachedData = clone(defaultData);
    return clone(cachedData);
  }

  /**
   * Versión síncrona de getData para compatibilidad con código existente
   * que no usa async/await. Devuelve la caché o defaultData.
   * @returns {Object}
   */
  function getDataSync() {
    if (cachedData) return clone(cachedData);
    // Fallback a localStorage
    try {
      const stored = localStorage.getItem('sasinka-cms-data');
      if (stored) {
        const parsed = JSON.parse(stored);
        cachedData = deepMerge(clone(defaultData), parsed);
        return clone(cachedData);
      }
    } catch (_) { /* ignorar */ }
    return clone(defaultData);
  }

  /**
   * Guarda todos los datos del CMS en Supabase
   * @param {Object} data
   * @returns {Promise<boolean>}
   */
  async function saveData(data) {
    // Actualizar caché inmediatamente
    cachedData = clone(data);

    try {
      if (typeof supabaseClient !== 'undefined' && supabaseClient) {
        const { error } = await supabaseClient
          .from(TABLE)
          .upsert({ id: RECORD_ID, data: data }, { onConflict: 'id' });

        if (error) {
          console.error('[AdminStore] Error guardando en Supabase:', error.message);
          // Fallback a localStorage
          localStorage.setItem('sasinka-cms-data', JSON.stringify(data));
        }
      } else {
        // Fallback a localStorage si Supabase no está disponible
        localStorage.setItem('sasinka-cms-data', JSON.stringify(data));
      }

      // NOTIFICAR: disparar evento para que la página se actualice
      window.dispatchEvent(new CustomEvent('admin-data-changed', { detail: clone(data) }));
      return true;
    } catch (e) {
      console.error('[AdminStore] Error guardando datos:', e);
      // Último recurso: localStorage
      try { localStorage.setItem('sasinka-cms-data', JSON.stringify(data)); } catch (_) {}
      window.dispatchEvent(new CustomEvent('admin-data-changed', { detail: clone(data) }));
      return false;
    }
  }

  /**
   * Resetea los datos a sus valores predeterminados
   * @returns {Promise<Object>}
   */
  async function resetData() {
    const defaults = clone(defaultData);
    await saveData(defaults);
    return clone(defaults);
  }

  /**
   * Obtiene los datos predeterminados
   * @returns {Object}
   */
  function getDefaults() {
    return clone(defaultData);
  }

  /**
   * Invalida la caché para forzar recarga desde Supabase
   */
  function invalidateCache() {
    cachedData = null;
  }

  /**
   * Clona un objeto profundamente
   * @param {*} obj
   * @returns {*}
   */
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * Merge profundo de objetos
   */
  function deepMerge(target, source) {
    const result = clone(target);
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = deepMerge(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }

  /**
   * Inicializa el store: carga los datos desde Supabase
   * @returns {Promise<void>}
   */
  async function init() {
    try {
      await getData();
      console.log('[AdminStore] Inicializado desde Supabase.');
    } catch (e) {
      console.warn('[AdminStore] Error en init, usando fallback:', e);
      cachedData = clone(defaultData);
    }
  }

  return { getData, getDataSync, saveData, resetData, getDefaults, invalidateCache, init };
})();

// ============================================
// AdminAuth - Autenticación con Supabase Auth
// ============================================
const AdminAuth = (() => {
  const ADMIN_EMAIL = 'admin@sasinkametal.com';

  /**
   * Verifica si hay una sesión activa en Supabase Auth
   * @returns {Promise<boolean>}
   */
  async function isLoggedIn() {
    try {
      if (typeof supabaseClient !== 'undefined' && supabaseClient) {
        const { data: { session } } = await supabaseClient.auth.getSession();
        return !!session;
      }
    } catch (e) {
      console.warn('[AdminAuth] Error al verificar sesión:', e);
    }
    // Fallback: localStorage por si Supabase no está configurado aún
    return localStorage.getItem('sasinka-admin-auth') !== null;
  }

  /**
   * Inicia sesión con Supabase Auth
   * @param {string} email
   * @param {string} password
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async function login(email, password) {
    if (!email || !password) {
      return { success: false, error: 'Completá todos los campos' };
    }

    const emailTrimmed = email.trim();
    const passTrimmed = password.trim();

    try {
      // Intentar con Supabase si está configurado correctamente
      if (typeof supabaseClient !== 'undefined' && supabaseClient && !isSupabasePlaceholder()) {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: emailTrimmed,
          password: passTrimmed
        });

        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            return { success: false, error: 'Email o contraseña incorrectos' };
          }
          if (error.message.includes('Email not confirmed')) {
            return { success: false, error: 'Email no confirmado. Revisá tu bandeja de entrada.' };
          }
          return { success: false, error: error.message };
        }

        if (data.session) {
          console.log('[AdminAuth] Sesión iniciada con Supabase Auth.');
          return { success: true };
        }
      }

      // Fallback local: compara con el usuario de la SQL
      const storedEmail = localStorage.getItem('sasinka-admin-email') || 'ssnkcode@gmail.com';
      const storedPass = localStorage.getItem('sasinka-admin-pass') || '846054S@si';
      if (emailTrimmed === storedEmail && passTrimmed === storedPass) {
        localStorage.setItem('sasinka-admin-auth', 'true');
        console.log('[AdminAuth] Sesión iniciada (fallback local).');
        return { success: true };
      }
      return { success: false, error: 'Credenciales incorrectas' };
    } catch (e) {
      console.error('[AdminAuth] Error en login:', e);
      return { success: false, error: 'Error al iniciar sesión' };
    }
  }

  /**
   * Detecta si supabase-config.js tiene valores placeholder
   */
  function isSupabasePlaceholder() {
    try {
      const url = window.SUPABASE_URL || '';
      const key = window.SUPABASE_ANON_KEY || '';
      return url.includes('TU_PROYECTO') || key.includes('tu-anon-key');
    } catch (_) {
      return true;
    }
  }

  /**
   * Cierra la sesión en Supabase Auth
   * @returns {Promise<void>}
   */
  async function logout() {
    try {
      if (typeof supabaseClient !== 'undefined' && supabaseClient) {
        await supabaseClient.auth.signOut();
      }
    } catch (e) {
      console.warn('[AdminAuth] Error al cerrar sesión:', e);
    }
    localStorage.removeItem('sasinka-admin-auth');
    console.log('[AdminAuth] Sesión cerrada.');
  }

  /**
   * Cambia la contraseña (solo funciona con Supabase Auth)
   * @param {string} oldPass
   * @param {string} newPass
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async function changePassword(oldPass, newPass) {
    if (!newPass || newPass.length < 6) {
      return { success: false, error: 'La nueva contraseña debe tener al menos 6 caracteres' };
    }

    try {
      if (typeof supabaseClient !== 'undefined' && supabaseClient) {
        // Primero verificamos la contraseña actual volviendo a autenticar
        const { error: signInError } = await supabaseClient.auth.signInWithPassword({
          email: ADMIN_EMAIL,
          password: oldPass
        });

        if (signInError) {
          return { success: false, error: 'Contraseña actual incorrecta' };
        }

        // Actualizar contraseña
        const { error: updateError } = await supabaseClient.auth.updateUser({
          password: newPass
        });

        if (updateError) {
          return { success: false, error: updateError.message };
        }

        return { success: true };
      }

      // Fallback local
      const storedPass = localStorage.getItem('sasinka-admin-pass') || 'admin123';
      if (oldPass !== storedPass) {
        return { success: false, error: 'Contraseña actual incorrecta' };
      }
      localStorage.setItem('sasinka-admin-pass', newPass);
      return { success: true };
    } catch (e) {
      return { success: false, error: 'Error al cambiar la contraseña' };
    }
  }

  /**
   * Obtiene el email del usuario actual
   * @returns {Promise<string|null>}
   */
  async function getUser() {
    try {
      if (typeof supabaseClient !== 'undefined' && supabaseClient) {
        const { data: { user } } = await supabaseClient.auth.getUser();
        return user ? user.email : null;
      }
    } catch (_) { /* ignorar */ }
    return localStorage.getItem('sasinka-admin-auth') ? 'admin (local)' : null;
  }

  return { isLoggedIn, login, logout, changePassword, getUser };
})();

// ============================================
// AdminCMS - Panel de Administración Principal
// ============================================
const AdminCMS = (() => {
  /** @type {HTMLElement|null} */
  let overlay = null;
  /** @type {HTMLElement|null} */
  let panel = null;
  /** @type {boolean} */
  let isOpen = false;
  /** @type {string} */
  let currentView = 'dashboard';
  /** @type {Object} */
  let currentData = {};

  // Preview reference
  let previewInstance = null;

  /**
   * Abre el panel de administración
   */
  async function open() {
    if (isOpen) return;
    isOpen = true;

    try {
      currentData = await AdminStore.getData();
    } catch (e) {
      currentData = AdminStore.getDefaults();
    }

    overlay.classList.add('open');
    panel.classList.add('open');
    document.body.classList.add('nav-open');

    try {
      const loggedIn = await AdminAuth.isLoggedIn();
      if (loggedIn) {
        const userEmail = await AdminAuth.getUser();
        renderDashboard(userEmail || 'admin');
      } else {
        renderLogin();
      }
    } catch (e) {
      renderLogin();
    }

    // Enfocar el primer input después de la animación
    setTimeout(() => {
      const firstInput = panel.querySelector('input, button');
      if (firstInput) firstInput.focus();
    }, 400);
  }

  /**
   * Cierra el panel de administración
   */
  function close() {
    if (!isOpen) return;
    isOpen = false;

    overlay.classList.remove('open');
    panel.classList.remove('open');
    document.body.classList.remove('nav-open');

    // Cerrar preview si está abierto
    if (previewInstance && previewInstance.isOpen) {
      previewInstance.close();
    }
  }

  /**
   * Renderiza la pantalla de login
   */
  function renderLogin() {
    const body = panel.querySelector('.admin-cms__body');
    const footer = panel.querySelector('.admin-cms__footer');
    panel.querySelector('.admin-cms__title').textContent = 'Admin CMS';
    panel.querySelector('.admin-cms__subtitle').textContent = 'Iniciar Sesión';

    body.innerHTML = `
      <div class="admin-cms__section">
        <div style="display:flex;flex-direction:column;align-items:center;gap:0.5rem;margin-bottom:0.5rem;">
          <div class="admin-cms__header-icon" style="width:56px;height:56px;border-radius:50%;">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <div style="font-size:0.75rem;color:var(--color-zinc-500);font-weight:600;text-align:center;">
            Ingresá tus credenciales para administrar el sitio
          </div>
        </div>
        <form id="admin-login-form" class="admin-cms__form" autocomplete="off">
          <div id="admin-login-error" class="admin-cms__error" style="display:none;"></div>
          <div class="admin-cms__field">
            <label class="admin-cms__label" for="admin-user">Email</label>
            <input id="admin-user" type="email" class="admin-cms__input" placeholder="Email" autocomplete="email" required />
          </div>
          <div class="admin-cms__field">
            <label class="admin-cms__label" for="admin-pass">Contraseña</label>
            <input id="admin-pass" type="password" class="admin-cms__input" placeholder="Contraseña" autocomplete="current-password" required />
          </div>
          <button type="submit" class="admin-cms__btn admin-cms__btn--primary" style="margin-top:0.5rem;">
            Ingresar
          </button>
        </form>
      </div>
    `;

    footer.innerHTML = `
      <div class="admin-cms__footer-text" style="font-size:0.5rem;">
        Atajo: <kbd style="background:var(--color-zinc-800);padding:0.1rem 0.3rem;border-radius:0.25rem;font-family:inherit;">Ctrl+Shift+A</kbd>
      </div>
    `;

    // Login form handler
    const form = document.getElementById('admin-login-form');
    const errorEl = document.getElementById('admin-login-error');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const user = document.getElementById('admin-user').value.trim();
        const pass = document.getElementById('admin-pass').value.trim();
        try {
          const result = await AdminAuth.login(user, pass);
          if (result.success) {
            renderDashboard();
          } else {
            errorEl.textContent = result.error;
            errorEl.style.display = 'block';
          }
        } catch (err) {
          errorEl.textContent = 'Error al iniciar sesión';
          errorEl.style.display = 'block';
        }
      });
    }
  }

  /**
   * Renderiza el dashboard principal
   */
  function renderDashboard(userEmail) {
    currentData = AdminStore.getDataSync();
    const body = panel.querySelector('.admin-cms__body');
    const footer = panel.querySelector('.admin-cms__footer');
    panel.querySelector('.admin-cms__title').textContent = 'Admin CMS';
    panel.querySelector('.admin-cms__subtitle').textContent = 'Panel de Control';

    const pricesCount = currentData.prices ? currentData.prices.length : 0;
    const materialsCount = currentData.materials ? currentData.materials.length : 0;

    body.innerHTML = `
      <div class="admin-cms__section">
        <button class="admin-cms__section-title" data-section="hero" style="cursor:pointer;background:none;border:none;width:100%;text-align:left;padding:0;min-height:auto;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
          Hero / Portada
          <svg class="section-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-left:auto;transition:transform 0.3s ease;">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        <div class="admin-cms__section-content" data-content="hero" style="display:none;">
          <form id="admin-hero-form" class="admin-cms__form">
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="hero-title">Título principal</label>
              <input id="hero-title" type="text" class="admin-cms__input" value="${escapeHtml(currentData.hero.title)}" />
            </div>
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="hero-subtitle">Subtítulo</label>
              <input id="hero-subtitle" type="text" class="admin-cms__input" value="${escapeHtml(currentData.hero.subtitle)}" />
            </div>
            <div class="admin-cms__form-actions">
              <button type="submit" class="admin-cms__btn admin-cms__btn--primary">Guardar</button>
            </div>
          </form>
        </div>
      </div>

      <div class="admin-cms__section">
        <button class="admin-cms__section-title" data-section="prices" style="cursor:pointer;background:none;border:none;width:100%;text-align:left;padding:0;min-height:auto;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
          Lista de Precios
          <span class="admin-cms__count">${pricesCount}</span>
          <svg class="section-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-left:0.5rem;transition:transform 0.3s ease;">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        <div class="admin-cms__section-content" data-content="prices" style="display:none;">
          <div id="admin-prices-list"></div>
          <button id="admin-download-prices-btn" class="admin-cms__btn admin-cms__btn--primary admin-cms__btn--small" style="width:100%;margin-top:0.75rem;display:flex;align-items:center;justify-content:center;gap:0.4rem;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Descargar Lista de Precios (JPG)
          </button>
          <form id="admin-price-form" class="admin-cms__form" style="margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid var(--color-zinc-800);">
            <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--color-zinc-500);">Agregar nuevo</div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <div class="admin-cms__field" style="flex:2;min-width:120px;">
                <label class="admin-cms__label" for="new-price-name">Material</label>
                <input id="new-price-name" type="text" class="admin-cms__input" placeholder="ej: ORO" />
              </div>
              <div class="admin-cms__field" style="flex:1;min-width:80px;">
                <label class="admin-cms__label" for="new-price-value">Precio $</label>
                <input id="new-price-value" type="number" class="admin-cms__input" placeholder="0" min="0" />
              </div>
              <div style="display:flex;align-items:flex-end;">
                <button type="submit" class="admin-cms__btn admin-cms__btn--primary admin-cms__btn--small">+ Agregar</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div class="admin-cms__section">
        <button class="admin-cms__section-title" data-section="materials" style="cursor:pointer;background:none;border:none;width:100%;text-align:left;padding:0;min-height:auto;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
          Materiales (Catálogo)
          <span class="admin-cms__count">${materialsCount}</span>
          <svg class="section-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-left:0.5rem;transition:transform 0.3s ease;">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        <div class="admin-cms__section-content" data-content="materials" style="display:none;">
          <div id="admin-materials-list"></div>
          <form id="admin-material-form" class="admin-cms__form" style="margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid var(--color-zinc-800);">
            <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--color-zinc-500);">Agregar nuevo material</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
              <div class="admin-cms__field">
                <label class="admin-cms__label" for="new-mat-name">Nombre</label>
                <input id="new-mat-name" type="text" class="admin-cms__input" placeholder="ej: Cobre" />
              </div>
              <div class="admin-cms__field">
                <label class="admin-cms__label" for="new-mat-price">Precio $</label>
                <input id="new-mat-price" type="number" class="admin-cms__input" placeholder="0" min="0" />
              </div>
              <div class="admin-cms__field" style="grid-column:span 2;">
                <label class="admin-cms__label" for="new-mat-image">Ruta de imagen</label>
                <input id="new-mat-image" type="text" class="admin-cms__input" placeholder="assets/materiales/ejemplo.jpg" />
              </div>
              <div class="admin-cms__field" style="grid-column:span 2;">
                <label class="admin-cms__label" for="new-mat-alt">Texto alternativo (alt)</label>
                <input id="new-mat-alt" type="text" class="admin-cms__input" placeholder="Descripción de la imagen" />
              </div>
            </div>
            <div class="admin-cms__form-actions">
              <button type="submit" class="admin-cms__btn admin-cms__btn--primary admin-cms__btn--small">+ Agregar Material</button>
            </div>
          </form>
        </div>
      </div>

      <div class="admin-cms__section">
        <button class="admin-cms__section-title" data-section="contact" style="cursor:pointer;background:none;border:none;width:100%;text-align:left;padding:0;min-height:auto;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
          Contacto / Footer
          <svg class="section-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-left:auto;transition:transform 0.3s ease;">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        <div class="admin-cms__section-content" data-content="contact" style="display:none;">
          <form id="admin-contact-form" class="admin-cms__form">
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="contact-address">Dirección</label>
              <input id="contact-address" type="text" class="admin-cms__input" value="${escapeHtml(currentData.contact.address)}" />
            </div>
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="contact-phone">WhatsApp (solo números, ej: 543541682310)</label>
              <input id="contact-phone" type="text" class="admin-cms__input" value="${escapeHtml(currentData.contact.phone)}" />
            </div>
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="contact-cta">Texto CTA del footer</label>
              <input id="contact-cta" type="text" class="admin-cms__input" value="${escapeHtml(currentData.contact.ctaText || '¿Querés una página como esta?')}" />
            </div>
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="contact-wa-footer">WhatsApp del footer (solo números)</label>
              <input id="contact-wa-footer" type="text" class="admin-cms__input" value="${escapeHtml(currentData.contact.ctaWhatsApp || currentData.contact.phone)}" />
            </div>
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="admin-contact-wa-msg">Mensaje predeterminado de WhatsApp</label>
              <textarea id="admin-contact-wa-msg" class="admin-cms__textarea" rows="3">${escapeHtml(currentData.contact.whatsappMessage)}</textarea>
            </div>
            <div class="admin-cms__form-actions">
              <button type="submit" class="admin-cms__btn admin-cms__btn--primary">Guardar</button>
            </div>
          </form>
        </div>
      </div>

      <div class="admin-cms__section">
        <button class="admin-cms__section-title" data-section="site" style="cursor:pointer;background:none;border:none;width:100%;text-align:left;padding:0;min-height:auto;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
          Configuración del Sitio
          <svg class="section-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-left:auto;transition:transform 0.3s ease;">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        <div class="admin-cms__section-content" data-content="site" style="display:none;">
          <form id="admin-site-form" class="admin-cms__form">
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="site-title">Título del sitio (SEO)</label>
              <input id="site-title" type="text" class="admin-cms__input" value="${escapeHtml(currentData.site.title)}" />
            </div>
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="site-desc">Descripción (SEO)</label>
              <textarea id="site-desc" class="admin-cms__textarea" rows="3">${escapeHtml(currentData.site.description)}</textarea>
            </div>
            <div class="admin-cms__field">
              <label class="admin-cms__label" for="site-brand">Marca en Footer</label>
              <input id="site-brand" type="text" class="admin-cms__input" value="${escapeHtml(currentData.site.footerBrand)}" />
            </div>
            <div class="admin-cms__form-actions">
              <button type="submit" class="admin-cms__btn admin-cms__btn--primary">Guardar</button>
            </div>
          </form>
        </div>
      </div>



      <div class="admin-cms__section">
        <button id="admin-reset-btn" class="admin-cms__btn admin-cms__btn--danger" style="width:100%;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="23 4 23 10 17 10"/>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
          </svg>
          Restablecer datos predeterminados
        </button>
      </div>
    `;

    footer.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
        <div class="admin-cms__footer-text">
          Conectado como <strong>${userEmail || 'admin'}</strong>
        </div>
        <div style="display:flex;align-items:center;gap:0.5rem;">
          <button data-action="toggle-preview" style="background:none;border:1px solid var(--color-zinc-700);color:var(--color-zinc-400);cursor:pointer;font-weight:700;font-size:0.6rem;padding:0.3rem 0.6rem;border-radius:0.5rem;text-transform:uppercase;letter-spacing:0.05em;transition:all 0.2s ease;display:flex;align-items:center;gap:0.3rem;">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
            Vista Previa
          </button>
          <button id="admin-logout-btn" style="background:none;border:none;color:var(--color-red-700);cursor:pointer;font-weight:700;font-size:0.6rem;text-decoration:underline;text-transform:uppercase;letter-spacing:0.05em;">Salir</button>
        </div>
      </div>
    `;

    // --- Event listeners ---

    // Accordion sections
    body.querySelectorAll('[data-section]').forEach(btn => {
      btn.addEventListener('click', () => {
        const section = btn.dataset.section;
        const content = body.querySelector(`[data-content="${section}"]`);
        const arrow = btn.querySelector('.section-arrow');
        if (content) {
          const isOpen = content.style.display !== 'none';
          content.style.display = isOpen ? 'none' : 'block';
          if (arrow) {
            arrow.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
          }
          // Render dynamic lists when opening
          if (!isOpen) {
            if (section === 'prices') renderPricesList();
            if (section === 'materials') renderMaterialsList();
          }
        }
      });
    });

    // Hero form
    const heroForm = document.getElementById('admin-hero-form');
    if (heroForm) {
      heroForm.addEventListener('submit', (e) => {
        e.preventDefault();
        currentData.hero.title = document.getElementById('hero-title').value;
        currentData.hero.subtitle = document.getElementById('hero-subtitle').value;
        AdminStore.saveData(currentData);
        showToast('Hero actualizado', 'success');
        applyChanges();
      });
    }

    // Price form
    const priceForm = document.getElementById('admin-price-form');
    if (priceForm) {
      priceForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('new-price-name').value.trim().toUpperCase();
        const value = parseFloat(document.getElementById('new-price-value').value);
        if (!name || isNaN(value) || value < 0) {
          showToast('Completá todos los campos del precio', 'error');
          return;
        }
        const id = name.toLowerCase().replace(/\s+/g, '-');
        currentData.prices.push({ id, name, price: value });
        AdminStore.saveData(currentData);
        document.getElementById('new-price-name').value = '';
        document.getElementById('new-price-value').value = '';
        renderPricesList();
        updateSectionCount('prices', currentData.prices.length);
        showToast('Precio agregado', 'success');
        applyChanges();
      });
    }

    // Download prices JPG
    const downloadBtn = document.getElementById('admin-download-prices-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        downloadPricesJpg();
      });
    }

    // Material form
    const materialForm = document.getElementById('admin-material-form');
    if (materialForm) {
      materialForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('new-mat-name').value.trim();
        const price = parseFloat(document.getElementById('new-mat-price').value);
        const image = document.getElementById('new-mat-image').value.trim();
        const alt = document.getElementById('new-mat-alt').value.trim();

        if (!name || isNaN(price) || !image) {
          showToast('Completá nombre, precio y ruta de imagen', 'error');
          return;
        }

        const id = name.toLowerCase().replace(/\s+/g, '-');
        currentData.materials.push({
          id,
          name,
          image,
          alt: alt || name,
          price,
          isFlip: false,
          offers: []
        });
        AdminStore.saveData(currentData);
        document.getElementById('new-mat-name').value = '';
        document.getElementById('new-mat-price').value = '';
        document.getElementById('new-mat-image').value = '';
        document.getElementById('new-mat-alt').value = '';
        renderMaterialsList();
        updateSectionCount('materials', currentData.materials.length);
        showToast('Material agregado', 'success');
        applyChanges();
      });
    }

    // Contact form
    const contactForm = document.getElementById('admin-contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        currentData.contact.address = document.getElementById('contact-address').value;
        currentData.contact.phone = document.getElementById('contact-phone').value;
        currentData.contact.ctaText = document.getElementById('contact-cta').value;
        currentData.contact.ctaWhatsApp = document.getElementById('contact-wa-footer').value;
        currentData.contact.whatsappMessage = document.getElementById('admin-contact-wa-msg').value;
        AdminStore.saveData(currentData);
        showToast('Contacto actualizado', 'success');
        applyChanges();
      });
    }

    // Site form
    const siteForm = document.getElementById('admin-site-form');
    if (siteForm) {
      siteForm.addEventListener('submit', (e) => {
        e.preventDefault();
        currentData.site.title = document.getElementById('site-title').value;
        currentData.site.description = document.getElementById('site-desc').value;
        currentData.site.footerBrand = document.getElementById('site-brand').value;
        AdminStore.saveData(currentData);
        showToast('Configuración guardada', 'success');
        applyChanges();
      });
    }

    // Password form
    // Reset button
    const resetBtn = document.getElementById('admin-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        if (confirm('¿Estás seguro? Se perderán todos los cambios personalizados.')) {
          try {
            currentData = await AdminStore.resetData();
            renderDashboard();
            showToast('Datos restablecidos', 'success');
            applyChanges();
          } catch (err) {
            showToast('Error al restablecer datos', 'error');
          }
        }
      });
    }

    // Logout button
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        try {
          await AdminAuth.logout();
        } catch (_) { /* ignorar */ }
        renderLogin();
      });
    }
  }

  /**
   * Renderiza la lista de precios
   */
  function renderPricesList() {
    const container = document.getElementById('admin-prices-list');
    if (!container) return;

    const data = AdminStore.getDataSync();

    if (!data.prices || data.prices.length === 0) {
      container.innerHTML = `
        <div class="admin-cms__empty">
          <p>No hay precios cargados. Agregá uno nuevo.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = data.prices.map((item, index) => `
      <div class="admin-cms__item" data-price-id="${item.id || index}">
        <div class="admin-cms__item-header">
          <div style="flex:1;">
            <div class="admin-cms__item-question">${escapeHtml(item.name)}</div>
            <div class="admin-cms__item-answer" style="margin-top:0.25rem;font-size:1rem;font-weight:900;color:#ef4444;">
              $${typeof item.price === 'number' ? item.price.toLocaleString('es-AR') : item.price}
            </div>
          </div>
          <div style="display:flex;gap:0.4rem;align-items:center;">
            <button class="admin-cms__item-edit" data-action="edit-price" data-index="${index}" aria-label="Editar ${item.name}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
            <button class="admin-cms__item-delete" data-action="delete-price" data-index="${index}" aria-label="Eliminar ${item.name}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `).join('');

    // Delete handlers
    container.querySelectorAll('[data-action="delete-price"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.dataset.index);
        const data = AdminStore.getDataSync();
        const removed = data.prices.splice(index, 1);
        AdminStore.saveData(data);
        currentData = data;
        renderPricesList();
        updateSectionCount('prices', data.prices.length);
        showToast(`${removed[0].name} eliminado`, 'success');
        applyChanges();
      });
    });

    // Edit handlers — inline editing
    container.querySelectorAll('[data-action="edit-price"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.dataset.index);
        const data = AdminStore.getDataSync();
        const item = data.prices[index];
        if (!item) return;

        // Replace the item card with an inline editor
        const itemEl = btn.closest('.admin-cms__item');
        if (!itemEl) return;
        itemEl.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <div style="flex:2;min-width:100px;">
                <label class="admin-cms__label" style="font-size:0.6rem;">Material</label>
                <input type="text" class="admin-cms__input admin-cms__input--inline" value="${escapeHtml(item.name)}" data-edit-field="name" style="padding:0.5rem 0.75rem;font-size:0.85rem;border-radius:0.65rem;" />
              </div>
              <div style="flex:1;min-width:70px;">
                <label class="admin-cms__label" style="font-size:0.6rem;">Precio $</label>
                <input type="number" class="admin-cms__input admin-cms__input--inline" value="${item.price}" data-edit-field="price" min="0" style="padding:0.5rem 0.75rem;font-size:0.85rem;border-radius:0.65rem;" />
              </div>
            </div>
            <div style="display:flex;gap:0.4rem;">
              <button class="admin-cms__btn admin-cms__btn--primary admin-cms__btn--small" data-action="save-edit-price" data-index="${index}" style="padding:0.4rem 0.8rem;font-size:0.7rem;min-height:32px;">Guardar</button>
              <button class="admin-cms__btn admin-cms__btn--small" data-action="cancel-edit-price" style="padding:0.4rem 0.8rem;font-size:0.7rem;min-height:32px;background:var(--color-zinc-700);color:var(--color-zinc-300);">Cancelar</button>
            </div>
          </div>
        `;

        // Focus the first input
        const firstInput = itemEl.querySelector('input');
        if (firstInput) setTimeout(() => firstInput.focus(), 100);
      });
    });

    // Save edit price (delegated)
    container.addEventListener('click', (e) => {
      const saveBtn = e.target.closest('[data-action="save-edit-price"]');
      if (saveBtn) {
        const index = parseInt(saveBtn.dataset.index);
        const itemEl = saveBtn.closest('.admin-cms__item');
        if (!itemEl) return;
        const nameInput = itemEl.querySelector('input[data-edit-field="name"]');
        const priceInput = itemEl.querySelector('input[data-edit-field="price"]');
        if (!nameInput || !priceInput) return;

        const newName = nameInput.value.trim().toUpperCase();
        const newPrice = parseFloat(priceInput.value);
        if (!newName || isNaN(newPrice) || newPrice < 0) {
          showToast('Completá todos los campos correctamente', 'error');
          return;
        }

        const data = AdminStore.getDataSync();
        if (data.prices[index]) {
          data.prices[index].name = newName;
          data.prices[index].price = newPrice;
          data.prices[index].id = newName.toLowerCase().replace(/\s+/g, '-');
          AdminStore.saveData(data);
          currentData = data;
          renderPricesList();
          showToast('Precio actualizado', 'success');
          applyChanges();
        }
      }
    });

    // Cancel edit price (delegated)
    container.addEventListener('click', (e) => {
      const cancelBtn = e.target.closest('[data-action="cancel-edit-price"]');
      if (cancelBtn) {
        renderPricesList();
      }
    });
  }

  /**
   * Renderiza la lista de materiales
   */
  function renderMaterialsList() {
    const container = document.getElementById('admin-materials-list');
    if (!container) return;

    const data = AdminStore.getDataSync();

    if (!data.materials || data.materials.length === 0) {
      container.innerHTML = `
        <div class="admin-cms__empty">
          <p>No hay materiales cargados. Agregá uno nuevo.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = data.materials.map((item, index) => `
      <div class="admin-cms__item" data-mat-id="${item.id || index}">
        <div class="admin-cms__item-header">
          <div style="display:flex;align-items:center;gap:0.75rem;flex:1;">
            <div style="width:44px;height:44px;border-radius:10px;overflow:hidden;background:var(--color-zinc-700);flex-shrink:0;">
              <img src="${escapeHtml(item.image)}" alt="" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.display='none'" />
            </div>
            <div>
              <div class="admin-cms__item-question">${escapeHtml(item.name)}</div>
              <div style="font-size:0.75rem;color:var(--color-zinc-500);">
                $${typeof item.price === 'number' ? item.price.toLocaleString('es-AR') : item.price}
                ${item.isFlip ? ' · Flip card' : ''}
                ${item.offers && item.offers.length > 0 ? ` · ${item.offers.length} oferta(s)` : ''}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:0.4rem;align-items:center;">
            <button class="admin-cms__item-edit" data-action="edit-material" data-index="${index}" aria-label="Editar ${item.name}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
            <button class="admin-cms__item-delete" data-action="delete-material" data-index="${index}" aria-label="Eliminar ${item.name}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `).join('');

    // Delete handlers
    container.querySelectorAll('[data-action="delete-material"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.dataset.index);
        const data = AdminStore.getDataSync();
        const removed = data.materials.splice(index, 1);
        AdminStore.saveData(data);
        currentData = data;
        renderMaterialsList();
        updateSectionCount('materials', data.materials.length);
        showToast(`${removed[0].name} eliminado`, 'success');
        applyChanges();
      });
    });

    // Edit handlers — inline editing for materials
    container.querySelectorAll('[data-action="edit-material"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.dataset.index);
        const data = AdminStore.getDataSync();
        const item = data.materials[index];
        if (!item) return;

        const itemEl = btn.closest('.admin-cms__item');
        if (!itemEl) return;

        const hasOffer = item.offers && item.offers.length > 0;
        const offerCondition = hasOffer ? item.offers[0].condition : '';
        const offerPrice = hasOffer ? item.offers[0].price : '';

        itemEl.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.4rem;">
              <div>
                <label class="admin-cms__label" style="font-size:0.6rem;">Nombre</label>
                <input type="text" class="admin-cms__input admin-cms__input--inline" value="${escapeHtml(item.name)}" data-edit-field="name" style="padding:0.5rem 0.75rem;font-size:0.85rem;border-radius:0.65rem;" />
              </div>
              <div>
                <label class="admin-cms__label" style="font-size:0.6rem;">Precio $</label>
                <input type="number" class="admin-cms__input admin-cms__input--inline" value="${item.price}" data-edit-field="price" min="0" style="padding:0.5rem 0.75rem;font-size:0.85rem;border-radius:0.65rem;" />
              </div>
              <div style="grid-column:span 2;">
                <label class="admin-cms__label" style="font-size:0.6rem;">Ruta de imagen</label>
                <input type="text" class="admin-cms__input admin-cms__input--inline" value="${escapeHtml(item.image)}" data-edit-field="image" style="padding:0.5rem 0.75rem;font-size:0.85rem;border-radius:0.65rem;" />
              </div>
              <div style="grid-column:span 2;">
                <label class="admin-cms__label" style="font-size:0.6rem;">Texto alternativo (alt)</label>
                <input type="text" class="admin-cms__input admin-cms__input--inline" value="${escapeHtml(item.alt || '')}" data-edit-field="alt" style="padding:0.5rem 0.75rem;font-size:0.85rem;border-radius:0.65rem;" />
              </div>
              <div>
                <label class="admin-cms__label" style="font-size:0.6rem;">¿Flip card?</label>
                <select class="admin-cms__input admin-cms__input--inline" data-edit-field="isFlip" style="padding:0.5rem 0.75rem;font-size:0.85rem;border-radius:0.65rem;cursor:pointer;">
                  <option value="true" ${item.isFlip ? 'selected' : ''}>Sí</option>
                  <option value="false" ${!item.isFlip ? 'selected' : ''}>No</option>
                </select>
              </div>
              <div>
                <label class="admin-cms__label" style="font-size:0.6rem;">Oferta (condición)</label>
                <input type="text" class="admin-cms__input admin-cms__input--inline" value="${escapeHtml(offerCondition)}" data-edit-field="offer-condition" placeholder="ej: 30 kilos o más" style="padding:0.5rem 0.75rem;font-size:0.85rem;border-radius:0.65rem;" />
              </div>
              <div>
                <label class="admin-cms__label" style="font-size:0.6rem;">Precio oferta $</label>
                <input type="number" class="admin-cms__input admin-cms__input--inline" value="${offerPrice}" data-edit-field="offer-price" min="0" placeholder="0" style="padding:0.5rem 0.75rem;font-size:0.85rem;border-radius:0.65rem;" />
              </div>
            </div>
            <div style="display:flex;gap:0.4rem;">
              <button class="admin-cms__btn admin-cms__btn--primary admin-cms__btn--small" data-action="save-edit-material" data-index="${index}" style="padding:0.4rem 0.8rem;font-size:0.7rem;min-height:32px;">Guardar</button>
              <button class="admin-cms__btn admin-cms__btn--small" data-action="cancel-edit-material" style="padding:0.4rem 0.8rem;font-size:0.7rem;min-height:32px;background:var(--color-zinc-700);color:var(--color-zinc-300);">Cancelar</button>
            </div>
          </div>
        `;

        const firstInput = itemEl.querySelector('input');
        if (firstInput) setTimeout(() => firstInput.focus(), 100);
      });
    });

    // Save edit material (delegated)
    container.addEventListener('click', (e) => {
      const saveBtn = e.target.closest('[data-action="save-edit-material"]');
      if (!saveBtn) return;
      const index = parseInt(saveBtn.dataset.index);
      const itemEl = saveBtn.closest('.admin-cms__item');
      if (!itemEl) return;

      const getName = (field) => {
        const el = itemEl.querySelector(`[data-edit-field="${field}"]`);
        return el ? el.value : '';
      };

      const newName = getName('name').trim();
      const newPrice = parseFloat(getName('price'));
      const newImage = getName('image').trim();
      const newAlt = getName('alt').trim();
      const newIsFlip = getName('isFlip') === 'true';
      const offerCondition = getName('offer-condition').trim();
      const offerPriceVal = parseFloat(getName('offer-price'));

      if (!newName || isNaN(newPrice) || !newImage) {
        showToast('Completá nombre, precio y ruta de imagen', 'error');
        return;
      }

      const data = AdminStore.getDataSync();
      if (data.materials[index]) {
        data.materials[index].name = newName;
        data.materials[index].price = newPrice;
        data.materials[index].image = newImage;
        data.materials[index].alt = newAlt || newName;
        data.materials[index].isFlip = newIsFlip;
        data.materials[index].id = newName.toLowerCase().replace(/\s+/g, '-');

        // Handle offers
        if (newIsFlip && offerCondition && !isNaN(offerPriceVal) && offerPriceVal > 0) {
          data.materials[index].offers = [{ condition: offerCondition, price: offerPriceVal }];
        } else {
          data.materials[index].offers = [];
        }

        AdminStore.saveData(data);
        currentData = data;
        renderMaterialsList();
        showToast('Material actualizado', 'success');
        applyChanges();
      }
    });

    // Cancel edit material (delegated)
    container.addEventListener('click', (e) => {
      const cancelBtn = e.target.closest('[data-action="cancel-edit-material"]');
      if (cancelBtn) {
        renderMaterialsList();
      }
    });
  }

  /**
   * Actualiza el contador de una sección
   */
  function updateSectionCount(section, count) {
    const titleBtn = panel.querySelector(`[data-section="${section}"]`);
    if (titleBtn) {
      const countBadge = titleBtn.querySelector('.admin-cms__count');
      if (countBadge) {
        countBadge.textContent = count;
      }
    }
  }

  /**
   * Aplica los cambios al sitio principal en tiempo real
   */
  function applyChanges() {
    // Disparar evento para que app.js actualice el sitio
    window.dispatchEvent(new CustomEvent('admin-data-changed', { detail: AdminStore.getDataSync() }));

    // Actualizar preview si está abierto
    if (previewInstance && previewInstance.isOpen) {
      previewInstance.update();
    }
  }

  /**
   * Muestra un toast de notificación
   */
  function showToast(message, type = 'success') {
    const existing = document.querySelector('.admin-cms-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'admin-cms-toast';
    toast.setAttribute('role', 'alert');
    toast.style.cssText = `
      position: fixed;
      bottom: 2rem;
      left: 50%;
      transform: translateX(-50%);
      z-index: 9999;
      padding: 0.75rem 1.5rem;
      border-radius: 1rem;
      font-weight: 700;
      font-size: 0.85rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background: ${type === 'success' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)'};
      border: 1px solid ${type === 'success' ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'};
      color: ${type === 'success' ? '#22c55e' : '#ef4444'};
      backdrop-filter: blur(12px);
      box-shadow: 0 10px 40px rgba(0,0,0,0.3);
      animation: toastIn 0.3s ease both;
      max-width: 90vw;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(-50%) translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  /**
   * Escape HTML para prevenir XSS
   */
  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  /**
   * Genera y descarga la lista de precios como imagen JPG
   */
  function downloadPricesJpg() {
    const data = AdminStore.getDataSync();
    const prices = data.prices || [];

    if (prices.length === 0) {
      showToast('No hay precios para descargar', 'error');
      return;
    }

    // ── Configuración visual ──
    const RED = '#ef4444';
    const LIGHT_GRAY = '#d4d4d4';
    const MEDIUM_GRAY = '#a3a3a3';
    const DARK_GRAY = '#3f3f46';

    const WIDTH = 800;
    const PAD = 48;

    // ── Calcular altura dinámica ──
    const topHeight = 140;        // marca + título
    const colHeaderHeight = 40;   // MATERIAL | PRECIO
    const rowH = 56;
    const sepH = 4;
    const bottomHeight = 120;     // teléfonos + fecha
    const rowsHeight = prices.length * rowH + (prices.length - 1) * sepH;
    const totalHeight = topHeight + colHeaderHeight + rowsHeight + bottomHeight;

    // ── Crear canvas ──
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = totalHeight;
    const ctx = canvas.getContext('2d');

    // ── Fondo negro ──
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, WIDTH, totalHeight);

    // ════════════════════════════════════════════════
    //  TOPE — MARCA EN ROJO
    // ════════════════════════════════════════════════
    ctx.fillStyle = RED;
    ctx.font = `bold 44px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SASINKA METALES', WIDTH / 2, 58);

    // ── Línea decorativa ──
    ctx.strokeStyle = DARK_GRAY;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD, 76);
    ctx.lineTo(WIDTH - PAD, 76);
    ctx.stroke();

    // ── "LISTA DE PRECIOS" ──
    ctx.fillStyle = LIGHT_GRAY;
    ctx.font = `600 22px system-ui, -apple-system, sans-serif`;
    ctx.fillText('LISTA DE PRECIOS', WIDTH / 2, 110);

    // ════════════════════════════════════════════════
    //  ENCABEZADOS DE COLUMNAS
    // ════════════════════════════════════════════════
    const colY = topHeight + 26;
    ctx.fillStyle = LIGHT_GRAY;
    ctx.font = `bold 18px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('MATERIAL', PAD, colY);
    ctx.textAlign = 'right';
    ctx.fillText('PRECIO', WIDTH - PAD, colY);

    // ── Línea bajo encabezados ──
    ctx.strokeStyle = DARK_GRAY;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD, colY + 8);
    ctx.lineTo(WIDTH - PAD, colY + 8);
    ctx.stroke();

    // ════════════════════════════════════════════════
    //  FILAS DE PRECIOS
    // ════════════════════════════════════════════════
    let yPos = topHeight + colHeaderHeight + 4;

    prices.forEach((item, index) => {
      const name = item.name || '—';
      const priceVal = item.price;
      const formattedPrice = typeof priceVal === 'number'
        ? '$ ' + priceVal.toLocaleString('es-AR')
        : '$ ' + priceVal;

      // ── Nombre del material ──
      ctx.fillStyle = MEDIUM_GRAY;
      ctx.font = `600 26px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(name, PAD, yPos + 26);

      // ── Precio ──
      ctx.fillStyle = RED;
      ctx.font = `bold 30px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(formattedPrice, WIDTH - PAD, yPos + 30);

      yPos += rowH;

      // ── Separador entre items ──
      if (index < prices.length - 1) {
        ctx.strokeStyle = DARK_GRAY;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD, yPos - sepH + 2);
        ctx.lineTo(WIDTH - PAD, yPos - sepH + 2);
        ctx.stroke();
      }
    });

    // ════════════════════════════════════════════════
    //  LÍNEA FINAL ANTES DEL FOOTER
    // ════════════════════════════════════════════════
    const postY = topHeight + colHeaderHeight + rowsHeight + 16;
    ctx.strokeStyle = DARK_GRAY;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD, postY);
    ctx.lineTo(WIDTH - PAD, postY);
    ctx.stroke();

    // ════════════════════════════════════════════════
    //  FOOTER — TELÉFONOS EN ROJO
    // ════════════════════════════════════════════════
    const phoneY = postY + 38;

    ctx.fillStyle = RED;
    ctx.font = `bold 28px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('3541 682310', WIDTH / 2 - 100, phoneY);
    ctx.fillText('3541 306823', WIDTH / 2 + 100, phoneY);

    // ── Etiqueta "CONTACTANOS" ──
    ctx.fillStyle = MEDIUM_GRAY;
    ctx.font = `500 13px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('CONTACTANOS', WIDTH / 2, phoneY - 22);

    // ── Fecha de actualización ──
    const dateStr = new Date().toLocaleDateString('es-AR', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
    ctx.fillStyle = DARK_GRAY;
    ctx.font = `12px system-ui, -apple-system, sans-serif`;
    ctx.fillText('Actualizado: ' + dateStr, WIDTH / 2, totalHeight - 18);

    // ── Convertir a blob y descargar ──
    canvas.toBlob((blob) => {
      if (!blob) {
        showToast('Error al generar la imagen', 'error');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lista-de-precios.jpg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Lista de precios descargada', 'success');
    }, 'image/jpeg', 0.95);
  }

  /**
   * Inicializa el módulo CMS
   */
  function init() {
    overlay = document.getElementById('admin-cms-overlay');
    panel = document.getElementById('admin-cms-panel');

    if (!overlay || !panel) {
      console.warn('[AdminCMS] Elementos del panel no encontrados');
      return;
    }

    // Close handlers
    const closeBtn = panel.querySelector('.admin-cms__close[aria-label="Cerrar panel"]');
    if (closeBtn) {
      closeBtn.addEventListener('click', close);
    }

    overlay.addEventListener('click', close);

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) {
        close();
      }
    });

    // Listen for preview button clicks
    document.addEventListener('click', (e) => {
      const previewBtn = e.target.closest('[data-action="toggle-preview"]');
      if (previewBtn && isOpen) {
        e.preventDefault();
        togglePreview();
      }
    });

    console.log('[AdminCMS] Inicializado.');
  }

  /**
   * Alterna la vista previa
   */
  function togglePreview() {
    if (!previewInstance) {
      previewInstance = AdminPreview;
    }
    if (previewInstance.isOpen) {
      previewInstance.close();
    } else {
      previewInstance.open(currentData);
    }
  }

  return { init, open, close, renderLogin, renderDashboard, applyChanges, showToast };
})();

// ============================================
// AdminPreview - Vista previa en tiempo real
// ============================================
const AdminPreview = (() => {
  /** @type {HTMLElement|null} */
  let previewPanel = null;
  /** @type {boolean} */
  let isOpen = false;
  /** @type {Object} */
  let currentData = {};
  /** @type {number|null} */
  let updateTimer = null;

  /**
   * Abre el panel de vista previa
   * @param {Object} data
   */
  function open(data) {
    if (isOpen) return;
    isOpen = true;
    currentData = data || AdminStore.getDataSync();

    if (!previewPanel) {
      createPreviewPanel();
    }

    previewPanel.classList.add('open');
    renderPreview();
  }

  /**
   * Cierra la vista previa
   */
  function close() {
    if (!isOpen) return;
    isOpen = false;
    if (previewPanel) {
      previewPanel.classList.remove('open');
    }
  }

  /**
   * Crea el panel de preview en el DOM
   */
  function createPreviewPanel() {
    previewPanel = document.createElement('div');
    previewPanel.id = 'admin-preview-panel';
    previewPanel.className = 'admin-preview';
    previewPanel.setAttribute('role', 'dialog');
    previewPanel.setAttribute('aria-label', 'Vista previa del sitio');

    previewPanel.innerHTML = `
      <div class="admin-preview__container">
        <div class="admin-preview__header">
          <div class="admin-preview__header-left">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
            <span class="admin-preview__title">Vista previa</span>
            <span class="admin-preview__badge">EN VIVO</span>
          </div>
          <button class="admin-preview__close" aria-label="Cerrar vista previa">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="admin-preview__body">
          <div class="admin-preview__content">
            <!-- Se renderiza dinámicamente -->
          </div>
        </div>
        <div class="admin-preview__footer">
          <span class="admin-preview__footer-text">Los cambios se reflejan automáticamente</span>
        </div>
      </div>
    `;

    document.body.appendChild(previewPanel);

    // Close button
    const closeBtn = previewPanel.querySelector('.admin-preview__close');
    if (closeBtn) {
      closeBtn.addEventListener('click', close);
    }

    // Drag handling
    makeDraggable(previewPanel);

    console.log('[AdminPreview] Panel creado.');
  }

  /**
   * Renderiza el contenido de la vista previa
   */
  function renderPreview() {
    const content = previewPanel.querySelector('.admin-preview__content');
    if (!content || !currentData) return;

    const formatPrice = (value) => {
      if (value == null) return 'Consultar';
      return '$' + Number(value).toLocaleString('es-AR');
    };

    const pricesHTML = currentData.prices && currentData.prices.length > 0
      ? currentData.prices.map(p => `
          <div class="admin-preview__price-row">
            <span class="admin-preview__price-name">${escapeHtml(p.name)}</span>
            <span class="admin-preview__price-dots"></span>
            <span class="admin-preview__price-value">${formatPrice(p.price)}</span>
          </div>
        `).join('')
      : '<div style="text-align:center;color:var(--color-zinc-500);padding:1rem;">Sin precios cargados</div>';

    const materialsHTML = currentData.materials && currentData.materials.length > 0
      ? currentData.materials.slice(0, 6).map(m => `
          <div class="admin-preview__mat-card">
            <div class="admin-preview__mat-img">
              <img src="${escapeHtml(m.image)}" alt="${escapeHtml(m.alt || m.name)}" onerror="this.style.display='none'" />
            </div>
            <div class="admin-preview__mat-info">
              <span class="admin-preview__mat-name">${escapeHtml(m.name)}</span>
              <span class="admin-preview__mat-price">${formatPrice(m.price)}</span>
            </div>
          </div>
        `).join('')
      : '<div style="text-align:center;color:var(--color-zinc-500);padding:1rem;">Sin materiales cargados</div>';

    content.innerHTML = `
      <div class="admin-preview__section">
        <div class="admin-preview__section-label">HERO / PORTADA</div>
        <h2 class="admin-preview__hero-title">${escapeHtml(currentData.hero ? currentData.hero.title : '')}</h2>
        <p class="admin-preview__hero-sub">${escapeHtml(currentData.hero ? currentData.hero.subtitle : '')}</p>
      </div>

      <div class="admin-preview__section">
        <div class="admin-preview__section-label">LISTA DE PRECIOS (${currentData.prices ? currentData.prices.length : 0})</div>
        ${pricesHTML}
      </div>

      <div class="admin-preview__section">
        <div class="admin-preview__section-label">MATERIALES (${currentData.materials ? currentData.materials.length : 0})</div>
        <div class="admin-preview__mat-grid">
          ${materialsHTML}
        </div>
      </div>

      <div class="admin-preview__section">
        <div class="admin-preview__section-label">CONTACTO</div>
        <div class="admin-preview__contact-info">
          ${escapeHtml(currentData.contact ? currentData.contact.address : '')}
        </div>
        <div class="admin-preview__contact-wa">
          WhatsApp: ${escapeHtml(currentData.contact ? currentData.contact.phone : '')}
        </div>
      </div>
    `;
  }

  /**
   * Actualiza la vista previa con nuevos datos
   */
  function update() {
    currentData = AdminStore.getDataSync();
    if (isOpen) {
      // Debounce para evitar muchas actualizaciones seguidas
      if (updateTimer) clearTimeout(updateTimer);
      updateTimer = setTimeout(() => {
        renderPreview();
      }, 100);
    }
  }

  /**
   * Hace que un elemento sea arrastrable
   */
  function makeDraggable(element) {
    const header = element.querySelector('.admin-preview__header');
    if (!header) return;

    let isDragging = false;
    let startX, startY, origX, origY;

    header.style.cursor = 'grab';

    header.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      isDragging = true;
      const rect = element.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origX = rect.left;
      origY = rect.top;
      header.style.cursor = 'grabbing';
      element.style.transition = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      element.style.left = (origX + dx) + 'px';
      element.style.top = (origY + dy) + 'px';
      element.style.right = 'auto';
      element.style.bottom = 'auto';
    });

    document.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        header.style.cursor = 'grab';
        element.style.transition = '';
      }
    });

    // Touch support
    header.addEventListener('touchstart', (e) => {
      if (e.target.closest('button')) return;
      isDragging = true;
      const rect = element.getBoundingClientRect();
      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      origX = rect.left;
      origY = rect.top;
      element.style.transition = 'none';
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      element.style.left = (origX + dx) + 'px';
      element.style.top = (origY + dy) + 'px';
      element.style.right = 'auto';
      element.style.bottom = 'auto';
    }, { passive: true });

    document.addEventListener('touchend', () => {
      if (isDragging) {
        isDragging = false;
        element.style.transition = '';
      }
    });
  }

  /**
   * Escape HTML
   */
  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  return {
    open,
    close,
    update,
    get isOpen() { return isOpen; }
  };
})();

// ============================================
// Inicialización cuando el DOM está listo
// ============================================
(async function init() {
  try {
    // AdminCMS.init() es síncrono — se ejecuta inmediatamente
    AdminCMS.init();

    // AdminStore.init() es async — carga datos desde Supabase
    await AdminStore.init();
    console.log('[SASINKA Admin] Store inicializado con datos de Supabase.');

    // Escuchar cambios en datos para actualizar el sitio
    window.addEventListener('admin-data-changed', (e) => {
      // app.js maneja este evento para re-renderizar
    });

    // Notificar a app.js que el Store ya está listo
    window.dispatchEvent(new CustomEvent('admin-store-ready'));

    // Abrir Admin desde el botón del menú hamburguesa
    document.addEventListener('click', (e) => {
      const adminBtn = e.target.closest('#admin-menu-btn');
      if (adminBtn) {
        e.preventDefault();
        // Cerrar el menú hamburguesa primero
        const hb = window.HamburgerMenu;
        if (hb && hb.close) hb.close();
        // Abrir el panel admin
        AdminCMS.open();
      }
    });

    // Atajo de teclado: Ctrl+Shift+A para abrir/cerrar Admin
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        const isOpen = document.getElementById('admin-cms-panel')?.classList.contains('open');
        if (isOpen) {
          AdminCMS.close();
        } else {
          AdminCMS.open();
        }
      }
    });

    console.log('[SASINKA Admin] Módulo CMS inicializado correctamente.');
  } catch (error) {
    console.error('[SASINKA Admin] Error de inicialización:', error);
    // Dispatch igual para que app.js no se quede esperando
    window.dispatchEvent(new CustomEvent('admin-store-ready'));
  }
})();

// Exponer módulos globalmente
window.AdminStore = AdminStore;
window.AdminAuth = AdminAuth;
window.AdminCMS = AdminCMS;
window.AdminPreview = AdminPreview;
