/**
 * ============================================
 * SSNKdeploy - Renderer (Lógica del CMS)
 * ============================================
 *
 * @author SASINKA METAL
 * @version 2.0.0
 */

// ============================================
// ESTADO GLOBAL
// ============================================
const state = {
  theme: 'dark',
  sitePath: '',
  originalHTML: '',
  originalCSS: '',
  originalJS: '',
  currentHTML: '',
  currentCSS: '',
  currentJS: '',
  prices: [],
  materials: [],
  colors: [],
  deployInProgress: false,
};

// ============================================
// UTILIDADES
// ============================================
const Utils = {
  escapeHtml(str) {
    if (!str) return '';
    const d = document.createElement('div');
    d.appendChild(document.createTextNode(str));
    return d.innerHTML;
  },

  sanitize(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  },

  /** Extrae solo dígitos de un string (para parsear precios) */
  digitsOnly(str) {
    return String(str).replace(/[^0-9]/g, '');
  },

  /** Formatea número como precio ARG: 1200 → "1.200" */
  formatPrice(value) {
    if (value == null || isNaN(value)) return '0';
    return Number(value).toLocaleString('es-AR');
  },

  /** Escapa $ → $$ para usar en String.replace() (evita backreference) */
  escapeReplace(str) {
    return String(str).replace(/\$/g, '$$$$');
  },
};

// ============================================
// LOGS
// ============================================
const Logger = {
  _container: null,
  init() { this._container = document.getElementById('sidepanel-logs'); },

  log(msg, type = 'info') {
    if (!this._container) return;
    const e = document.createElement('div');
    e.className = `log-entry log-entry--${type}`;
    e.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
    this._container.appendChild(e);
    this._container.scrollTop = this._container.scrollHeight;
  },

  success(m) { this.log(m, 'success'); },
  error(m) { this.log(m, 'error'); },
  info(m) { this.log(m, 'info'); },
  warn(m) { this.log(m, 'warning'); },
  clear() { if (this._container) this._container.innerHTML = ''; },
};

// ============================================
// TOAST
// ============================================
function showToast(message, type = 'info') {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const t = document.createElement('div');
  t.className = `toast toast--${type}`;
  t.textContent = message;
  c.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity 0.3s'; setTimeout(() => t.remove(), 300); }, 3000);
}

// ============================================
// TEMA DEL CMS
// ============================================
const ThemeManager = {
  init() {
    const saved = localStorage.getItem('ssnkdeploy-theme');
    state.theme = (saved === 'light' || saved === 'dark') ? saved
      : (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    this.apply(state.theme);
    document.getElementById('btn-theme')?.addEventListener('click', () => {
      this.apply(state.theme === 'dark' ? 'light' : 'dark');
    });
  },
  apply(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ssnkdeploy-theme', theme);
  },
};

// ============================================
// CARGA DEL SITIO
// ============================================
const SiteLoader = {
  async loadAll() {
    Logger.info('Cargando datos del sitio...');
    const pathResult = await window.SSNK.getTargetPath();
    state.sitePath = pathResult;
    document.getElementById('dash-path').textContent = pathResult;
    // Cargar URL del servidor local (anti-caché)
    const siteUrl = await window.SSNK.getSiteUrl();
    state.siteUrl = siteUrl;
    document.getElementById('dash-site-url').textContent = siteUrl;
    Logger.info(`Servidor local: ${siteUrl}`);
    await this.loadHTML();
    await this.loadCSS();
    await this.loadJS();
    this.parseHero();
    this.parsePrices();
    this.parseMaterials();
    this.parseContact();
    this.parseConfig();
    this.parseColors();
    this.updateDashboard();
    Logger.success('Sitio cargado correctamente.');
    showToast('Sitio cargado correctamente', 'success');
  },

  async loadHTML() {
    const r = await window.SSNK.readFile('index.html');
    if (r.success) { state.originalHTML = r.content; state.currentHTML = r.content; Logger.info('index.html cargado.'); }
    else { Logger.error('Error cargando index.html: ' + r.error); showToast('Error cargando index.html', 'error'); }
  },
  async loadCSS() {
    const r = await window.SSNK.readFile('css/style.css');
    if (r.success) { state.originalCSS = r.content; state.currentCSS = r.content; Logger.info('css/style.css cargado.'); }
    else { Logger.error('Error cargando style.css: ' + r.error); }
  },
  async loadJS() {
    const r = await window.SSNK.readFile('js/app.js');
    if (r.success) { state.originalJS = r.content; state.currentJS = r.content; Logger.info('js/app.js cargado.'); }
    else { Logger.error('Error cargando app.js: ' + r.error); }
  },

  // ---- HERO ----
  parseHero() {
    const doc = new DOMParser().parseFromString(state.currentHTML, 'text/html');
    const titleEl = doc.querySelector('.hero-title');
    const subtitleEl = doc.querySelector('.hero-subtitle');
    document.getElementById('hero-title').value = titleEl ? titleEl.innerHTML.trim() : '';
    document.getElementById('hero-subtitle').value = subtitleEl ? subtitleEl.textContent.trim() : '';
    Logger.info('Hero: datos cargados.');
  },

  // ---- PRECIOS ----
  parsePrices() {
    const doc = new DOMParser().parseFromString(state.currentHTML, 'text/html');
    const rows = doc.querySelectorAll('.price-row');
    state.prices = [];
    rows.forEach(row => {
      const nameEl = row.querySelector('.price-material');
      const valueEl = row.querySelector('.price-value');
      if (nameEl && valueEl) {
        // Extraer SOLO dígitos: "$1.200" → "1200" → 1200
        const raw = valueEl.textContent.trim();
        const num = parseInt(Utils.digitsOnly(raw), 10) || 0;
        state.prices.push({ id: Utils.uid(), name: nameEl.textContent.trim(), price: num });
      }
    });
    this.renderPricesUI();
    Logger.info(`Precios: ${state.prices.length} items cargados.`);
  },

  // ---- MATERIALES ----
  parseMaterials() {
    const js = state.currentJS;
    // Buscar defaultCatalog con regex greedy (captura hasta el último ];)
    const match = js.match(/const\s+defaultCatalog\s*=\s*(\[[\s\S]*\]);\s*(?:\/\*|$|const|let|var|\n\s*\n)/);
    // Fallback: buscar hasta que termine el array
    let catalogStr = match ? match[1] : null;
    if (!catalogStr) {
      // Segundo intento: capturar todo entre [ y el ]; que cierra
      const start = js.indexOf('const defaultCatalog');
      if (start !== -1) {
        const bracket = js.indexOf('[', start);
        if (bracket !== -1) {
          let depth = 0;
          let end = bracket;
          for (let i = bracket; i < js.length; i++) {
            if (js[i] === '[') depth++;
            else if (js[i] === ']') { depth--; if (depth === 0) { end = i + 1; break; } }
          }
          if (end > bracket && js[end] === ']' && js[end + 1] === ';') {
            catalogStr = js.substring(bracket, end + 1);
          }
        }
      }
    }
    if (catalogStr) {
      try {
        // Convertir JS object literal a JSON
        let json = catalogStr
          .replace(/'/g, '"')               // comillas simples → dobles
          .replace(/([{,]\s*)(\w+)(\s*:)/g, '$1"$2"$3') // keys sin comillas → con comillas
          .replace(/,\s*([}\]])/g, '$1')    // trailing commas
          .replace(/\s+/g, ' ')             // normalizar espacios
          .replace(/,\s*"/g, ', "')         // asegurar espacios después de comas
          .trim();
        const catalog = JSON.parse(json);
        state.materials = catalog.map(m => ({ ...m, id: m.id || Utils.uid() }));
        Logger.info(`Materiales: ${state.materials.length} items cargados.`);
      } catch (e) {
        Logger.error('Error parseando materiales: ' + e.message);
        Logger.info('Raw catalogStr (first 500): ' + catalogStr.substring(0, 500));
        state.materials = [];
      }
    } else {
      Logger.warn('No se encontró defaultCatalog en app.js.');
      state.materials = [];
    }
    this.renderMaterialsUI();
  },

  // ---- CONTACTO ----
  parseContact() {
    const doc = new DOMParser().parseFromString(state.currentHTML, 'text/html');
    const waLink = doc.querySelector('.footer-wa-link');
    let phone = '543541682310';
    if (waLink) {
      const href = waLink.getAttribute('href') || '';
      const m = href.match(/wa\.me\/(\d+)/);
      if (m) phone = m[1];
    }
    const addrEl = doc.querySelector('.location-address');
    const address = addrEl ? addrEl.textContent.trim() : '';
    const ctaEl = doc.querySelector('.footer-cta-line');
    const ctaText = ctaEl ? ctaEl.textContent.trim() : '';
    const waNumEl = doc.querySelector('.footer-wa-number');
    const waNum = waNumEl ? waNumEl.textContent.trim() : '';
    document.getElementById('contact-phone').value = phone;
    document.getElementById('contact-address').value = address;
    document.getElementById('contact-wamsg').value = 'Hola SASINKA Metal, quiero información sobre la venta de materiales.';
    document.getElementById('contact-cta').value = ctaText;
    document.getElementById('contact-wa-cta').value = phone;
    Logger.info('Contacto: datos cargados.');
  },

  // ---- CONFIG ----
  parseConfig() {
    const doc = new DOMParser().parseFromString(state.currentHTML, 'text/html');
    document.getElementById('config-title').value = doc.querySelector('title')?.textContent || '';
    document.getElementById('config-desc').value = doc.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    document.getElementById('config-footer').value = doc.querySelector('.footer-brand')?.textContent || '';
    Logger.info('Config: datos cargados.');
  },

  // ---- COLORES ----
  parseColors() {
    state.colors = [];
    const extractVars = (css, blockRegex) => {
      const m = css.match(blockRegex);
      if (!m) return;
      const block = m[1];
      const varRegex = /--([\w-]+)\s*:\s*([^;]+);/g;
      let r;
      while ((r = varRegex.exec(block)) !== null) {
        const varName = '--' + r[1];
        const value = r[2].trim();
        if (!state.colors.find(c => c.var === varName) && /^#[0-9a-fA-F]{3,8}$|^rgba?\(|^hsla?\(/.test(value)) {
          state.colors.push({ var: varName, value });
        }
      }
    };
    extractVars(state.currentCSS, /:root\s*\{([\s\S]*?)\}/);
    extractVars(state.currentCSS, /\[data-theme="dark"\]\s*\{([\s\S]*?)\}/);
    this.renderColorsUI();
    Logger.info(`Colores: ${state.colors.length} variables encontradas.`);
  },

  updateDashboard() {
    document.getElementById('dash-status').textContent = 'Cargado';
    document.getElementById('dash-prices').textContent = state.prices.length;
    document.getElementById('dash-materials').textContent = state.materials.length;
    window.SSNK.readDirectory('assets/materiales').then(r => {
      if (r.success) document.getElementById('dash-images').textContent = r.files.filter(f => !f.isDirectory).length;
    }).catch(() => {});
  },

  /** Verifica que el archivo en disco coincida con el state actual */
  async verifyFileIntegrity() {
    const r = await window.SSNK.readFile('index.html');
    if (!r.success) return Logger.error('No se pudo leer index.html para verificar.');
    const diskPrices = (r.content.match(/price-row/g) || []).length;
    const memoryPrices = state.prices.length;
    if (diskPrices === memoryPrices) {
      Logger.success(`✅ Integridad: ${diskPrices} precios en disco (coincide con memoria).`);
    } else {
      Logger.error(`❌ INTEGRIDAD FALLÓ: ${diskPrices} en disco vs ${memoryPrices} en memoria. ¡El archivo no está sincronizado!`);
    }
  },

  // ==========================================
  // RENDER: PRICES UI
  // ==========================================
  renderPricesUI() {
    const container = document.getElementById('prices-list');
    const count = document.getElementById('prices-count');
    if (!container) return;
    if (state.prices.length === 0) {
      container.innerHTML = '<div class="empty-state">No hay precios cargados.</div>';
      if (count) count.textContent = '0 items';
      return;
    }
    container.innerHTML = state.prices.map((item, idx) => `
      <div class="item-card" data-price-idx="${idx}">
        <div class="item-card__info">
          <div class="item-card__name">${Utils.escapeHtml(item.name)}</div>
          <div class="item-card__meta">$${Utils.formatPrice(item.price)}</div>
        </div>
        <div class="item-card__actions">
          <button class="item-card__btn item-card__btn--edit" data-action="edit-price" data-idx="${idx}" title="Editar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="item-card__btn item-card__btn--delete" data-action="delete-price" data-idx="${idx}" title="Eliminar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </div>`).join('');
    if (count) count.textContent = `${state.prices.length} items`;
    container.querySelectorAll('[data-action="delete-price"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = parseInt(btn.dataset.idx);
        state.prices.splice(idx, 1);
        this.renderPricesUI();
        await FileSaver.saveAll();
        Logger.info('Precio eliminado.');
      });
    });
    container.querySelectorAll('[data-action="edit-price"]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.inlineEditPrice(parseInt(btn.dataset.idx));
      });
    });
  },

  inlineEditPrice(idx) {
    const item = state.prices[idx];
    if (!item) return;
    const container = document.getElementById('prices-list');
    const card = container.querySelector(`[data-price-idx="${idx}"]`);
    if (!card) return;
    card.outerHTML = `
      <div class="inline-editor" data-editing-price="${idx}">
        <div class="inline-row">
          <div class="field">
            <label>Material</label>
            <input type="text" class="input" id="inline-price-name-${idx}" value="${Utils.escapeHtml(item.name)}" />
          </div>
          <div class="field">
            <label>Precio $</label>
            <input type="number" class="input" id="inline-price-value-${idx}" value="${item.price}" min="0" step="1" />
          </div>
        </div>
        <div class="inline-actions">
          <button class="btn btn--primary btn--sm" data-action="save-price" data-idx="${idx}">Guardar</button>
          <button class="btn btn--ghost btn--sm" data-action="cancel-price">Cancelar</button>
        </div>
      </div>`;
    const editor = container.querySelector(`[data-editing-price="${idx}"]`);
    if (!editor) return;
    editor.querySelector('[data-action="save-price"]')?.addEventListener('click', async () => {
      const nameInput = document.getElementById(`inline-price-name-${idx}`);
      const valueInput = document.getElementById(`inline-price-value-${idx}`);
      if (!nameInput || !valueInput) return;
      const name = nameInput.value.trim().toUpperCase();
      const price = parseInt(valueInput.value, 10);
      if (!name || isNaN(price) || price < 0) {
        showToast('Completá todos los campos correctamente', 'error');
        return;
      }
      state.prices[idx].name = name;
      state.prices[idx].price = price;
      this.renderPricesUI();
      await FileSaver.saveAll();
      showToast('Precio actualizado', 'success');
      Logger.info(`Precio actualizado: ${name} $${price}`);
    });
    editor.querySelector('[data-action="cancel-price"]')?.addEventListener('click', () => { this.renderPricesUI(); });
    const firstInput = editor.querySelector('input');
    if (firstInput) setTimeout(() => firstInput.focus(), 100);
  },

  // ==========================================
  // RENDER: MATERIALS UI
  // ==========================================
  renderMaterialsUI() {
    const container = document.getElementById('materials-list');
    const count = document.getElementById('materials-count');
    if (!container) return;
    if (state.materials.length === 0) {
      container.innerHTML = '<div class="empty-state">No hay materiales cargados.</div>';
      if (count) count.textContent = '0 items';
      return;
    }
    container.innerHTML = state.materials.map((item, idx) => `
      <div class="item-card" data-mat-idx="${idx}">
        <img class="item-card__thumb" src="../assets/materiales/${item.id}.jpeg" alt=""
          onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2244%22 height=%2244%22><rect fill=%22%232a2a30%22 width=%2244%22 height=%2244%22/><text fill=%22%2371717a%22 font-size=%2216%22 x=%2214%22 y=%2229%22>?</text></svg>'" />
        <div class="item-card__info">
          <div class="item-card__name">${Utils.escapeHtml(item.name)}</div>
          <div class="item-card__meta">
            $${typeof item.price === 'number' ? Utils.formatPrice(item.price) : '—'}
            ${item.isFlip ? '· Flip' : ''}${item.offers && item.offers.length > 0 ? '· Oferta' : ''}
          </div>
        </div>
        <div class="item-card__actions">
          <button class="item-card__btn item-card__btn--image" data-action="mat-image" data-idx="${idx}" title="Cambiar imagen">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          </button>
          <button class="item-card__btn item-card__btn--edit" data-action="edit-mat" data-idx="${idx}" title="Editar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="item-card__btn item-card__btn--delete" data-action="delete-mat" data-idx="${idx}" title="Eliminar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </div>`).join('');
    if (count) count.textContent = `${state.materials.length} items`;
    container.querySelectorAll('[data-action="delete-mat"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = parseInt(btn.dataset.idx);
        state.materials.splice(idx, 1);
        this.renderMaterialsUI();
        await FileSaver.saveAll();
        Logger.info('Material eliminado.');
      });
    });
    container.querySelectorAll('[data-action="edit-mat"]').forEach(btn => {
      btn.addEventListener('click', () => { this.inlineEditMaterial(parseInt(btn.dataset.idx)); });
    });
    container.querySelectorAll('[data-action="mat-image"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = parseInt(btn.dataset.idx);
        const item = state.materials[idx];
        if (!item) return;
        const result = await window.SSNK.selectAndCopyImage(`assets/materiales/${item.id}.jpeg`);
        if (result.success) {
          showToast(`Imagen de ${item.name} actualizada`, 'success');
          Logger.info(`Imagen de ${item.name} actualizada.`);
          this.renderMaterialsUI();
        } else if (!result.canceled) {
          showToast('Error al seleccionar imagen: ' + result.error, 'error');
        }
      });
    });
  },

  inlineEditMaterial(idx) {
    const item = state.materials[idx];
    if (!item) return;
    const container = document.getElementById('materials-list');
    const card = container.querySelector(`[data-mat-idx="${idx}"]`);
    if (!card) return;
    const offerCondition = item.offers && item.offers.length > 0 ? item.offers[0].condition : '';
    const offerPrice = item.offers && item.offers.length > 0 ? item.offers[0].price : '';
    card.outerHTML = `
      <div class="inline-editor" data-editing-mat="${idx}">
        <div class="inline-row">
          <div class="field"><label>Nombre</label><input type="text" class="input" id="mat-name-${idx}" value="${Utils.escapeHtml(item.name)}" /></div>
          <div class="field"><label>Precio $</label><input type="number" class="input" id="mat-price-${idx}" value="${item.price}" min="0" step="1" /></div>
        </div>
        <div class="inline-row inline-full">
          <div class="field" style="grid-column:span 2;">
            <label>Ruta de imagen</label>
            <div style="display:flex;gap:0.4rem;">
              <input type="text" class="input" id="mat-image-${idx}" value="${Utils.escapeHtml(item.image)}" style="flex:1;" />
              <button class="btn btn--ghost btn--sm" data-action="pick-mat-image" data-idx="${idx}" title="Seleccionar imagen">📁</button>
            </div>
          </div>
        </div>
        <div class="inline-row">
          <div class="field"><label>Texto alternativo (alt)</label><input type="text" class="input" id="mat-alt-${idx}" value="${Utils.escapeHtml(item.alt || '')}" /></div>
          <div class="field">
            <label>¿Flip card?</label>
            <select class="input" id="mat-flip-${idx}">
              <option value="true" ${item.isFlip ? 'selected' : ''}>Sí</option>
              <option value="false" ${!item.isFlip ? 'selected' : ''}>No</option>
            </select>
          </div>
        </div>
        <div class="inline-row">
          <div class="field"><label>Oferta (condición)</label><input type="text" class="input" id="mat-offer-cond-${idx}" value="${Utils.escapeHtml(offerCondition)}" placeholder="ej: 30 kilos o más" /></div>
          <div class="field"><label>Precio oferta $</label><input type="number" class="input" id="mat-offer-price-${idx}" value="${offerPrice}" min="0" step="1" placeholder="0" /></div>
        </div>
        <div class="inline-actions">
          <button class="btn btn--primary btn--sm" data-action="save-mat" data-idx="${idx}">Guardar</button>
          <button class="btn btn--ghost btn--sm" data-action="cancel-mat">Cancelar</button>
        </div>
      </div>`;
    const editor = container.querySelector(`[data-editing-mat="${idx}"]`);
    if (!editor) return;
    editor.querySelector('[data-action="pick-mat-image"]')?.addEventListener('click', async () => {
      const result = await window.SSNK.selectAndCopyImage(`assets/materiales/${item.id}.jpeg`);
      if (result.success) {
        document.getElementById(`mat-image-${idx}`).value = result.filePath;
        showToast('Imagen seleccionada', 'success');
      }
    });
    editor.querySelector('[data-action="save-mat"]')?.addEventListener('click', async () => {
      const name = (document.getElementById(`mat-name-${idx}`)?.value || '').trim();
      const price = parseInt(document.getElementById(`mat-price-${idx}`)?.value, 10);
      const image = (document.getElementById(`mat-image-${idx}`)?.value || '').trim();
      const alt = (document.getElementById(`mat-alt-${idx}`)?.value || '').trim();
      const isFlip = document.getElementById(`mat-flip-${idx}`)?.value === 'true';
      const offerCond = (document.getElementById(`mat-offer-cond-${idx}`)?.value || '').trim();
      const offerP = parseFloat(document.getElementById(`mat-offer-price-${idx}`)?.value);
      if (!name || isNaN(price) || !image) { showToast('Completá nombre, precio y ruta de imagen', 'error'); return; }
      state.materials[idx].name = name;
      state.materials[idx].price = price;
      state.materials[idx].image = image;
      state.materials[idx].alt = alt || name;
      state.materials[idx].isFlip = isFlip;
      state.materials[idx].id = name.toLowerCase().replace(/\s+/g, '-');
      if (isFlip && offerCond && !isNaN(offerP) && offerP > 0) {
        state.materials[idx].offers = [{ condition: offerCond, price: offerP }];
      } else {
        state.materials[idx].offers = [];
      }
      this.renderMaterialsUI();
      await FileSaver.saveAll();
      showToast('Material actualizado', 'success');
      Logger.info(`Material actualizado: ${name}`);
    });
    editor.querySelector('[data-action="cancel-mat"]')?.addEventListener('click', () => { this.renderMaterialsUI(); });
    const firstInput = editor.querySelector('input');
    if (firstInput) setTimeout(() => firstInput.focus(), 100);
  },

  // ==========================================
  // COLOR UI
  // ==========================================
  renderColorsUI() {
    const container = document.getElementById('colors-list');
    if (!container) return;
    container.innerHTML = state.colors.map((c, idx) => `
      <div class="color-item" data-color-idx="${idx}">
        <div class="color-item__preview" style="background:${c.value};"></div>
        <div class="color-item__info">
          <div class="color-item__name">${c.var.replace('--', '').replace(/-/g, ' ')}</div>
          <div class="color-item__var">${c.var}</div>
        </div>
        <input type="color" class="color-item__input" value="${this.hexFromColor(c.value)}" data-color-idx="${idx}" />
      </div>`).join('');
    container.querySelectorAll('.color-item__input').forEach(input => {
      input.addEventListener('input', (e) => {
        const idx = parseInt(e.target.dataset.colorIdx);
        state.colors[idx].value = e.target.value;
        const preview = e.target.closest('.color-item')?.querySelector('.color-item__preview');
        if (preview) preview.style.background = e.target.value;
      });
    });
  },

  hexFromColor(color) {
    if (/^#[0-9a-fA-F]{6,8}$/.test(color)) return color.slice(0, 7);
    const m = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (m) return '#' + [m[1], m[2], m[3]].map(v => parseInt(v).toString(16).padStart(2, '0')).join('');
    return '#dc2626';
  },
};

// ============================================
// GUARDADO EN ARCHIVOS
// ============================================
const FileSaver = {
  async saveAll() {
    Logger.info('Guardando cambios en archivos...');
    let html = state.currentHTML;
    let js = state.currentJS;
    let css = state.currentCSS;

    // HERO
    const heroTitle = document.getElementById('hero-title').value;
    const heroSubtitle = document.getElementById('hero-subtitle').value;
    html = this.updateHeroInHTML(html, heroTitle, heroSubtitle);

    // PRICES
    html = this.updatePricesInHTML(html);

    // MATERIALS (app.js)
    js = this.updateMaterialsInJS(js);

    // CONTACT (recibe js actualizado, devuelve {html, js})
    const phone = document.getElementById('contact-phone').value;
    const address = document.getElementById('contact-address').value;
    const waMsg = document.getElementById('contact-wamsg').value;
    const ctaText = document.getElementById('contact-cta').value;
    const waCta = document.getElementById('contact-wa-cta').value;
    const contactResult = this.updateContactInHTML(html, js, phone, address, waMsg, ctaText, waCta);
    html = contactResult.html;
    js = contactResult.js;

    // CONFIG
    const configTitle = document.getElementById('config-title').value;
    const configDesc = document.getElementById('config-desc').value;
    const configFooter = document.getElementById('config-footer').value;
    html = this.updateConfigInHTML(html, configTitle, configDesc, configFooter);

    // COLORS
    css = this.updateColorsInCSS(css);

    // === ESCRIBIR ARCHIVOS ===
    let ok = true;

    // Cache-busting: timestamp que cambia en cada guardado → el navegador NO puede usar caché
    const saveTimestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
    html = html.replace('</body>', `<!-- SSNKdeploy save: ${saveTimestamp} --></body>`);

    const htmlR = await window.SSNK.writeFile('index.html', html);
    if (htmlR.success) {
      state.currentHTML = html;
      Logger.success(`index.html guardado (${html.length} bytes).`);
      // Verificación post-guardado: leer el archivo de vuelta y chequear integridad
      const verify = await window.SSNK.readFile('index.html');
      if (verify.success) {
        const priceCount = (verify.content.match(/price-row/g) || []).length;
        if (priceCount === state.prices.length) {
          Logger.info(`✅ Verificación OK: ${priceCount} precios en archivo.`);
        } else {
          Logger.error(`❌ Verificación FALLÓ: archivo tiene ${priceCount} precios, esperaba ${state.prices.length}. Cambios NO persistieron.`);
          showToast('⚠️ La verificación post-guardado detectó inconsistencias', 'error');
          ok = false;
        }
      } else {
        Logger.warn('No se pudo verificar el archivo guardado.');
      }
    } else {
      Logger.error('Error guardando index.html: ' + htmlR.error);
      showToast('Error guardando index.html', 'error');
      ok = false;
    }

    const jsR = await window.SSNK.writeFile('js/app.js', js);
    if (jsR.success) { state.currentJS = js; Logger.success(`js/app.js guardado (${js.length} bytes).`); }
    else { Logger.error('Error guardando app.js: ' + jsR.error); ok = false; }

    const cssR = await window.SSNK.writeFile('css/style.css', css);
    if (cssR.success) { state.currentCSS = css; Logger.success(`css/style.css guardado (${css.length} bytes).`); }
    else { Logger.error('Error guardando style.css: ' + cssR.error); ok = false; }

    // Re-parsear datos desde el HTML/JS recién guardado para sincronizar estado
    this.reparseAfterSave();

    if (ok) { showToast('Cambios guardados correctamente ✅', 'success'); Logger.success('Todos los cambios guardados.'); }
    else { showToast('⚠️ Hubo errores al guardar, revisá los logs', 'error'); }
  },

  /** Vuelve a parsear los datos del sitio desde los strings actualizados */
  reparseAfterSave() {
    // Precios: volver a parsear desde currentHTML
    const doc = new DOMParser().parseFromString(state.currentHTML, 'text/html');
    const rows = doc.querySelectorAll('.price-row');
    state.prices = [];
    rows.forEach(row => {
      const nameEl = row.querySelector('.price-material');
      const valueEl = row.querySelector('.price-value');
      if (nameEl && valueEl) {
        state.prices.push({
          id: Utils.uid(),
          name: nameEl.textContent.trim(),
          price: parseInt(Utils.digitsOnly(valueEl.textContent), 10) || 0,
        });
      }
    });
    SiteLoader.renderPricesUI();
    Logger.info(`Precios re-sincronizados: ${state.prices.length} items.`);

    // Materiales: volver a parsear desde currentJS
    SiteLoader.parseMaterials();

    // Hero
    SiteLoader.parseHero();
    // Contacto
    SiteLoader.parseContact();
    // Config
    SiteLoader.parseConfig();
    // Colores
    SiteLoader.parseColors();
  },

  // ---- HERO ----
  updateHeroInHTML(html, title, subtitle) {
    // hero-title: reemplazar innerHTML (puede tener <br>)
    html = html.replace(/(<h1[^>]*class="[^"]*hero-title[^"]*"[^>]*>)[\s\S]*?(<\/h1>)/, `$1${Utils.escapeReplace(title)}$2`);
    // hero-subtitle: reemplazar textContent
    html = html.replace(/(<p[^>]*class="[^"]*hero-subtitle[^"]*"[^>]*>)[\s\S]*?(<\/p>)/, `$1${Utils.escapeReplace(subtitle)}$2`);
    return html;
  },

  // ---- PRICES ----
  updatePricesInHTML(html) {
    const priceHTML = state.prices.map(p =>
      `          <div class="price-row" role="row">\n` +
      `            <span class="price-material" role="cell">${Utils.sanitize(p.name)}</span>\n` +
      `            <span class="price-divider" aria-hidden="true"></span>\n` +
      `            <span class="price-value" role="cell">$${Utils.formatPrice(p.price)}</span>\n` +
      `          </div>`
    ).join('\n');
    // CRITICAL: escapar $ → $$ para evitar que JS .replace() interprete
    // $200 como $2 (capture group) + "00" → corrompe el HTML
    const escapedPriceHTML = priceHTML.replace(/\$/g, '$$$$');
    // Reemplazar desde <div class="price-list" hasta </div>\n      </section>
    html = html.replace(
      /(<div class="price-list"[^>]*>)[\s\S]*?(<\/div>\s*<\/section>)/,
      `$1\n${escapedPriceHTML}\n        $2`
    );
    return html;
  },

  // ---- MATERIALS (app.js) ----
  updateMaterialsInJS(js) {
    // Generar el string JS del array en formato multi-línea
    const items = state.materials.map(m => {
      let s = `  {\n    id: '${(m.id || m.name || '').toLowerCase().replace(/[^a-z0-9-]/g, '-')}',\n    name: '${(m.name || '').replace(/'/g, "\\'")}',\n    image: '${(m.image || '').replace(/'/g, "\\'")}',\n    alt: '${(m.alt || m.name || '').replace(/'/g, "\\'")}',\n    price: ${m.price != null ? m.price : 0},\n    isFlip: ${m.isFlip === true}`;
      if (m.offers && m.offers.length > 0) {
        s += `,\n    offers: [\n      {\n        condition: '${(m.offers[0].condition || '').replace(/'/g, "\\'")}',\n        price: ${m.offers[0].price}\n      }\n    ]`;
      } else {
        s += `,\n    offers: []`;
      }
      s += `\n  }`;
      return s;
    }).join(',\n');
    const newCatalog = `const defaultCatalog = [\n${items}\n];`;

    // Buscar "const defaultCatalog" y reemplazar hasta el "];" que lo cierra
    const idx = js.indexOf('const defaultCatalog');
    if (idx !== -1) {
      const after = js.indexOf('];', idx);
      if (after !== -1) {
        js = js.substring(0, idx) + newCatalog + js.substring(after + 2);
        return js;
      }
    }
    // Fallback: regex
    js = js.replace(/const\s+defaultCatalog\s*=\s*\[[\s\S]*?\];/, newCatalog);
    return js;
  },

  // ---- CONTACT ----
  updateContactInHTML(html, js, phone, address, waMsg, ctaText, waCta) {
    // 1. Footer WA link (href) - TODAS las ocurrencias
    html = html.replace(/(https:\/\/wa\.me\/)\d+/g, `$1${phone}`);
    // 2. Floating WA button href
    html = html.replace(/(whatsapp-float["'][^>]*?href=")[^"]*/, `$1https://wa.me/${phone}?text=${encodeURIComponent(waMsg)}`);
    // 3. Address
    html = html.replace(/(<p[^>]*class="[^"]*location-address[^"]*"[^>]*>)[\s\S]*?(<\/p>)/, `$1${Utils.escapeReplace(address)}$2`);
    // 4. CTA text
    html = html.replace(/(<p[^>]*class="[^"]*footer-cta-line[^"]*"[^>]*>)[\s\S]*?(<\/p>)/, `$1${Utils.escapeReplace(ctaText)}$2`);
    // 5. WA number display (sin 54)
    html = html.replace(/(<span[^>]*class="[^"]*footer-wa-number[^"]*"[^>]*>)[\s\S]*?(<\/span>)/, `$1${waCta.replace(/^54/, '')}$2`);
    // 6. CTA WA link href
    html = html.replace(/(<a[^>]*class="[^"]*footer-wa-link[^"]*"[^>]*?href=")[^"]*/, `$1https://wa.me/${waCta}`);

    // 7. Actualizar app.js (DEFAULT_PHONE y DEFAULT_MESSAGE) usando el string js recibido
    js = js.replace(/const DEFAULT_PHONE = '\d+';/, `const DEFAULT_PHONE = '${phone}';`);
    js = js.replace(/const DEFAULT_MESSAGE = '[^']*';/, `const DEFAULT_MESSAGE = '${Utils.escapeReplace(Utils.sanitize(waMsg))}';`);

    return { html, js };
  },

  // ---- CONFIG ----
  updateConfigInHTML(html, title, desc, footerBrand) {
    html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${Utils.escapeReplace(Utils.sanitize(title))}</title>`);
    html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${Utils.escapeReplace(Utils.sanitize(desc))}$2`);
    html = html.replace(/(<span[^>]*class="[^"]*footer-brand[^"]*"[^>]*>)[\s\S]*?(<\/span>)/, `$1${Utils.escapeReplace(Utils.sanitize(footerBrand))}$2`);
    return html;
  },

  // ---- COLORS ----
  updateColorsInCSS(css) {
    state.colors.forEach(c => {
      const esc = c.var.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      css = css.replace(new RegExp(`(${esc}\\s*:\\s*)[^;]+(;)`), `$1${c.value}$2`);
    });
    return css;
  },
};

// ============================================
// SIDEBAR
// ============================================
const Sidebar = {
  init() {
    document.querySelectorAll('.sidebar-btn[data-section]').forEach(btn => {
      btn.addEventListener('click', () => this.switchTo(btn.dataset.section));
    });
  },
  switchTo(section) {
    document.querySelectorAll('.sidebar-btn[data-section]').forEach(b => b.classList.toggle('active', b.dataset.section === section));
    document.querySelectorAll('.content-section').forEach(s => s.classList.toggle('active', s.id === `sec-${section}`));
  },
};

// ============================================
// FORM HANDLERS
// ============================================
const Forms = {
  init() {
    const onSave = (e) => { e.preventDefault(); FileSaver.saveAll(); };
    const onRevert = (parserFn, label) => () => { parserFn.call(SiteLoader); showToast(`${label} revertido`, 'info'); };

    document.getElementById('form-hero')?.addEventListener('submit', onSave);
    document.getElementById('hero-revert')?.addEventListener('click', onRevert(SiteLoader.parseHero, 'Hero'));
    document.getElementById('form-contact')?.addEventListener('submit', onSave);
    document.getElementById('contact-revert')?.addEventListener('click', onRevert(SiteLoader.parseContact, 'Contacto'));
    document.getElementById('form-config')?.addEventListener('submit', onSave);
    document.getElementById('config-revert')?.addEventListener('click', onRevert(SiteLoader.parseConfig, 'Config'));
    document.getElementById('form-colors')?.addEventListener('submit', onSave);
    document.getElementById('colors-revert')?.addEventListener('click', onRevert(SiteLoader.parseColors, 'Colores'));

    document.getElementById('prices-add')?.addEventListener('click', () => {
      state.prices.push({ id: Utils.uid(), name: 'NUEVO', price: 0 });
      SiteLoader.renderPricesUI();
      SiteLoader.inlineEditPrice(state.prices.length - 1);
      Logger.info('Nuevo precio agregado. Usá "Guardar" y luego "Guardar Cambios".');
    });

    document.getElementById('materials-add')?.addEventListener('click', () => {
      const id = 'nuevo-' + Utils.uid();
      state.materials.push({ id, name: 'Nuevo Material', image: 'assets/materiales/placeholder.jpeg', alt: 'Nuevo material', price: 0, isFlip: false, offers: [] });
      SiteLoader.renderMaterialsUI();
      SiteLoader.inlineEditMaterial(state.materials.length - 1);
      Logger.info('Nuevo material agregado.');
    });
  },
};

// ============================================
// DEPLOY
// ============================================
const Deployer = {
  async deploy() {
    if (state.deployInProgress) { showToast('Ya hay un deploy en curso', 'warning'); return; }
    state.deployInProgress = true;
    const overlay = document.createElement('div');
    overlay.className = 'deploy-overlay';
    overlay.id = 'deploy-overlay';
    overlay.innerHTML = `
      <div class="deploy-modal">
        <div class="deploy-modal__header"><span>🚀 Desplegando en Cloudflare...</span></div>
        <div class="deploy-modal__body"><div class="deploy-log" id="deploy-log"></div></div>
        <div class="deploy-modal__footer"><button class="btn btn--primary" id="deploy-close" disabled>Cerrar</button></div>
      </div>`;
    document.body.appendChild(overlay);
    const logEl = document.getElementById('deploy-log');
    const closeBtn = document.getElementById('deploy-close');
    const appendLog = (text, type = '') => {
      if (!logEl) return;
      const line = document.createElement('div');
      line.className = `deploy-log deploy-log--${type}`;
      line.textContent = text;
      logEl.appendChild(line);
      logEl.scrollTop = logEl.scrollHeight;
    };
    appendLog('Ejecutando: npx wrangler pages deploy .\n', 'progress');
    try {
      const result = await window.SSNK.runCommand('npx wrangler pages deploy .');
      if (result.success) {
        appendLog(result.stdout || 'Deploy completado exitosamente ✅', 'done');
        Logger.success('Deploy completado exitosamente.');
        showToast('🚀 Desplegado en Cloudflare con éxito!', 'success');
        document.getElementById('dash-deploy').textContent = new Date().toLocaleString();
      } else {
        appendLog('ERROR: ' + (result.error || result.stderr), 'error');
        Logger.error('Error en deploy: ' + (result.error || result.stderr));
        showToast('Error en el deploy', 'error');
      }
    } catch (err) {
      appendLog('Error inesperado: ' + err.message, 'error');
      Logger.error('Error inesperado: ' + err.message);
    }
    appendLog('\nProceso finalizado.', '');
    closeBtn.disabled = false;
    state.deployInProgress = false;
    closeBtn.addEventListener('click', () => { document.getElementById('deploy-overlay')?.remove(); });
  },
};

// ============================================
// ABRIR SITIO
// ============================================
async function openSiteInBrowser() {
  const r = await window.SSNK.openInBrowser();
  if (r.success) Logger.info('Sitio abierto en el navegador (http://localhost:54879).');
  else Logger.error('Error al abrir el sitio: ' + r.error);
}

// ============================================
// INICIALIZACIÓN
// ============================================
async function init() {
  Logger.init();
  ThemeManager.init();
  Sidebar.init();
  Logger.info('SSNKdeploy v2.0.0 iniciado.');
  await SiteLoader.loadAll();
  Forms.init();
  document.getElementById('btn-open-site')?.addEventListener('click', openSiteInBrowser);
  document.getElementById('btn-deploy')?.addEventListener('click', () => Deployer.deploy());
  document.getElementById('sidepanel-clear')?.addEventListener('click', () => Logger.clear());
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); FileSaver.saveAll(); }
  });
}

init().catch(err => {
  console.error('Error de inicialización:', err);
  Logger.error('Error de inicialización: ' + err.message);
  showToast('Error al iniciar el CMS', 'error');
});
