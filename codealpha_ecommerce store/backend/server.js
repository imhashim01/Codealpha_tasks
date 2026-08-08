require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

require('./database'); // initializes and seeds the DB on first run

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', name: 'Belmore API' }));

// Serve the frontend as static files so the whole store runs from one server
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
  // Only fall back to index.html for route-like paths (no file extension).
  // Missing static assets (css/js/mp4/etc.) should 404 normally, not silently
  // resolve to the homepage — that would break asset-existence checks like
  // the hero/atelier background video probe in motion.js.
  if (path.extname(req.path)) return next();
  res.sendFile(path.join(frontendPath, 'index.html'), (err) => {
    if (err) next();
  });
});

app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our end.' });
});

app.listen(PORT, () => {
  console.log(`Belmore server running at http://localhost:${PORT}`);
});
