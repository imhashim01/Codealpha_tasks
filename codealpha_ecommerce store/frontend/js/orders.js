// Belmore — order history page

function orderCard(order) {
  const date = new Date(order.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  return `
    <div class="order-card">
      <div class="order-card-head">
        <span class="order-num">${order.order_number}</span>
        <span class="order-status">${order.status}</span>
      </div>
      <div class="order-card-head">
        <span class="order-date">Placed ${date} · Shipping to ${order.shipping_city}, ${order.shipping_country}</span>
        <span class="order-total">${formatPrice(order.total_cents)}</span>
      </div>
    </div>
  `;
}

async function loadOrders() {
  const root = document.getElementById('ordersRoot');
  const params = new URLSearchParams(window.location.search);
  const justPlaced = params.get('justPlaced');

  try {
    const { orders } = await Api.getOrders();
    const banner = justPlaced
      ? `<div class="summary-box reveal" style="margin-bottom: 40px; text-align:center; border-color: var(--moss);">
           <div class="success-check">
             <svg viewBox="0 0 24 24"><path d="M4 12l6 6L20 6"/></svg>
           </div>
           <h3 style="margin-bottom:8px;">Order ${justPlaced} confirmed</h3>
           <p style="color: var(--ink-soft); margin:0;">A confirmation has been recorded to your account below. You'll receive tracking details once it ships.</p>
         </div>`
      : '';

    if (orders.length === 0) {
      root.innerHTML = `
        ${banner}
        <div class="empty-state">
          <h2>No orders yet</h2>
          <p>Pieces you purchase will appear here.</p>
          <a href="/index.html" class="btn btn-dark">Browse the Collection</a>
        </div>
      `;
      return;
    }

    root.innerHTML = banner + orders.map(orderCard).join('');
    refreshReveal(root);
  } catch (err) {
    root.innerHTML = `<div class="center-msg">${err.message}</div>`;
  }
}

(function init() {
  renderHeader('orders');
  renderFooter();
  if (!requireAuthOrRedirect()) return;
  loadOrders();
})();
