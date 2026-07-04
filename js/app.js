/**
 * ============================================
 * SASINKA METAL - Aplicación principal
 * Funcionalidades: Navegación, Tema, WhatsApp,
 *                  Formulario, Carga de materiales
 * ============================================
 *
 * @author SASINKA METAL
 * @version 1.0.0
 */

'use strict';

// ============================================
// Módulo: Utilidades
// ============================================
const Utils = (() => {
  /**
   * Debounce: limita la tasa de ejecución de una función.
   * @param {Function} fn - Función a ejecutar
   * @param {number} delay - Milisegundos de retardo
   * @returns {Function}
   */
  function debounce(fn, delay = 200) {
    let timer = null;
    return function (...args) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        fn.apply(this, args);
        timer = null;
      }, delay);
    };
  }

  /**
   * Sanitiza texto para evitar XSS.
   * @param {string} str
   * @returns {string}
   */
  function sanitize(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  return { debounce, sanitize };
})();

// ============================================
// Módulo: Tema (Dark/Light)
// ============================================
const ThemeManager = (() => {
  const STORAGE_KEY = 'sasinka-theme';
  const THEMES = { DARK: 'dark', LIGHT: 'light' };

  let currentTheme = THEMES.DARK;

  /**
   * Obtiene el tema guardado o detecta el del sistema.
   * @returns {string}
   */
  function getPreferredTheme() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === THEMES.LIGHT || saved === THEMES.DARK) {
      return saved;
    }
    return window.matchMedia('(prefers-color-scheme: light)').matches
      ? THEMES.LIGHT
      : THEMES.DARK;
  }

  /**
   * Aplica el tema al documento.
   * @param {string} theme
   */
  function applyTheme(theme) {
    currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);

    const root = document.documentElement;
    if (theme === THEMES.LIGHT) {
      root.style.setProperty('--background', '#ffffff');
      root.style.setProperty('--foreground', '#171717');
    } else {
      root.style.setProperty('--background', '#0a0a0a');
      root.style.setProperty('--foreground', '#ededed');
    }

    localStorage.setItem(STORAGE_KEY, theme);
    updateThemeButton();
  }

  /**
   * Actualiza el ícono del botón de tema.
   */
  function updateThemeButton() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.textContent = currentTheme === THEMES.DARK ? '\u2600\uFE0F' : '\uD83C\uDF19'; // ☀️ / 🌙
  }

  /**
   * Alterna entre temas.
   */
  function toggle() {
    const next = currentTheme === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK;
    applyTheme(next);
  }

  /**
   * Inicializa el módulo de tema.
   */
  function init() {
    const theme = getPreferredTheme();
    applyTheme(theme);

    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', toggle);
    }

    // Escuchar cambios del sistema
    window
      .matchMedia('(prefers-color-scheme: dark)')
      .addEventListener('change', (e) => {
        if (!localStorage.getItem(STORAGE_KEY)) {
          applyTheme(e.matches ? THEMES.DARK : THEMES.LIGHT);
        }
      });
  }

  return { init, toggle, getPreferredTheme, THEMES };
})();

// ============================================
// Módulo: Navegación / Scroll Suave + Auto-ocultar
// ============================================
const Navigation = (() => {
  /** @type {HTMLElement|null} */
  let navbar = null;
  let lastScrollY = 0;
  const SCROLL_THRESHOLD = 20; // píxeles mínimos para activar cambio

  /**
   * Desplaza suavemente a una sección por ID.
   * @param {string} sectionId - ID del elemento destino
   */
  function scrollToSection(sectionId) {
    const target = document.getElementById(sectionId);
    if (!target) return;

    const navHeight = navbar ? navbar.offsetHeight : 80;
    const top = target.getBoundingClientRect().top + window.scrollY - navHeight;

    window.scrollTo({
      top,
      behavior: 'smooth',
    });
  }

  /**
   * Actualiza el estado activo de los botones de navegación.
   */
  function updateActiveSection() {
    const sections = document.querySelectorAll('section[id]');
    const navButtons = document.querySelectorAll('[data-scroll-to]');
    const scrollPos = window.scrollY + 100;

    let currentId = '';
    sections.forEach((section) => {
      if (
        section.offsetTop <= scrollPos &&
        section.offsetTop + section.offsetHeight > scrollPos
      ) {
        currentId = section.id;
      }
    });

    navButtons.forEach((btn) => {
      btn.classList.toggle('text-red-600', btn.dataset.scrollTo === currentId);
    });
  }

  /**
   * Oculta o muestra el navbar según la dirección del scroll.
   * Se oculta al scrollear hacia abajo, se muestra al scrollear hacia arriba.
   */
  function handleScrollDirection() {
    if (!navbar) return;

    const currentScrollY = window.scrollY;
    const delta = currentScrollY - lastScrollY;

    // Solo actuar si se superó el umbral mínimo
    if (Math.abs(delta) < SCROLL_THRESHOLD) return;

    if (delta > 0 && currentScrollY > navbar.offsetHeight) {
      // Scrolling down: ocultar navbar
      navbar.classList.add('nav--hidden');
    } else if (delta < 0) {
      // Scrolling up: mostrar navbar
      navbar.classList.remove('nav--hidden');
    }

    lastScrollY = currentScrollY;
  }

  /**
   * Muestra/oculta el botón de volver arriba según el scroll.
   */
  function handleScrollTopVisibility() {
    const scrollBtn = document.getElementById('scroll-top');
    if (!scrollBtn) return;
    const scrollY = window.scrollY;
    scrollBtn.classList.toggle('is-visible', scrollY > 400);
  }

  /**
   * Inicializa la navegación.
   */
  function init() {
    navbar = document.getElementById('navbar');
    lastScrollY = window.scrollY;

    // Botones de navegación con data-scroll-to
    document.querySelectorAll('[data-scroll-to]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const sectionId = btn.dataset.scrollTo;
        scrollToSection(sectionId);
      });
    });

    // Detectar sección activa con debounce
    window.addEventListener('scroll', Utils.debounce(updateActiveSection, 100));

    // Detectar dirección del scroll para auto-ocultar navbar
    window.addEventListener('scroll', Utils.debounce(handleScrollDirection, 50), { passive: true });

    // Visibilidad del botón de volver arriba
    window.addEventListener('scroll', Utils.debounce(handleScrollTopVisibility, 100), { passive: true });
    handleScrollTopVisibility();
  }

  return { init, scrollToSection };
})();

// ============================================
// Módulo: Menú Hamburguesa
// ============================================
const HamburgerMenu = (() => {
  /** @type {HTMLElement|null} */
  let hamburgerBtn = null;
  /** @type {HTMLElement|null} */
  let menuPanel = null;
  /** @type {HTMLElement|null} */
  let overlay = null;
  /** @type {boolean} */
  let isOpen = false;

  /**
   * Abre el menú hamburguesa.
   */
  function open() {
    if (isOpen) return;
    isOpen = true;

    hamburgerBtn.classList.add('active');
    hamburgerBtn.setAttribute('aria-expanded', 'true');
    hamburgerBtn.setAttribute('aria-label', 'Cerrar menú de navegación');
    menuPanel.classList.add('open');
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('nav-open');

    // Habilitar foco en los botones del menú
    document.querySelectorAll('.nav-menu-btn').forEach((btn) => {
      btn.setAttribute('tabindex', '0');
    });

    // Enfocar el primer botón del menú
    const firstBtn = document.querySelector('.nav-menu-btn');
    if (firstBtn) {
      setTimeout(() => firstBtn.focus(), 100);
    }
  }

  /**
   * Cierra el menú hamburguesa.
   */
  function close() {
    if (!isOpen) return;
    isOpen = false;

    hamburgerBtn.classList.remove('active');
    hamburgerBtn.setAttribute('aria-expanded', 'false');
    hamburgerBtn.setAttribute('aria-label', 'Abrir menú de navegación');
    menuPanel.classList.remove('open');
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('nav-open');

    // Deshabilitar foco en los botones del menú
    document.querySelectorAll('.nav-menu-btn').forEach((btn) => {
      btn.setAttribute('tabindex', '-1');
    });

    // Volver el foco al botón hamburguesa
    hamburgerBtn.focus();
  }

  /**
   * Alterna el menú.
   */
  function toggle() {
    if (isOpen) {
      close();
    } else {
      open();
    }
  }

  /**
   * Inicializa el módulo del menú hamburguesa.
   */
  function init() {
    hamburgerBtn = document.getElementById('hamburger-btn');
    menuPanel = document.getElementById('nav-menu-panel');
    overlay = document.getElementById('nav-overlay');

    if (!hamburgerBtn || !menuPanel || !overlay) {
      console.warn('[SASINKA] Menú hamburguesa: elementos no encontrados');
      return;
    }

    // Alternar al hacer clic en el botón
    hamburgerBtn.addEventListener('click', toggle);

    // Cerrar al hacer clic en el overlay
    overlay.addEventListener('click', close);

    // Cerrar con tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) {
        close();
      }
    });

    // Cerrar al hacer clic en un botón de navegación del menú
    document.querySelectorAll('.nav-menu-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const sectionId = btn.dataset.scrollTo;
        if (sectionId) {
          close();
          // Pequeño delay para que cierre el menú antes de hacer scroll
          setTimeout(() => {
            Navigation.scrollToSection(sectionId);
          }, 300);
        }
      });
    });

    // Inicializar tabindex de los botones del menú
    document.querySelectorAll('.nav-menu-btn').forEach((btn) => {
      btn.setAttribute('tabindex', '-1');
    });

    console.log('[SASINKA] Menú hamburguesa inicializado.');
  }

  return { init, open, close, toggle };
})();

// Exponer globalmente para que admin.js pueda cerrarlo al abrir el panel CMS
window.HamburgerMenu = HamburgerMenu;

// ============================================
// Módulo: WhatsApp / Contacto
// ============================================
const WhatsApp = (() => {
  /** Teléfono por defecto */
  const DEFAULT_PHONE = '543541682310';
  const DEFAULT_MESSAGE = 'Hola SASINKA Metal, quiero información sobre la venta de materiales.';

  /**
   * Obtiene el número de teléfono desde AdminStore o usa el default.
   * @returns {string}
   */
  function getPhone() {
    if (typeof AdminStore !== 'undefined') {
      try {
        const getter = AdminStore.getDataSync || AdminStore.getData;
        const data = getter();
        if (data && data.then) return DEFAULT_PHONE; // es Promise, ignorar
        if (data.contact && data.contact.phone) {
          return data.contact.phone;
        }
      } catch (e) { /* fallback */ }
    }
    return DEFAULT_PHONE;
  }

  /**
   * Obtiene el mensaje predeterminado desde AdminStore o usa el default.
   * @returns {string}
   */
  function getDefaultMessage() {
    if (typeof AdminStore !== 'undefined') {
      try {
        const getter = AdminStore.getDataSync || AdminStore.getData;
        const data = getter();
        if (data && data.then) return DEFAULT_MESSAGE; // es Promise, ignorar
        if (data.contact && data.contact.whatsappMessage) {
          return data.contact.whatsappMessage;
        }
      } catch (e) { /* fallback */ }
    }
    return DEFAULT_MESSAGE;
  }

  /**
   * Abre WhatsApp con un mensaje predefinido.
   * @param {string} [message] - Mensaje personalizado
   */
  function openChat(message) {
    const phone = getPhone();
    const msg = message || getDefaultMessage();
    const encoded = encodeURIComponent(msg);
    const url = `https://wa.me/${phone}?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  /**
   * Envía el formulario de contacto por WhatsApp.
   */
  function sendForm() {
    const nameInput = document.getElementById('contact-name');
    const messageTextarea = document.getElementById('contact-message');

    const name = nameInput ? nameInput.value.trim() : '';
    const message = messageTextarea ? messageTextarea.value.trim() : '';

    let fullMessage = '';
    if (name) {
      fullMessage += `Hola, soy ${name}.`;
    }
    if (message) {
      fullMessage += ` ${message}`;
    }

    openChat(fullMessage || undefined);
  }

  /**
   * Actualiza el enlace de WhatsApp flotante con el número actual.
   */
  function updateWALink() {
    const waBtn = document.getElementById('whatsapp-float');
    if (waBtn) {
      const phone = getPhone();
      const msg = encodeURIComponent(getDefaultMessage());
      waBtn.href = `https://wa.me/${phone}?text=${msg}`;
    }
  }

  /**
   * Inicializa el módulo de WhatsApp.
   */
  function init() {
    // Botón flotante de WhatsApp
    const waBtn = document.getElementById('whatsapp-float');
    if (waBtn) {
      waBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openChat();
      });
    }

    // Botón de envío del formulario
    const formBtn = document.getElementById('contact-submit');
    if (formBtn) {
      formBtn.addEventListener('click', (e) => {
        e.preventDefault();
        sendForm();
      });
    }

    // Enter en el input de nombre
    const nameInput = document.getElementById('contact-name');
    const messageTextarea = document.getElementById('contact-message');
    if (nameInput) {
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          messageTextarea?.focus();
        }
      });
    }

    // Actualizar enlace con datos del CMS
    updateWALink();
  }

  // Exponer globalmente para acceso desde otros módulos
  window.WhatsApp = { openChat, sendForm, getPhone, updateWALink };

  return { init, openChat, sendForm, getPhone, updateWALink };
})();

// ============================================
// Módulo: Materiales (Catálogo dinámico con imágenes)
// ============================================
const Materials = (() => {
  /**
   * Catálogo por defecto de materiales.
   * @type {Array<{id: string, name: string, image: string, alt: string, price: number|null, isFlip?: boolean, offers?: Array<{condition: string, price: number}>}>}
   */
  const defaultCatalog = [
  {
    id: 'acero',
    name: 'Acero',
    image: 'assets/materiales/acero.jpeg',
    alt: 'Planchas y piezas de acero',
    price: 200,
    isFlip: true,
    offers: [
      {
        condition: '30 kilos o más',
        price: 250
      }
    ]
  },
  {
    id: 'aluminio',
    name: 'Aluminio',
    image: 'assets/materiales/aluminio.jpeg',
    alt: 'Perfiles y piezas de aluminio',
    price: 1200,
    isFlip: false,
    offers: []
  },
  {
    id: 'bateria',
    name: 'Batería',
    image: 'assets/materiales/bateria.jpeg',
    alt: 'Baterías en desuso',
    price: 350,
    isFlip: false,
    offers: []
  },
  {
    id: 'bateria-moto',
    name: 'Batería Moto',
    image: 'assets/materiales/bateria-moto.jpeg',
    alt: 'Baterías de moto en desuso',
    price: 300,
    isFlip: false,
    offers: []
  },
  {
    id: 'bocha-heladera',
    name: 'Bocha Heladera',
    image: 'assets/materiales/bocha-heladera.jpeg',
    alt: 'Bocha de heladera',
    price: 5000,
    isFlip: false,
    offers: []
  },
  {
    id: 'bronce',
    name: 'Bronce',
    image: 'assets/materiales/bronce.jpeg',
    alt: 'Piezas de bronce',
    price: 4500,
    isFlip: true,
    offers: [
      {
        condition: '30 kilo o más',
        price: 5000
      }
    ]
  },
  {
    id: 'cobre',
    name: 'Cobre',
    image: 'assets/materiales/cobre.jpeg',
    alt: 'Cables y piezas de cobre',
    price: 12500,
    isFlip: true,
    offers: [
      {
        condition: '50 kilo o más',
        price: 13000
      }
    ]
  },
  {
    id: 'plomo',
    name: 'Plomo',
    image: 'assets/materiales/plomo.jpeg',
    alt: 'Piezas y bloques de plomo',
    price: 600,
    isFlip: true,
    offers: [
      {
        condition: '30 kilo o más',
        price: 800
      }
    ]
  },
  {
    id: 'radiador',
    name: 'Radiador',
    image: 'assets/materiales/radiador.jpeg',
    alt: 'Radiadores en desuso',
    price: 3000,
    isFlip: false,
    offers: []
  },
  {
    id: 'calefon',
    name: 'Calefón',
    image: 'assets/materiales/calefon.jpeg',
    alt: 'Calefones en desuso',
    price: 3000,
    isFlip: false,
    offers: []
  }
];

  /**
   * Obtiene el catálogo desde AdminStore o usa el predeterminado.
   * @returns {Array}
   */
  function getCatalog() {
    if (typeof AdminStore !== 'undefined') {
      try {
        // Usar getDataSync (síncrono, usa caché o localStorage) o fallback a getData
        const getter = AdminStore.getDataSync || AdminStore.getData;
        const data = getter();
        // Si es una Promise (por si acaso), no podemos usarla síncronamente
        if (data && data.then) {
          // Es una Promise (getData async) — esperar no es posible aquí, usar fallback
          return defaultCatalog;
        }
        if (data.materials && data.materials.length > 0) {
          return data.materials;
        }
      } catch (e) { /* fallback */ }
    }
    return defaultCatalog;
  }

  /**
   * Obtiene la lista de precios desde AdminStore o usa la predeterminada.
   * @returns {Array}
   */
  function getPrices() {
    if (typeof AdminStore !== 'undefined') {
      try {
        // Usar getDataSync (síncrono, usa caché o localStorage) o fallback a getData
        const getter = AdminStore.getDataSync || AdminStore.getData;
        const data = getter();
        // Si es una Promise (por si acaso), no podemos usarla síncronamente
        if (data && data.then) {
          return defaultCatalog.map(m => ({ id: m.id, name: m.name.toUpperCase(), price: m.price }));
        }
        if (data.prices && data.prices.length > 0) {
          return data.prices;
        }
      } catch (e) { /* fallback */ }
    }
    // Precios por defecto basados en el catálogo original
    return defaultCatalog.map(m => ({ id: m.id, name: m.name.toUpperCase(), price: m.price }));
  }

  /**
   * Formatea un número como precio en pesos argentinos.
   * Ejemplo: 11000 → "$11.000"
   * @param {number} value
   * @returns {string}
   */
  function formatPrice(value) {
    if (value == null) return 'Consultar';
    return '$' + value.toLocaleString('es-AR');
  }

  /**
   * Genera el HTML de una tarjeta de material con imagen de fondo.
   * @param {Object} item
   * @param {number} index - Índice para animación escalonada
   * @returns {string}
   */
  function createCardHTML(item, index) {
    const delay = Math.min(index * 50, 400);
    const isFlip = item.isFlip === true;

    // Front: siempre imagen + overlay + contenido (título y precio)
    const frontHTML = `
      <div class="flip-card-front">
        <img
          src="${Utils.sanitize(item.image)}"
          alt="${Utils.sanitize(item.alt || item.name)}"
          class="material-card__image"
          loading="lazy"
          decoding="async"
          width="400"
          height="300"
        />
        <div class="material-card__overlay" aria-hidden="true"></div>
        <div class="material-card__content">
          <h3 class="material-card__title">${Utils.sanitize(item.name)}</h3>
          <span class="material-card__badge">${item.price != null ? formatPrice(item.price) : 'Consultar precio'}</span>
        </div>
      </div>
    `;

    // Back: ofertas en la cara trasera (si tiene)
    let backHTML = '';
    if (isFlip && item.offers && item.offers.length > 0) {
      const offer = item.offers[0];
      backHTML = `
        <div class="flip-card-back">
          <div class="flip-card-back__content">
            <span class="flip-card-back__text">${Utils.sanitize(offer.condition)}</span>
            <span class="flip-card-back__price">${formatPrice(offer.price)}</span>
          </div>
        </div>
      `;
    } else if (isFlip) {
      backHTML = `
        <div class="flip-card-back"></div>
      `;
    }

    return `
      <div class="material-card ${isFlip ? 'flip-card' : ''}" role="article" tabindex="0"
           aria-label="${Utils.sanitize(item.name)}"
           style="animation: cardFadeIn 0.5s ease ${delay}ms both;"
           data-material="${item.id}">
        <div class="flip-card-inner">
          ${frontHTML}
          ${backHTML}
        </div>
      </div>
    `;
  }

  /**
   * Renderiza el grid de materiales en el DOM.
   * @param {string} [containerId='materials-grid']
   */
  function render(containerId = 'materials-grid') {
    const container = document.getElementById(containerId);
    if (!container) return;

    const catalog = getCatalog();
    container.innerHTML = catalog.map((item, index) => createCardHTML(item, index)).join('');
  }

  /**
   * Renderiza la lista de precios en el DOM.
   */
  function renderPrices() {
    const priceList = document.querySelector('.price-list');
    if (!priceList) return;

    const prices = getPrices();
    priceList.innerHTML = prices.map(p => {
      const formattedPrice = p.price != null ? '$' + Number(p.price).toLocaleString('es-AR') : 'Consultar';
      return `
        <div class="price-row" role="row">
          <span class="price-material" role="cell">${Utils.sanitize(p.name)}</span>
          <span class="price-divider" aria-hidden="true"></span>
          <span class="price-value" role="cell">${formattedPrice}</span>
        </div>
      `;
    }).join('');
  }

  /**
   * Actualiza el hero con datos del CMS.
   */
  function updateHero() {
    if (typeof AdminStore !== 'undefined') {
      try {
        const getter = AdminStore.getDataSync || AdminStore.getData;
        const data = getter();
        if (data && data.then) return; // es Promise, ignorar
        if (data && data.hero) {
          const titleEl = document.querySelector('.hero-title');
          const subtitleEl = document.querySelector('.hero-subtitle');
          if (titleEl && data.hero.title) {
            titleEl.innerHTML = data.hero.title.replace(/\n/g, '<br />');
          }
          if (subtitleEl && data.hero.subtitle) {
            subtitleEl.textContent = data.hero.subtitle;
          }
        }
      } catch (e) { /* fallback */ }
    }
  }

  /**
   * Actualiza el footer con datos del CMS.
   */
  function updateFooter() {
    if (typeof AdminStore !== 'undefined') {
      try {
        const getter = AdminStore.getDataSync || AdminStore.getData;
        const data = getter();
        if (data && data.then) return; // es Promise, ignorar
        if (data.site && data.site.footerBrand) {
          const brandEls = document.querySelectorAll('.footer-brand');
          brandEls.forEach(el => { el.textContent = data.site.footerBrand; });
        }
        if (data.contact) {
          const addressEl = document.querySelector('.location-address');
          if (addressEl && data.contact.address) {
            addressEl.textContent = data.contact.address;
          }
          // Footer CTA
          const ctaEl = document.querySelector('.footer-cta-line');
          if (ctaEl && data.contact.ctaText) {
            ctaEl.textContent = data.contact.ctaText;
          }
          // Footer WA number
          const waNumEl = document.querySelector('.footer-wa-number');
          if (waNumEl) {
            const waNum = data.contact.ctaWhatsApp || data.contact.phone;
            waNumEl.textContent = waNum.replace(/^54/, '');
          }
          // Footer WA link
          const waLink = document.querySelector('.footer-wa-link');
          if (waLink) {
            const waNum = data.contact.ctaWhatsApp || data.contact.phone;
            waLink.href = `https://wa.me/${waNum}`;
          }
        }
        // Site title
        if (data.site && data.site.title) {
          document.title = data.site.title;
        }
        // Meta description
        if (data.site && data.site.description) {
          const metaDesc = document.querySelector('meta[name="description"]');
          if (metaDesc) metaDesc.content = data.site.description;
        }
      } catch (e) { /* fallback */ }
    }
  }

  /**
   * Renderiza todos los componentes del sitio (materiales, precios, hero, footer).
   */
  function renderAll() {
    render();
    renderPrices();
    updateHero();
    updateFooter();
    if (typeof WhatsApp !== 'undefined' && WhatsApp.updateWALink) {
      WhatsApp.updateWALink();
    }
  }

  /**
   * Inicializa el módulo de materiales.
   */
  function init() {
    renderAll();
  }

  return { init, render, renderAll, renderPrices, getCatalog, getPrices, updateHero, updateFooter };
})();

// ============================================
// Módulo: Animaciones (Intersection Observer)
// ============================================
const Animations = (() => {
  /**
   * Observa elementos y añade clase cuando entran en viewport.
   * @param {string} selector - Selector CSS de elementos a observar
   * @param {string} visibleClass - Clase a añadir cuando es visible
   * @param {Object} [options] - Opciones de IntersectionObserver
   */
  function observeElements(selector, visibleClass = 'is-visible', options = {}) {
    const elements = document.querySelectorAll(selector);
    if (!elements.length) return;

    const defaultOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px',
      ...options,
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add(visibleClass);
          observer.unobserve(entry.target);
        }
      });
    }, defaultOptions);

    elements.forEach((el) => observer.observe(el));
  }

  function init() {
    // Animar secciones al hacer scroll
    observeElements('section', 'animate-fade-in');
  }

  return { init };
})();

// ============================================
// Módulo: Orientación y Responsive
// ============================================
const ResponsiveManager = (() => {
  /**
   * Ajusta clases del grid de materiales según orientación.
   */
  function adjustGridForOrientation() {
    const grid = document.getElementById('materials-grid');
    if (!grid) return;

    const isLandscape = window.matchMedia('(orientation: landscape)').matches;
    const width = window.innerWidth;

    // En móvil (< 768px), si está en landscape forzar 3 columnas
    if (width < 768) {
      if (isLandscape) {
        grid.style.gridTemplateColumns = 'repeat(3, minmax(0, 1fr))';
      } else {
        grid.style.gridTemplateColumns = '';
      }
    } else {
      grid.style.gridTemplateColumns = '';
    }
  }

  /**
   * Inicializa el módulo responsive.
   */
  function init() {
    // Escuchar cambios de orientación
    window.matchMedia('(orientation: landscape)').addEventListener('change', Utils.debounce(adjustGridForOrientation, 200));
    window.matchMedia('(orientation: portrait)').addEventListener('change', Utils.debounce(adjustGridForOrientation, 200));

    // Ajustar al cargar
    adjustGridForOrientation();

    // Re-ajustar en resize (tabletas que cambian tamaño de viewport)
    window.addEventListener('resize', Utils.debounce(adjustGridForOrientation, 250), { passive: true });
  }

  return { init, adjustGridForOrientation };
})();

// ============================================
// Módulo: Manejo de Errores Global
// ============================================
const ErrorHandler = (() => {
  function init() {
    window.addEventListener('error', (event) => {
      console.error('[SASINKA] Error capturado:', event.error || event.message);
      // Aquí se podría enviar a un servicio de logging
    });

    window.addEventListener('unhandledrejection', (event) => {
      console.error('[SASINKA] Promesa rechazada:', event.reason);
    });
  }

  return { init };
})();

// ============================================
// Módulo: Sincronización con Admin CMS
// Escucha cambios del CMS y re-renderiza el sitio
// ============================================
const CMSListener = (() => {
  /**
   * Re-renderiza todo el sitio cuando el CMS guarda cambios
   * @param {CustomEvent} e - evento con detail = datos del CMS
   */
  function onDataChanged(e) {
    try {
      // Re-renderizar materiales y precios
      Materials.renderAll();
      console.log('[CMSListener] Sitio actualizado desde el CMS.');
    } catch (error) {
      console.error('[CMSListener] Error al actualizar el sitio:', error);
    }
  }

  function init() {
    window.addEventListener('admin-data-changed', onDataChanged);
    // También escuchar el evento que dispara AdminCMS.applyChanges()
    console.log('[CMSListener] Escuchando cambios del CMS...');
  }

  return { init };
})();

// ============================================
// Inicialización principal
// ============================================
(function init() {
  try {
    // 1. Inicializar módulos que NO dependen de datos (inmediatos)
    ErrorHandler.init();
    ThemeManager.init();
    Navigation.init();
    HamburgerMenu.init();
    Animations.init();
    ResponsiveManager.init();
    CMSListener.init();

    // 2. WhatsApp: configurar event listeners (el update de links se hace después)
    WhatsApp.init();

    // 3. Esperar a que AdminStore tenga datos (desde Supabase o localStorage)
    const waitForData = new Promise((resolve) => {
      // Si AdminStore ya tiene caché, renderizar inmediatamente
      try {
        if (typeof AdminStore !== 'undefined') {
          const cached = AdminStore.getDataSync();
          if (cached && cached.prices && cached.prices.length > 0) {
            resolve();
            return;
          }
        }
      } catch (_) { /* ignorar */ }

      // Esperar el evento 'admin-store-ready' que dispara admin.js
      window.addEventListener('admin-store-ready', () => resolve(), { once: true });

      // Timeout de seguridad: renderizar igual después de 6s
      setTimeout(() => resolve(), 6000);
    });

    // 4. Cuando los datos estén listos, renderizar componentes visuales
    waitForData.then(() => {
      try {
        Materials.renderAll();
        // WhatsApp ya tiene los event listeners, solo actualizar links
        if (typeof WhatsApp !== 'undefined' && WhatsApp.updateWALink) {
          WhatsApp.updateWALink();
        }
        console.log('[SASINKA] Datos cargados y sitio renderizado.');
      } catch (error) {
        console.error('[SASINKA] Error al renderizar datos:', error);
      }
    });

    console.log('[SASINKA] Aplicación inicializada correctamente.');
  } catch (error) {
    console.error('[SASINKA] Error durante la inicialización:', error);
  }
})();
