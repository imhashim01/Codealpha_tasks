const express = require('express');
const db = require('../database');

const router = express.Router();

// GET /api/products?category=slug&featured=1&q=search
router.get('/', (req, res) => {
  const { category, featured, q } = req.query;

  let sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p LEFT JOIN categories c ON p.category_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (category) {
    sql += ' AND c.slug = ?';
    params.push(category);
  }
  if (featured) {
    sql += ' AND p.featured = 1';
  }
  if (q) {
    sql += ' AND (p.name LIKE ? OR p.short_desc LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY p.created_at DESC';

  const products = db.prepare(sql).all(...params);
  res.json({ products });
});

router.get('/categories', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
  res.json({ categories });
});

router.get('/:slug', (req, res) => {
  const product = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.slug = ?
  `).get(req.params.slug);

  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  res.json({ product });
});

module.exports = router;
