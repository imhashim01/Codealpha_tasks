const express = require('express');
const db = require('../database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function getCartWithTotals(userId) {
  const items = db.prepare(`
    SELECT ci.id AS cart_item_id, ci.quantity, p.id AS product_id, p.name, p.slug,
           p.price_cents, p.image, p.stock
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.user_id = ?
    ORDER BY ci.created_at DESC
  `).all(userId);

  const subtotal_cents = items.reduce((sum, i) => sum + i.price_cents * i.quantity, 0);
  return { items, subtotal_cents };
}

router.get('/', (req, res) => {
  res.json(getCartWithTotals(req.userId));
});

router.post('/', (req, res) => {
  const { product_id, quantity } = req.body;
  const qty = Math.max(1, parseInt(quantity, 10) || 1);

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  if (product.stock < qty) {
    return res.status(400).json({ error: `Only ${product.stock} left in stock.` });
  }

  const existing = db.prepare('SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?')
    .get(req.userId, product_id);

  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?').run(qty, existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)')
      .run(req.userId, product_id, qty);
  }

  res.status(201).json(getCartWithTotals(req.userId));
});

router.put('/:cartItemId', (req, res) => {
  const { quantity } = req.body;
  const qty = parseInt(quantity, 10);

  const item = db.prepare('SELECT * FROM cart_items WHERE id = ? AND user_id = ?')
    .get(req.params.cartItemId, req.userId);
  if (!item) return res.status(404).json({ error: 'Cart item not found.' });

  if (qty <= 0) {
    db.prepare('DELETE FROM cart_items WHERE id = ?').run(item.id);
  } else {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(qty, item.id);
  }

  res.json(getCartWithTotals(req.userId));
});

router.delete('/:cartItemId', (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?')
    .run(req.params.cartItemId, req.userId);
  res.json(getCartWithTotals(req.userId));
});

module.exports = router;
