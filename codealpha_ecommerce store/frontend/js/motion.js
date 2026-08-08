// Belmore — motion layer (GSAP-powered)
// Handles: progressive video backgrounds, scroll-triggered reveals, a glass
// header on scroll, magnetic button hover, a custom cursor, the quick-view
// modal, and small confirmation micro-interactions. Everything here degrades
// gracefully: if GSAP fails to load, or the user prefers reduced motion,
// content is simply visible with no animation rather than stuck hidden.

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGSAP = typeof gsap !== 'undefined';

if (hasGSAP && typeof ScrollTrigger !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

// ---------- Progressive background video ----------
function initBackgroundVideo(videoId) {
  const video = document.getElementById(videoId);
  if (!video || prefersReducedMotion) return;

  const source = video.querySelector('source[data-src]');
  if (!source) return;
  const url = source.dataset.src;

  fetch(url, { method: 'HEAD' })
    .then((res) => {
      if (!res.ok) return;
      source.src = url;
      video.load();
      video.play()
        .then(() => video.classList.add('playing'))
        .catch(() => { /* autoplay blocked — silently keep the image */ });
    })
    .catch(() => { /* no video file present yet — keep the image */ });
}

// ---------- Scroll reveal (GSAP if available, IntersectionObserver fallback) ----------
let revealObserver = null;

function getRevealObserver() {
  if (revealObserver) return revealObserver;
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  return revealObserver;
}

function refreshReveal(root = document) {
  const elements = root.querySelectorAll('.reveal:not([data-revealed])');
  if (elements.length === 0) return;

  if (prefersReducedMotion) {
    elements.forEach((el) => el.classList.add('visible'));
    return;
  }

  if (hasGSAP && typeof ScrollTrigger !== 'undefined') {
    elements.forEach((el, i) => {
      el.dataset.revealed = 'true';
      gsap.fromTo(
        el,
        { opacity: 0, y: 32 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: 'power3.out',
          delay: (i % 4) * 0.08,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          onStart: () => el.classList.add('visible'),
        }
      );
    });
    return;
  }

  // Fallback: plain CSS transition via IntersectionObserver
  const observer = getRevealObserver();
  elements.forEach((el) => {
    el.dataset.revealed = 'true';
    observer.observe(el);
  });
}

// ---------- Glass header on scroll ----------
function initGlassHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  if (document.body.classList.contains('no-hero')) return; // always-solid, set in chrome.js
  const onScroll = () => {
    header.classList.toggle('is-glass', window.scrollY > 80);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

// ---------- Magnetic buttons ----------
function initMagneticButtons(root = document) {
  if (prefersReducedMotion || !hasGSAP) return;
  if (window.matchMedia('(pointer: coarse)').matches) return;

  root.querySelectorAll('.btn-primary:not([data-magnetic]), .card-add:not([data-magnetic])').forEach((btn) => {
    btn.dataset.magnetic = 'true';
    const strength = 0.26;
    const onMove = (e) => {
      const rect = btn.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) * strength;
      const y = (e.clientY - rect.top - rect.height / 2) * strength;
      gsap.to(btn, { x, y, duration: 0.35, ease: 'power2.out' });
    };
    const onLeave = () => gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
    btn.addEventListener('mousemove', onMove);
    btn.addEventListener('mouseleave', onLeave);
  });
}

// ---------- Custom cursor (desktop, decorative) ----------
function initCustomCursor() {
  if (prefersReducedMotion || window.matchMedia('(pointer: coarse)').matches) return;
  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  document.body.appendChild(dot);

  let x = 0, y = 0, shown = false;
  window.addEventListener('mousemove', (e) => {
    x = e.clientX; y = e.clientY;
    if (!shown) { dot.classList.add('active'); shown = true; }
    dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  });
  document.addEventListener('mouseleave', () => dot.classList.remove('active'));

  const hoverTargets = 'a, button, .card, input, .cat-pill';
  document.body.addEventListener('mouseover', (e) => {
    if (e.target.closest(hoverTargets)) dot.classList.add('hovering');
  });
  document.body.addEventListener('mouseout', (e) => {
    if (e.target.closest(hoverTargets)) dot.classList.remove('hovering');
  });
}

// ---------- Cart bump micro-interaction ----------
function bumpCartCount() {
  const el = document.getElementById('cartCount');
  if (!el) return;
  if (prefersReducedMotion || !hasGSAP) return;
  gsap.fromTo(el, { scale: 1.6 }, { scale: 1, duration: 0.45, ease: 'back.out(3)' });
}

// ---------- Hero entrance (staggered, cinematic) ----------
function initHeroEntrance() {
  const hero = document.getElementById('mainHero');
  if (!hero || prefersReducedMotion || !hasGSAP) return;

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.fromTo(hero.querySelector('.eyebrow'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7 })
    .fromTo(hero.querySelector('h1'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1 }, '-=0.45')
    .fromTo(hero.querySelector('p'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8 }, '-=0.6')
    .fromTo(hero.querySelectorAll('.hero-content .btn'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.12 }, '-=0.45')
    .fromTo(hero.querySelector('.hero-statement'), { opacity: 0 }, { opacity: 1, duration: 0.8 }, '-=0.3');

  const bg = hero.querySelector('.hero-bg');
  if (bg && typeof ScrollTrigger !== 'undefined') {
    gsap.to(bg, {
      yPercent: 10,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
  }
}

// ---------- Quick View modal ----------
function initQuickViewModal() {
  const overlay = document.createElement('div');
  overlay.className = 'qv-overlay';
  overlay.id = 'qvOverlay';
  overlay.innerHTML = `<div class="qv-modal" id="qvModal"></div>`;
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeQuickView();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeQuickView();
  });
}

function closeQuickView() {
  const overlay = document.getElementById('qvOverlay');
  if (overlay) overlay.classList.remove('open');
}

function openQuickView(p) {
  const overlay = document.getElementById('qvOverlay');
  const modal = document.getElementById('qvModal');
  if (!overlay || !modal) return;
  const wished = typeof Wishlist !== 'undefined' && Wishlist.has(p.id);
  modal.innerHTML = `
    <button class="qv-close" id="qvClose" aria-label="Close">✕</button>
    <img src="${p.image}" alt="${p.name}" />
    <div class="qv-body">
      <div class="pd-cat">${p.category_name || ''} · ${p.sku}</div>
      <h2 class="pd-name" style="font-size: 1.8rem;">${p.name}</h2>
      <div class="pd-price" style="font-size: 1.2rem;">
        ${p.compare_at_cents ? `<span class="price-compare">${formatPrice(p.compare_at_cents)}</span>` : ''}
        ${formatPrice(p.price_cents)}
      </div>
      <p class="pd-desc" style="font-size: 0.92rem; margin: 16px 0 24px;">${p.short_desc}</p>
      <div style="display:flex; gap:12px;">
        <button class="btn btn-primary" data-add="${p.id}" id="qvAddBtn">Add to Cart</button>
        <a href="/product.html?slug=${p.slug}" class="btn">View Full Details</a>
      </div>
    </div>
  `;
  document.getElementById('qvClose').addEventListener('click', closeQuickView);
  overlay.classList.add('open');
}

document.addEventListener('DOMContentLoaded', () => {
  refreshReveal();
  initGlassHeader();
  initMagneticButtons();
  initCustomCursor();
});
