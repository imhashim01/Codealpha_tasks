// Belmore — cart page

const FREE_SHIPPING_THRESHOLD_CENTS = 20000;
let cartSubtotal = 0;
let couponDiscountCents = 0;

function cartItemRow(item) {
  return `
    <div class="cart-item" data-item="${item.cart_item_id}">
      <a href="/product.html?slug=${item.slug}"><img src="${item.image}" alt="${item.name}" /></a>
      <div>
        <h4 class="cart-item-name"><a href="/product.html?slug=${item.slug}">${item.name}</a></h4>
        <div class="cart-item-price">${formatPrice(item.price_cents)} each</div>
        <button class="cart-item-remove" data-remove="${item.cart_item_id}">Remove</button>
      </div>
      <div class="qty-control">
        <button data-decrease="${item.cart_item_id}" aria-label="Decrease quantity">−</button>
        <span>${item.quantity}</span>
        <button data-increase="${item.cart_item_id}" aria-label="Increase quantity">+</button>
      </div>
      <div class="price">${formatPrice(item.price_cents * item.quantity)}</div>
    </div>
  `;
}

function shippingProgressMarkup(subtotal_cents) {
  const remaining = FREE_SHIPPING_THRESHOLD_CENTS - subtotal_cents;
  const pct = Math.min(100, Math.round((subtotal_cents / FREE_SHIPPING_THRESHOLD_CENTS) * 100));
  const note = remaining > 0
    ? `Add <strong>${formatPrice(remaining)}</strong> more for free insured shipping`
    : `<strong>You've unlocked free insured shipping.</strong>`;
  return `
    <div class="ship-progress">
      <div class="ship-progress-bar"><div class="ship-progress-fill" style="width:${pct}%"></div></div>
      <div class="ship-progress-note">${note}</div>
    </div>
  `;
}

function emptyStateMarkup() {
  return `
    <div class="empty-state">
      <div class="empty-illustration">
        <svg viewBox="0 0 24 24"><path d="M6 6h15l-1.5 9h-12z"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M3 3h2l1 3"/></svg>
      </div>
      <h2>Your cart is empty</h2>
      <p>Pieces you add will appear here.</p>
      <a href="/index.html#catalog" class="btn btn-dark">Browse the Collection</a>
    </div>
  `;
}

async function renderUpsell() {
  const wrap = document.getElementById('upsellRail');
  if (!wrap) return;
  try {
    const { products } = await Api.getProducts({ featured: 1 });
    wrap.innerHTML = products.slice(0, 4).map((p) => `
      <div class="card reveal" style="min-width:220px;">
        <div class="card-media">
          <a href="/product.html?slug=${p.slug}"><img src="${p.image}" alt="${p.name}" loading="lazy" /></a>
        </div>
        <div class="card-body">
          <h3 class="card-name" style="font-size:1.1rem;"><a href="/product.html?slug=${p.slug}">${p.name}</a></h3>
          <div class="card-footer">
            <span class="price">${formatPrice(p.price_cents)}</span>
            <button class="card-add" data-add="${p.id}">Add</button>
          </div>
        </div>
      </div>
    `).join('');
    refreshReveal(wrap);
  } catch (e) { /* ignore */ }
}

function renderCart(items, subtotal_cents) {
  cartSubtotal = subtotal_cents;
  const root = document.getElementById('cartRoot');

  if (items.length === 0) {
    root.innerHTML = emptyStateMarkup();
    return;
  }

  const shipping_cents = subtotal_cents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : 1500;
  const tax_cents = Math.round((subtotal_cents - couponDiscountCents) * 0.0825);
  const total_cents = Math.max(0, subtotal_cents - couponDiscountCents) + shipping_cents + tax_cents;

  root.innerHTML = `
    ${shippingProgressMarkup(subtotal_cents)}
    <div class="cart-layout reveal">
      <div>
        ${items.map(cartItemRow).join('')}
        <div class="giftwrap-row">
          <input type="checkbox" id="giftWrapToggle" />
          <label for="giftWrapToggle" style="margin:0;">Gift wrap this order — arrives in unmarked packaging with a handwritten card, at no extra cost.</label>
        </div>
      </div>
      <div class="summary-box">
        <h3>Order Summary</h3>
        <div class="coupon-row">
          <input type="text" id="couponInput" placeholder="Coupon code" />
          <button id="couponApplyBtn" type="button">Apply</button>
        </div>
        <div class="summary-row"><span>Subtotal</span><span>${formatPrice(subtotal_cents)}</span></div>
        ${couponDiscountCents > 0 ? `<div class="summary-row" style="color: var(--moss);"><span>Discount</span><span>−${formatPrice(couponDiscountCents)}</span></div>` : ''}
        <div class="summary-row"><span>Shipping</span><span>${shipping_cents === 0 ? 'Free' : formatPrice(shipping_cents)}</span></div>
        <div class="summary-row"><span>Estimated Tax</span><span>${formatPrice(tax_cents)}</span></div>
        <div class="summary-row total"><span>Total</span><span>${formatPrice(total_cents)}</span></div>
        <a href="/checkout.html" class="btn btn-primary btn-block" style="margin-top: 20px;">Proceed to Checkout</a>
        <a href="/index.html#catalog" class="btn btn-block" style="margin-top: 10px; border-color: var(--stone-dim); color: var(--charcoal);">Continue Shopping</a>
      </div>
    </div>
    <div class="upsell-strip">
      <h4>Complete the Look</h4>
      <div class="rail" id="upsellRail"></div>
    </div>
  `;

  root.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', () => updateItem(btn.dataset.remove, 0));
  });
  root.querySelectorAll('[data-increase]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = items.find((i) => String(i.cart_item_id) === btn.dataset.increase);
      updateItem(btn.dataset.increase, item.quantity + 1);
    });
  });
  root.querySelectorAll('[data-decrease]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = items.find((i) => String(i.cart_item_id) === btn.dataset.decrease);
      updateItem(btn.dataset.decrease, item.quantity - 1);
    });
  });

  const couponBtn = document.getElementById('couponApplyBtn');
  const couponInput = document.getElementById('couponInput');
  if (couponBtn) {
    couponBtn.addEventListener('click', () => {
      const code = (couponInput.value || '').trim().toUpperCase();
      if (code === 'BELMORE10') {
        couponDiscountCents = Math.round(subtotal_cents * 0.1);
        showToast('10% discount applied.');
      } else if (code) {
        couponDiscountCents = 0;
        showToast('That code is not valid.');
      }
      renderCart(items, subtotal_cents);
    });
  }

  document.body.addEventListener('click', async (e) => {
    const addBtn = e.target.closest('#upsellRail [data-add]');
    if (!addBtn) return;
    try {
      await Api.addToCart(addBtn.dataset.add, 1);
      showToast('Added to cart.');
      refreshCartCount();
      loadCart();
    } catch (err) {
      showToast(err.message);
    }
  });

  initMagneticButtons(root);
  renderUpsell();
}

async function updateItem(cartItemId, quantity) {
  try {
    const { items, subtotal_cents } = await Api.updateCartItem(cartItemId, quantity);
    renderCart(items, subtotal_cents);
    refreshCartCount();
  } catch (err) {
    showToast(err.message);
  }
}

async function loadCart() {
  try {
    const { items, subtotal_cents } = await Api.getCart();
    renderCart(items, subtotal_cents);
    refreshReveal();
  } catch (err) {
    document.getElementById('cartRoot').innerHTML = `<div class="center-msg">${err.message}</div>`;
  }
}

(function init() {
  renderHeader();
  renderFooter();
  if (!requireAuthOrRedirect()) return;
  loadCart();
})();
