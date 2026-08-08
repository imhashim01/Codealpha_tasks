const express = require('express');
const db = require('../database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function generateOrderNumber() {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `BLM-${new Date().getFullYear()}-${rand}`;
}

// POST /api/orders — checkout: turns the cart into an order
router.post('/', (req, res) => {
  const { shipping_name, shipping_address, shipping_city, shipping_postal, shipping_country } = req.body;

  if (!shipping_name || !shipping_address || !shipping_city || !shipping_postal || !shipping_country) {
    return res.status(400).json({ error: 'Complete shipping details are required to place an order.' });
  }

  const cartItems = db.prepare(`
    SELECT ci.*, p.name AS product_name, p.price_cents, p.stock
    FROM cart_items ci JOIN products p ON ci.product_id = p.id
    WHERE ci.user_id = ?
  `).all(req.userId);

  if (cartItems.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  for (const item of cartItems) {
    if (item.stock < item.quantity) {
      return res.status(400).json({ error: `${item.product_name} no longer has enough stock.` });
    }
  }

  const subtotal_cents = cartItems.reduce((sum, i) => sum + i.price_cents * i.quantity, 0);
  const shipping_cents = subtotal_cents >= 20000 ? 0 : 1500; // free shipping over $200
  const tax_cents = Math.round(subtotal_cents * 0.0825); // flat 8.25% for demo purposes
  const total_cents = subtotal_cents + shipping_cents + tax_cents;
  const order_number = generateOrderNumber();

  const placeOrder = db.transaction(() => {
    const orderInfo = db.prepare(`
      INSERT INTO orders
      (order_number, user_id, status, subtotal_cents, shipping_cents, tax_cents, total_cents,
       shipping_name, shipping_address, shipping_city, shipping_postal, shipping_country)
      VALUES (?, ?, 'processing', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(order_number, req.userId, subtotal_cents, shipping_cents, tax_cents, total_cents,
      shipping_name, shipping_address, shipping_city, shipping_postal, shipping_country);

    const orderId = orderInfo.lastInsertRowid;
    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, quantity)
      VALUES (?, ?, ?, ?, ?)
    `);
    const decrementStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

    for (const item of cartItems) {
      insertItem.run(orderId, item.product_id, item.product_name, item.price_cents, item.quantity);
      decrementStock.run(item.quantity, item.product_id);
    }

    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.userId);

    return orderId;
  });

  const orderId = placeOrder();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);

  res.status(201).json({ order, items });
});

router.get('/', (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.userId);
  res.json({ orders });
});

router.get('/:id', (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order, items });
});

module.exports = router;
