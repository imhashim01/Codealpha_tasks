// Belmore — shared chrome (header/footer) injected on every page

function hidePageLoader() {
  const loader = document.getElementById('pageLoader');
  if (!loader) return;
  setTimeout(() => loader.classList.add('hide'), 280);
  setTimeout(() => loader.remove(), 900);
}

// ---------- Wishlist (client-side, localStorage — no backend endpoint exists) ----------
const Wishlist = {
  KEY: 'belmore_wishlist',
  get() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (e) { return []; }
  },
  has(id) { return this.get().includes(String(id)); },
  toggle(id) {
    id = String(id);
    let list = this.get();
    if (list.includes(id)) list = list.filter((x) => x !== id);
    else list.push(id);
    localStorage.setItem(this.KEY, JSON.stringify(list));
    refreshWishlistCount();
    return list.includes(id);
  },
};

function refreshWishlistCount() {
  const el = document.getElementById('wishlistCount');
  if (!el) return;
  el.textContent = Wishlist.get().length;
}

function renderHeader(activePage = '') {
  const loggedIn = Auth.isLoggedIn();
  const user = Auth.getUser();

  const nav = [
    { href: '/index.html#story', label: 'The House', key: 'story' },
    { href: '/index.html#catalog', label: 'Collection', key: 'catalog' },
    { href: '/orders.html', label: 'Orders', key: 'orders', authOnly: true },
  ];

  const navHtml = nav
    .filter((item) => !item.authOnly || loggedIn)
    .map((item) => `<a href="${item.href}" class="${activePage === item.key ? 'active' : ''}">${item.label}</a>`)
    .join('');

  const accountHtml = loggedIn
    ? `<div class="account-menu">
         <button class="account-trigger" aria-label="Account menu" aria-expanded="false">
           Hi, <span class="account-name">${user ? user.name.split(' ')[0] : 'there'}</span>
           <svg viewBox="0 0 24 24" class="account-icon"><path d="M6 9a6 6 0 1 0 12 0A6 6 0 0 0 6 9zm6 12c-3.3 0-6 1.3-6 3v1h12v-1c0-1.7-2.7-3-6-3z"/></svg>
         </button>
         <div class="account-dropdown">
           <a href="/orders.html" class="dropdown-item">Order History</a>
           <a href="/cart.html" class="dropdown-item">My Cart</a>
           <hr class="dropdown-divider">
           <button id="logoutBtn" class="dropdown-item logout">Sign Out</button>
         </div>
       </div>`
    : `<a href="/login.html" class="sign-in-link">Sign In</a>`;

  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <div class="header-inner">
      <a href="/index.html" class="brand">BELMORE<span>.</span></a>
      <nav class="main-nav" id="mainNav">
        <div class="nav-item-mega">
          <a href="/index.html#catalog" class="${activePage === 'shop' ? 'active' : ''}">Shop</a>
          <div class="mega-menu">
            <div class="wrap mega-grid">
              <div class="mega-col">
                <h5>Timepieces</h5>
                <a href="/index.html?category=timepieces#catalog">Chronographs</a>
                <a href="/index.html?category=timepieces#catalog">Field Watches</a>
              </div>
              <div class="mega-col">
                <h5>Leather Goods</h5>
                <a href="/index.html?category=leather-goods#catalog">Weekenders</a>
                <a href="/index.html?category=leather-goods#catalog">Card Cases</a>
              </div>
              <div class="mega-col">
                <h5>Outerwear</h5>
                <a href="/index.html?category=outerwear#catalog">Coats</a>
                <a href="/index.html?category=outerwear#catalog">Knitwear</a>
              </div>
              <div class="mega-col">
                <h5>Accessories</h5>
                <a href="/index.html?category=accessories#catalog">Eyewear</a>
                <a href="/index.html?category=fragrance#catalog">Fragrance</a>
              </div>
            </div>
          </div>
        </div>
        ${navHtml}
      </nav>
      <div class="header-actions">
        <button class="icon-btn" id="searchToggle" aria-label="Search">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        </button>
        <a href="#" id="wishlistLink" aria-label="Wishlist">
          <span class="icon-btn"><svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg></span>
          <span class="wishlist-count" id="wishlistCount">0</span>
        </a>
        ${accountHtml}
        <a href="/cart.html" id="cartLink">Cart <span class="cart-count" id="cartCount">0</span></a>
      </div>
      <button class="mobile-toggle" id="mobileToggle" aria-label="Toggle menu">☰</button>
    </div>
    <div class="search-panel" id="searchPanel">
      <button class="search-close" id="searchClose">Close ✕</button>
      <div class="search-panel-inner wrap">
        <input type="text" id="searchInput" placeholder="Search the collection…" autocomplete="off" />
      </div>
    </div>
  `;
  document.body.prepend(header);
  const hasHero = !!document.getElementById('mainHero');
if (!hasHero) {
  header.classList.add('is-glass');
  document.body.classList.add('no-hero');
}

  document.getElementById('mobileToggle').addEventListener('click', () => {
    document.getElementById('mainNav').classList.toggle('open');
  });

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      Auth.logout();
    });
  }

  const searchToggle = document.getElementById('searchToggle');
  const searchPanel = document.getElementById('searchPanel');
  const searchClose = document.getElementById('searchClose');
  const searchInput = document.getElementById('searchInput');
  if (searchToggle && searchPanel) {
    searchToggle.addEventListener('click', () => {
      searchPanel.classList.add('open');
      setTimeout(() => searchInput && searchInput.focus(), 100);
    });
    searchClose.addEventListener('click', () => searchPanel.classList.remove('open'));
    searchPanel.addEventListener('click', (e) => { if (e.target === searchPanel) searchPanel.classList.remove('open'); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') searchPanel.classList.remove('open'); });
    if (searchInput) {
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && searchInput.value.trim()) {
          window.location.href = `/index.html?q=${encodeURIComponent(searchInput.value.trim())}#catalog`;
        }
      });
    }
  }

  const wishlistLink = document.getElementById('wishlistLink');
  if (wishlistLink) {
    wishlistLink.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('catalog') ? document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' }) : (window.location.href = '/index.html#catalog');
    });
  }

  refreshCartCount();
  refreshWishlistCount();
  hidePageLoader();
}

function renderFooter() {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="wrap">
      <div class="footer-top">
        <div class="footer-brand">BELMORE<span>.</span></div>
        <div class="footer-social">
          <a href="#" aria-label="Instagram"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.5" fill="currentColor"/></svg></a>
          <a href="#" aria-label="Pinterest"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9 17l2-8m1 3.5a2.5 2.5 0 1 0 2-4 3 3 0 0 0-3 3c0 1 .5 2 1 2"/></svg></a>
          <a href="#" aria-label="X"><svg viewBox="0 0 24 24"><line x1="4" y1="4" x2="20" y2="20"/><line x1="20" y1="4" x2="4" y2="20"/></svg></a>
        </div>
      </div>
      <div class="footer-grid">
        <div>
          <h4>Belmore</h4>
          <p style="max-width: 280px;">
            Leather goods, timepieces, and considered accessories, made to be used for decades rather than seasons.
          </p>
        </div>
        <div>
          <h4>Shop</h4>
          <a href="/index.html?category=leather-goods">Leather Goods</a>
          <a href="/index.html?category=timepieces">Timepieces</a>
          <a href="/index.html?category=outerwear">Outerwear</a>
          <a href="/index.html?category=accessories">Accessories</a>
        </div>
        <div>
          <h4>Client Care</h4>
          <a href="/orders.html">Track an Order</a>
          <a href="/index.html#faq">Shipping &amp; Returns</a>
          <a href="/index.html#faq">Repairs &amp; Restoration</a>
          <a href="/index.html#faq">FAQs</a>
        </div>
        <div>
          <h4>The House</h4>
          <a href="/index.html#story">Our Ateliers</a>
          <a href="/index.html#materials">Materials Journal</a>
          <a href="#">Contact</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; ${new Date().getFullYear()} Belmore &amp; Co. Est. workshop demo.</span>
        <span>Secure checkout · Insured shipping · Lifetime repair</span>
      </div>
    </div>
  `;
  document.body.appendChild(footer);
}

async function refreshCartCount() {
  const el = document.getElementById('cartCount');
  if (!el) return;
  if (!Auth.isLoggedIn()) { el.textContent = '0'; return; }
  try {
    const { items } = await Api.getCart();
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    el.textContent = count;
  } catch (e) {
    el.textContent = '0';
  }
}

function requireAuthOrRedirect() {
  if (!Auth.isLoggedIn()) {
    window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    return false;
  }
  return true;
}
