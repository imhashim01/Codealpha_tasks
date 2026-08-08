// Belmore — product detail page

let currentProduct = null;
let currentQty = 1;
let recentlyViewed = [];

const RECENTLY_VIEWED_KEY = 'belmore_recently_viewed';

function loadRecentlyViewed() {
  try { return JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY)) || []; } catch (e) { return []; }
}
function pushRecentlyViewed(p) {
  let list = loadRecentlyViewed().filter((x) => x.slug !== p.slug);
  list.unshift({ slug: p.slug, name: p.name, image: p.image, price_cents: p.price_cents, id: p.id, category_name: p.category_name });
  list = list.slice(0, 8);
  localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(list));
}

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

const DEMO_REVIEWS = [
  { name: 'Marcus T.', days: 12, body: 'Exactly as described — the finishing is a step above anything I\u2019ve bought at this price before. Shipping was fast and the packaging alone felt premium.' },
  { name: 'Elena V.', days: 34, body: 'This is my second piece from Belmore. The attention to detail is obvious the moment you open the box. Will be back for more.' },
  { name: 'Robert K.', days: 58, body: 'Bought this as a gift and ended up wanting one for myself. The materials feel genuinely built to last, not just marketed that way.' },
];

function specRows(p) {
  return `
    <dl class="spec-sheet">
      <div class="spec-row"><dt>SKU</dt><dd>${p.sku}</dd></div>
      <div class="spec-row"><dt>Material</dt><dd>${p.material || '—'}</dd></div>
      <div class="spec-row"><dt>Origin</dt><dd>${p.origin || '—'}</dd></div>
      <div class="spec-row"><dt>Category</dt><dd>${p.category_name || '—'}</dd></div>
    </dl>
  `;
}

function tabsMarkup(p) {
  return `
    <div class="pd-tabs" role="tablist">
      <button class="pd-tab active" data-tab="description" role="tab">Description</button>
      <button class="pd-tab" data-tab="specs" role="tab">Specifications</button>
      <button class="pd-tab" data-tab="shipping" role="tab">Shipping &amp; Warranty</button>
      <button class="pd-tab" data-tab="reviews" role="tab">Reviews</button>
    </div>
    <div class="pd-tab-panel active" data-panel="description">
      <p>${p.full_desc || p.short_desc}</p>
      <ul class="pd-feature-list">
        <li>Full-grain / precision materials, graded and finished by hand</li>
        <li>Signed by the maker who completed the piece</li>
        <li>Covered by Belmore's lifetime repair promise</li>
      </ul>
    </div>
    <div class="pd-tab-panel" data-panel="specs">
      ${specRows(p)}
    </div>
    <div class="pd-tab-panel" data-panel="shipping">
      <p>Ships within 2 business days, fully insured with signature required. Domestic delivery in 5–7 days; international in 8–14 days.</p>
      <p>Every piece is covered by Belmore's lifetime repair promise — stitching, hardware, and soles repaired free of charge for as long as you own it. Unused pieces may be returned within 30 days for a full refund.</p>
    </div>
    <div class="pd-tab-panel" data-panel="reviews">
      ${reviewsMarkup(p)}
    </div>
  `;
}

function reviewsMarkup(p) {
  const { stars, count } = demoRating(p.id);
  return `
    <div class="rating-row" style="margin-bottom: 24px;">
      <span class="rating-stars" style="font-size:1.1rem;">${starString(stars)}</span>
      <span class="rating-count">${stars.toFixed(1)} out of 5 · ${count} reviews</span>
    </div>
    ${DEMO_REVIEWS.map((r) => `
      <div class="review-card">
        <div class="review-head">
          <span class="review-name">${r.name}<span class="review-verified">Verified Buyer</span></span>
          <span class="review-date">${r.days} days ago</span>
        </div>
        <div class="review-body">${r.body}</div>
      </div>
    `).join('')}
  `;
}

function initTabs(root) {
  const tabs = root.querySelectorAll('.pd-tab');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      root.querySelectorAll('.pd-tab-panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      root.querySelector(`[data-panel="${tab.dataset.tab}"]`).classList.add('active');
    });
  });
}

function railCard(p) {
  const wished = typeof Wishlist !== 'undefined' && Wishlist.has(p.id);
  return `
    <div class="card reveal">
      <div class="card-media">
        <a href="/product.html?slug=${p.slug}"><img src="${p.image}" alt="${p.name}" loading="lazy" /></a>
        <button class="wishlist-btn ${wished ? 'active' : ''}" data-wish="${p.id}" aria-label="Toggle wishlist">
          <svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>
        </button>
      </div>
      <div class="card-body">
        <div class="card-cat">${p.category_name || ''}</div>
        <h3 class="card-name"><a href="/product.html?slug=${p.slug}">${p.name}</a></h3>
        <div class="card-footer">
          <span class="price">${formatPrice(p.price_cents)}</span>
          <button class="card-add" data-add="${p.id}">Add</button>
        </div>
      </div>
    </div>
  `;
}

async function renderRelated(p) {
  const wrap = document.getElementById('relatedRail');
  if (!wrap) return;
  try {
    const { products } = await Api.getProducts(p.category_name ? {} : {});
    const related = products.filter((x) => x.id !== p.id).slice(0, 6);
    wrap.innerHTML = related.map(railCard).join('');
    refreshReveal(wrap);
  } catch (e) { /* ignore */ }
}

function renderRecentlyViewed() {
  const section = document.getElementById('recentlyViewedSection');
  const wrap = document.getElementById('recentRail');
  if (!wrap || !section) return;
  const list = loadRecentlyViewed().filter((x) => !currentProduct || x.slug !== currentProduct.slug);
  if (list.length === 0) { section.style.display = 'none'; return; }
  wrap.innerHTML = list.map((p) => railCard(p)).join('');
  refreshReveal(wrap);
}

function renderProduct(p) {
  const gallery = (p.gallery || p.image).split(',').filter(Boolean);
  const lowStock = p.stock > 0 && p.stock <= 5;
  const outOfStock = p.stock <= 0;
  const { stars, count } = demoRating(p.id);
  const wished = typeof Wishlist !== 'undefined' && Wishlist.has(p.id);

  const root = document.getElementById('productRoot');
  root.innerHTML = `
    <div class="product-detail reveal">
      <div>
        <div class="pd-gallery-main" style="position:relative;">
          <img id="pdMainImage" src="${gallery[0]}" alt="${p.name}" />
          <button class="wishlist-btn ${wished ? 'active' : ''}" id="pdWishBtn" data-wish="${p.id}" aria-label="Toggle wishlist">
            <svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>
          </button>
          ${p.compare_at_cents ? `<div class="badge-row"><span class="badge badge-sale">Sale</span></div>` : ''}
        </div>
        ${gallery.length > 1 ? `
          <div class="pd-thumbs">
            ${gallery.map((src, i) => `<img src="${src}" class="${i === 0 ? 'active' : ''}" data-thumb="${src}" alt="View ${i + 1}" />`).join('')}
          </div>
        ` : ''}
      </div>
      <div class="pd-buybox">
        <div class="pd-cat">${p.category_name || ''} · ${p.sku}</div>
        <h1 class="pd-name">${p.name}</h1>
        <div class="rating-row">
          <span class="rating-stars">${starString(stars)}</span>
          <span class="rating-count">${stars.toFixed(1)} (${count} reviews)</span>
        </div>
        <div class="pd-price">
          ${p.compare_at_cents ? `<span class="price-compare">${formatPrice(p.compare_at_cents)}</span>` : ''}
          ${formatPrice(p.price_cents)}
        </div>
        <div class="pd-stock ${lowStock ? 'low' : ''}">
          ${outOfStock ? 'Currently out of stock' : lowStock ? `Only ${p.stock} left — this run is nearly sold through` : 'In stock, ships within 2 business days'}
        </div>
        <p class="pd-desc">${p.short_desc}</p>

        <div class="pd-qty-row">
          <div class="qty-control">
            <button id="qtyMinus" aria-label="Decrease quantity">−</button>
            <span id="qtyValue">1</span>
            <button id="qtyPlus" aria-label="Increase quantity">+</button>
          </div>
          <button class="btn btn-primary" id="addToCartBtn" ${outOfStock ? 'disabled' : ''}>
            ${outOfStock ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>

        <div class="secure-badges">
          <span><svg viewBox="0 0 24 24"><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/></svg>Secure Checkout</span>
          <span><svg viewBox="0 0 24 24"><path d="M3 12l2-7h14l2 7M3 12v7a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-7M3 12h18"/></svg>Free Insured Shipping</span>
          <span><svg viewBox="0 0 24 24"><path d="M21 10c0 6-9 12-9 12S3 16 3 10a9 9 0 0 1 18 0z"/></svg>Lifetime Repair</span>
        </div>

        ${tabsMarkup(p)}
      </div>
    </div>

    <section class="section--tight" id="relatedSection">
      <div class="section-head">
        <div><span class="eyebrow">People Also Bought</span><h2 style="font-size:1.8rem;">You May Also Like</h2></div>
      </div>
      <div class="rail" id="relatedRail"></div>
    </section>

    <section class="section--tight" id="recentlyViewedSection">
      <div class="section-head">
        <div><span class="eyebrow">Your History</span><h2 style="font-size:1.8rem;">Recently Viewed</h2></div>
      </div>
      <div class="rail" id="recentRail"></div>
    </section>
  `;

  initTabs(root);

  document.querySelectorAll('[data-thumb]').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      document.getElementById('pdMainImage').src = thumb.dataset.thumb;
      document.querySelectorAll('[data-thumb]').forEach((t) => t.classList.remove('active'));
      thumb.classList.add('active');
    });
  });

  document.getElementById('qtyMinus').addEventListener('click', () => {
    currentQty = Math.max(1, currentQty - 1);
    document.getElementById('qtyValue').textContent = currentQty;
  });
  document.getElementById('qtyPlus').addEventListener('click', () => {
    currentQty = Math.min(p.stock, currentQty + 1);
    document.getElementById('qtyValue').textContent = currentQty;
  });

  const wishBtn = document.getElementById('pdWishBtn');
  if (wishBtn) {
    wishBtn.addEventListener('click', () => {
      const active = Wishlist.toggle(p.id);
      wishBtn.classList.toggle('active', active);
      showToast(active ? 'Saved to wishlist.' : 'Removed from wishlist.');
    });
  }

  const addBtn = document.getElementById('addToCartBtn');
  if (addBtn) {
    addBtn.addEventListener('click', async () => {
      if (!Auth.isLoggedIn()) {
        window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        return;
      }
      addBtn.classList.add('is-loading');
      try {
        await Api.addToCart(p.id, currentQty);
        showToast('Added to cart.');
        refreshCartCount();
        bumpCartCount();
      } catch (err) {
        showToast(err.message);
      } finally {
        addBtn.classList.remove('is-loading');
      }
    });
  }

  document.body.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-add]');
    if (!btn) return;
    if (!Auth.isLoggedIn()) {
      window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      return;
    }
    try {
      await Api.addToCart(btn.dataset.add, 1);
      showToast('Added to cart.');
      refreshCartCount();
      bumpCartCount();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.body.addEventListener('click', (e) => {
    const wbtn = e.target.closest('[data-wish]');
    if (!wbtn || wbtn === wishBtn) return;
    const active = Wishlist.toggle(wbtn.dataset.wish);
    wbtn.classList.toggle('active', active);
  });

  renderRelated(p);
  renderRecentlyViewed();
  pushRecentlyViewed(p);
}

async function init() {
  renderHeader('shop');
  renderFooter();

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug');
  const root = document.getElementById('productRoot');

  if (!slug) {
    root.innerHTML = '<div class="empty-state"><h2>Piece not found</h2><a href="/index.html" class="btn btn-dark">Back to shop</a></div>';
    return;
  }

  try {
    const { product } = await Api.getProduct(slug);
    currentProduct = product;
    document.title = `${product.name} — Belmore`;
    renderProduct(product);
    refreshReveal();
    initMagneticButtons(document.getElementById('productRoot'));
  } catch (err) {
    root.innerHTML = `<div class="empty-state"><h2>Piece not found</h2><p>${err.message}</p><a href="/index.html" class="btn btn-dark">Back to shop</a></div>`;
  }
}

init();
