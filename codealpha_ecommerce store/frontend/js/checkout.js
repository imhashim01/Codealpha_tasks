// Belmore — checkout page

function renderSummary(items, subtotal_cents) {
  const summary = document.getElementById('checkoutSummary');
  const shipping_cents = subtotal_cents >= 20000 ? 0 : 1500;
  const tax_cents = Math.round(subtotal_cents * 0.0825);
  const total_cents = subtotal_cents + shipping_cents + tax_cents;

  summary.innerHTML = `
    <h3>Order Summary</h3>
    ${items.map((i) => `
      <div class="summary-row">
        <span>${i.name} × ${i.quantity}</span>
        <span>${formatPrice(i.price_cents * i.quantity)}</span>
      </div>
    `).join('')}
    <hr class="stitch" style="margin: 14px 0;" />
    <div class="summary-row"><span>Subtotal</span><span>${formatPrice(subtotal_cents)}</span></div>
    <div class="summary-row"><span>Shipping</span><span>${shipping_cents === 0 ? 'Free' : formatPrice(shipping_cents)}</span></div>
    <div class="summary-row"><span>Estimated Tax</span><span>${formatPrice(tax_cents)}</span></div>
    <div class="summary-row total"><span>Total</span><span>${formatPrice(total_cents)}</span></div>
  `;
}

async function loadSummary() {
  try {
    const { items, subtotal_cents } = await Api.getCart();
    if (items.length === 0) {
      window.location.href = '/cart.html';
      return;
    }
    renderSummary(items, subtotal_cents);
  } catch (err) {
    document.getElementById('checkoutSummary').innerHTML = `<div class="center-msg">${err.message}</div>`;
  }
}

function showError(msg) {
  const el = document.getElementById('formError');
  el.textContent = msg;
  el.classList.add('show');
}

async function handleSubmit(e) {
  e.preventDefault();
  const el = document.getElementById('formError');
  el.classList.remove('show');

  const shipping = {
    shipping_name: document.getElementById('shipping_name').value.trim(),
    shipping_address: document.getElementById('shipping_address').value.trim(),
    shipping_city: document.getElementById('shipping_city').value.trim(),
    shipping_postal: document.getElementById('shipping_postal').value.trim(),
    shipping_country: document.getElementById('shipping_country').value.trim(),
  };

  const btn = document.getElementById('placeOrderBtn');
  btn.disabled = true;
  btn.classList.add('is-loading');

  try {
    const { order } = await Api.placeOrder(shipping);
    window.location.href = `/orders.html?justPlaced=${order.order_number}`;
  } catch (err) {
    showError(err.message);
    btn.disabled = false;
    btn.classList.remove('is-loading');
  }
}

(function init() {
  renderHeader();
  renderFooter();
  if (!requireAuthOrRedirect()) return;
  loadSummary();
  document.getElementById('checkoutForm').addEventListener('submit', handleSubmit);
})();
