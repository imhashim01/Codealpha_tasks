// Belmore — homepage logic

function skeletonCards(count = 4) {
  return Array.from({ length: count }).map(() => `
    <div class="card skeleton-card">
      <div class="card-media skeleton skeleton-media"></div>
      <div class="card-body">
        <div class="skeleton skeleton-line tiny"></div>
        <div class="skeleton skeleton-line" style="height:18px; margin-top:6px;"></div>
        <div class="skeleton skeleton-line short"></div>
      </div>
    </div>
  `).join('');
}

// Deterministic demo rating derived from product id, since the schema has
// no reviews table — clearly presentational, not a live review count.
function demoRating(id) {
  const stars = 4 + (Number(id) % 10 >= 7 ? 1 : 0.5 * (Number(id) % 2));
  const rounded = Math.min(5, Math.round(stars * 2) / 2);
  const count = 18 + ((Number(id) * 37) % 140);
  return { stars: rounded, count };
}

function starString(stars) {
  const full = Math.floor(stars);
  const half = stars - full >= 0.5;
  return '★'.repeat(full) + (half ? '⯪' : '') + '☆'.repeat(5 - full - (half ? 1 : 0));
}

function productCard(p, isNew = false) {
  const compare = p.compare_at_cents
    ? `<span class="price-compare">${formatPrice(p.compare_at_cents)}</span>`
    : '';
  const { stars, count } = demoRating(p.id);
  const lowStock = p.stock > 0 && p.stock <= 5;
  const wished = Wishlist.has(p.id);

  const badges = [];
  if (isNew) badges.push('<span class="badge badge-new">New</span>');
  if (p.compare_at_cents) badges.push('<span class="badge badge-sale">Sale</span>');
  if (lowStock) badges.push('<span class="badge badge-low">Only ' + p.stock + ' left</span>');

  return `
    <div class="card reveal">
      <div class="card-media">
        <a href="/product.html?slug=${p.slug}">
          <img src="${p.image}" alt="${p.name}" loading="lazy" />
        </a>
        ${badges.length ? `<div class="badge-row">${badges.join('')}</div>` : ''}
        <button class="wishlist-btn ${wished ? 'active' : ''}" data-wish="${p.id}" aria-label="Toggle wishlist">
          <svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>
        </button>
        <button class="card-quickview" data-quickview="${p.id}">Quick View</button>
      </div>
      <div class="card-body">
        <div class="card-cat">${p.category_name || ''}</div>
        <h3 class="card-name"><a href="/product.html?slug=${p.slug}">${p.name}</a></h3>
        <div class="rating-row">
          <span class="rating-stars">${starString(stars)}</span>
          <span class="rating-count">(${count})</span>
        </div>
        <p class="card-desc">${p.short_desc}</p>
        <div class="card-footer">
          <div>${compare}<span class="price">${formatPrice(p.price_cents)}</span></div>
          <button class="card-add" data-add="${p.id}">Add</button>
        </div>
      </div>
    </div>
  `;
}

let productCache = {};

function cacheProducts(products) {
  products.forEach((p) => { productCache[p.id] = p; });
}

async function handleAddToCart(e) {
  const btn = e.target.closest('[data-add]');
  if (!btn) return;
  if (!Auth.isLoggedIn()) {
    window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    return;
  }
  const productId = btn.dataset.add;
  btn.disabled = true;
  btn.classList.add('is-loading');
  try {
    await Api.addToCart(productId, 1);
    showToast('Added to cart.');
    refreshCartCount();
    bumpCartCount();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.classList.remove('is-loading');
  }
}

function handleWishlistToggle(e) {
  const btn = e.target.closest('[data-wish]');
  if (!btn) return;
  const active = Wishlist.toggle(btn.dataset.wish);
  btn.classList.toggle('active', active);
  showToast(active ? 'Saved to wishlist.' : 'Removed from wishlist.');
}

function handleQuickView(e) {
  const btn = e.target.closest('[data-quickview]');
  if (!btn) return;
  const p = productCache[btn.dataset.quickview];
  if (p) openQuickView(p);
}

async function loadFeatured() {
  const grid = document.getElementById('featuredGrid');
  grid.innerHTML = skeletonCards(4);
  try {
    const { products } = await Api.getProducts({ featured: 1 });
    cacheProducts(products);
    grid.innerHTML = products.map((p) => productCard(p)).join('') || '<div class="center-msg">No featured pieces right now.</div>';
    refreshReveal(grid);
    initMagneticButtons(grid);
  } catch (err) {
    grid.innerHTML = `<div class="center-msg">${err.message}</div>`;
  }
}

async function loadCategories(activeSlug) {
  const strip = document.getElementById('catStrip');
  try {
    const { categories } = await Api.getCategories();
    const all = { slug: '', name: 'All Pieces' };
    strip.innerHTML = [all, ...categories].map((c) => `
      <a class="cat-pill ${c.slug === activeSlug ? 'active' : ''}" href="${c.slug ? `/index.html?category=${c.slug}` : '/index.html'}#catalog">${c.name}</a>
    `).join('');
  } catch (err) {
    strip.innerHTML = '';
  }
}

async function loadCatalog(category, query) {
  const grid = document.getElementById('catalogGrid');
  grid.innerHTML = skeletonCards(8);
  try {
    const { products } = await Api.getProducts(category ? { category } : {});
    cacheProducts(products);
    const filtered = query
      ? products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()) || (p.short_desc || '').toLowerCase().includes(query.toLowerCase()))
      : products;
    grid.innerHTML = filtered.map((p, i) => productCard(p, i < 2)).join('') || '<div class="center-msg">No pieces found. Try a different search or category.</div>';
    refreshReveal(grid);
    initMagneticButtons(grid);
  } catch (err) {
    grid.innerHTML = `<div class="center-msg">${err.message}</div>`;
  }
}

function initFaqAccordion() {
  document.querySelectorAll('.faq-q').forEach((q) => {
    q.addEventListener('click', () => {
      const item = q.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      item.parentElement.querySelectorAll('.faq-item').forEach((i) => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });
}

function initNewsletterForm() {
  const form = document.getElementById('newsletterForm');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = form.querySelector('button');
    const original = btn.textContent;
    btn.classList.add('is-loading');
    setTimeout(() => {
      btn.classList.remove('is-loading');
      btn.textContent = 'Subscribed ✓';
      showToast('Welcome to the House of Belmore.');
      setTimeout(() => { btn.textContent = original; form.reset(); }, 2200);
    }, 700);
  });
}

(function init() {
  renderHeader('shop');
  renderFooter();
  initQuickViewModal();

  const params = new URLSearchParams(window.location.search);
  const category = params.get('category') || '';
  const query = params.get('q') || '';

  loadFeatured();
  loadCategories(category);
  loadCatalog(category, query);

  initBackgroundVideo('heroVideo');
  initBackgroundVideo('filmVideo');
  initHeroEntrance();
  initFaqAccordion();
  initNewsletterForm();

  document.body.addEventListener('click', handleAddToCart);
  document.body.addEventListener('click', handleWishlistToggle);
  document.body.addEventListener('click', handleQuickView);
})();
