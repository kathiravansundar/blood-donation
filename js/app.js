/* ============================================================
   app.js – code shared by every page
   (icons, theme switch, header, scroll effects, toasts,
    login guard, tabs, small helpers)
   ============================================================ */

const App = (() => {
  /* ---------- Icons: write <i data-icon="drop"></i> in HTML ---------- */
  const ICONS = {
    drop: '<path d="M12 2.7s-6 6.6-6 11.1a6 6 0 0 0 12 0C18 9.3 12 2.7 12 2.7Z"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    hospital: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4M12 8v4M10 10h4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    map: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  };
  function icon(name) {
    return `<span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg></span>`;
  }
  function drawIcons(root = document) {
    root.querySelectorAll('i[data-icon]').forEach((el) => { el.outerHTML = icon(el.dataset.icon); });
  }

  /* ---------- Safe text: ALWAYS use esc() when putting user data into HTML ---------- */
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- Dates ---------- */
  function niceDate(ymd) {
    if (!ymd) return '–';
    return new Date(ymd + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function initials(name) {
    return String(name || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  }
  const statusBadge = (s) => `<span class="status status-${esc(String(s).toLowerCase())}">${esc(s)}</span>`;
  const bloodBadge = (g) => `<span class="blood">${esc(g)}</span>`;

  /* ---------- Theme (dark / light) ---------- */
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('lifeline-theme', theme);
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => { b.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon'); });
  }

  /* ---------- Toast messages ---------- */
  function toast(message, type = 'success') {
    let area = document.querySelector('.toast-area');
    if (!area) { area = document.createElement('div'); area.className = 'toast-area'; document.body.appendChild(area); }
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `${icon(type === 'error' ? 'x' : 'check')}<span>${esc(message)}</span>`;
    area.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
  }

  /* ---------- Login guard for dashboard pages ---------- */
  const HOME_OF = { donor: 'donor.html', org: 'organization.html', admin: 'admin.html' };
  async function requireRole(role) {
    const user = await DB.me();
    if (!user || user.role !== role) {
      location.replace('login.html?role=' + role);
      return new Promise(() => {}); // never finishes, so the page code stops here while the browser leaves
    }
    return user;
  }
  async function logout() {
    await DB.logout();
    location.href = 'login.html?loggedout=1';
  }

  /* ---------- Header: login / dashboard links ---------- */
  async function fillNavAuth() {
    const box = document.getElementById('navAuth');
    if (!box) return;
    const user = await DB.me();
    if (user) {
      box.innerHTML = `
        <a class="nav-plain hide-sm" href="${HOME_OF[user.role]}">${icon('grid')} Dashboard</a>
        <button class="nav-plain hide-sm" type="button" data-logout>${icon('logout')} Logout</button>`;
    } else {
      box.innerHTML = `
        <a class="nav-plain hide-sm" href="login.html">Login</a>
        <a class="btn btn-white" href="register.html">Become a donor</a>`;
    }
    const mobile = document.getElementById('mobileAuth');
    if (mobile) {
      mobile.innerHTML = user
        ? `<a href="${HOME_OF[user.role]}">Dashboard</a><a href="#" data-logout>Logout</a>`
        : `<a href="login.html">Login</a><a href="register.html">Sign up</a>`;
    }
  }

  /* ---------- Tabs: <div class="tabs"><button data-tab="x"> + <section data-panel="x"> ---------- */
  function setupTabs(onChange) {
    const buttons = document.querySelectorAll('.tabs [data-tab]');
    const show = (name) => {
      buttons.forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
      document.querySelectorAll('[data-panel]').forEach((p) => p.classList.toggle('hidden', p.dataset.panel !== name));
      history.replaceState(null, '', '#' + name);
      if (onChange) onChange(name);
    };
    buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));
    const fromUrl = location.hash.slice(1);
    show([...buttons].some((b) => b.dataset.tab === fromUrl) ? fromUrl : buttons[0]?.dataset.tab);
    return show;
  }

  /* ---------- Change-password form (used on donor and organization pages) ---------- */
  function setupPasswordForm(form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = Validate.form(form, {
        oldPassword: [Validate.required],
        newPassword: [Validate.required, Validate.password],
        confirmPassword: [Validate.required, Validate.sameAs('newPassword')],
      });
      if (!v) return;
      try {
        await DB.changePassword(v.oldPassword, v.newPassword);
        form.reset();
        toast('Password changed.');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  /* ---------- Fill a <select> with options ---------- */
  function fillSelect(select, items, placeholder = 'Choose…') {
    select.innerHTML = `<option value="">${esc(placeholder)}</option>` +
      items.map((it) => (typeof it === 'string'
        ? `<option>${esc(it)}</option>`
        : `<option value="${esc(it.value)}">${esc(it.label)}</option>`)).join('');
  }

  /* ---------- Scroll effects ---------- */
  function setupEffects() {
    const nav = document.querySelector('.navbar');
    const bar = document.querySelector('.scroll-progress');
    const onScroll = () => {
      if (nav) nav.classList.toggle('scrolled', scrollY > 10);
      if (bar) {
        const max = document.documentElement.scrollHeight - innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Fade elements in when they scroll into view. data-delay="200" waits 200 ms.
    const items = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.style.animationDelay = (e.target.dataset.delay || 0) + 'ms';
          e.target.classList.add('in-view');
          io.unobserve(e.target);
        });
      }, { threshold: 0.12 });
      items.forEach((el) => io.observe(el));
    } else {
      items.forEach((el) => el.classList.add('in-view'));
    }

    // Count numbers up: <strong data-count="120">0</strong>
    const counters = document.querySelectorAll('[data-count]');
    const countIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        countIo.unobserve(e.target);
        const end = Number(e.target.dataset.count);
        const suffix = e.target.dataset.suffix || '';
        const start = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - start) / 1400);
          e.target.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString('en-IN') + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    });
    counters.forEach((el) => countIo.observe(el));
  }

  /* ---------- Words that light up one by one while scrolling ----------
     <p class="statement" data-scroll-words>Some text <span class="hot">red part</span></p> */
  function setupScrollWords() {
    const blocks = document.querySelectorAll('[data-scroll-words]');
    if (!blocks.length) return;
    blocks.forEach((block) => {
      // Wrap every word in <span class="word"> (keeps the red .hot spans)
      const wrap = (node) => {
        [...node.childNodes].forEach((child) => {
          if (child.nodeType === Node.TEXT_NODE) {
            const frag = document.createDocumentFragment();
            child.textContent.split(/(\s+)/).forEach((part) => {
              if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
              const w = document.createElement('span');
              w.className = 'word';
              w.textContent = part;
              frag.appendChild(w);
            });
            child.replaceWith(frag);
          } else {
            wrap(child);
          }
        });
      };
      wrap(block);
    });
    const update = () => {
      blocks.forEach((block) => {
        const r = block.getBoundingClientRect();
        // 0 when the block enters at the bottom, 1 when it reaches the upper third
        const progress = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.75)));
        const words = block.querySelectorAll('.word');
        words.forEach((w, i) => {
          const local = progress * words.length * 1.15 - i;
          w.style.opacity = Math.min(1, Math.max(0.14, local));
        });
      });
    };
    addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------- Things every page needs ---------- */
  function init() {
    drawIcons();
    setTheme(localStorage.getItem('lifeline-theme') || 'dark');
    setupEffects();
    fillNavAuth();

    document.addEventListener('click', (e) => {
      // Theme button
      if (e.target.closest('[data-theme-toggle]')) {
        setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
      }
      // Logout button / link
      if (e.target.closest('[data-logout]')) {
        e.preventDefault();
        logout();
      }
      // Phone menu
      if (e.target.closest('.menu-toggle')) {
        document.querySelector('.navbar').classList.toggle('open');
      }
      // Ripple on buttons
      const btn = e.target.closest('.btn');
      if (btn) {
        const r = btn.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'btn-ripple';
        ripple.style.left = e.clientX - r.left + 'px';
        ripple.style.top = e.clientY - r.top + 'px';
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 700);
      }
    });

    const canHover = matchMedia('(hover: hover)').matches; // no tilt on touch screens

    document.addEventListener('pointermove', (e) => {
      // Red light follows the mouse inside cards
      const card = e.target.closest('.card');
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--sx', e.clientX - r.left + 'px');
        card.style.setProperty('--sy', e.clientY - r.top + 'px');
      }
      if (!canHover) return;

      // 3D buttons lean towards the mouse
      const btn = e.target.closest('.btn');
      if (btn) {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;   // −0.5 … 0.5
        const y = (e.clientY - r.top) / r.height - 0.5;
        btn.style.setProperty('--rx', `${-y * 18}deg`);
        btn.style.setProperty('--ry', `${x * 14}deg`);
      }

      // Cards with class="tilt" lean in 3D
      const tiltCard = e.target.closest('.tilt');
      if (tiltCard) {
        const r = tiltCard.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        tiltCard.style.transform = `perspective(900px) rotateX(${-y * 8}deg) rotateY(${x * 10}deg) translateY(-4px)`;
      }
    }, { passive: true });

    // Put buttons and cards back when the mouse leaves them
    document.addEventListener('pointerout', (e) => {
      const btn = e.target.closest('.btn');
      if (btn && !btn.contains(e.relatedTarget)) { btn.style.removeProperty('--rx'); btn.style.removeProperty('--ry'); }
      const tiltCard = e.target.closest('.tilt');
      if (tiltCard && !tiltCard.contains(e.relatedTarget)) tiltCard.style.transform = '';
    });

    setupScrollWords();

    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { icon, drawIcons, esc, niceDate, initials, statusBadge, bloodBadge, toast, requireRole, logout, setupTabs, setupPasswordForm, fillSelect, HOME_OF };
})();
