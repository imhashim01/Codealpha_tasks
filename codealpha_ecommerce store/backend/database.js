const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'belmore.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ---------- SCHEMA ----------
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category_id INTEGER REFERENCES categories(id),
  price_cents INTEGER NOT NULL,
  compare_at_cents INTEGER,
  short_desc TEXT,
  full_desc TEXT,
  material TEXT,
  origin TEXT,
  image TEXT,
  gallery TEXT,
  stock INTEGER DEFAULT 25,
  featured INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cart_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT UNIQUE NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'processing',
  subtotal_cents INTEGER NOT NULL,
  shipping_cents INTEGER NOT NULL,
  tax_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  shipping_name TEXT,
  shipping_address TEXT,
  shipping_city TEXT,
  shipping_postal TEXT,
  shipping_country TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  quantity INTEGER NOT NULL
);
`);

// ---------- SEED ----------
const categoryCount = db.prepare('SELECT COUNT(*) c FROM categories').get().c;

if (categoryCount === 0) {
  const insertCategory = db.prepare('INSERT INTO categories (name, slug) VALUES (?, ?)');
  const categories = [
    ['Timepieces', 'timepieces'],
    ['Leather Goods', 'leather-goods'],
    ['Outerwear', 'outerwear'],
    ['Accessories', 'accessories'],
    ['Fragrance', 'fragrance'],
  ];
  const catIds = {};
  for (const [name, slug] of categories) {
    const info = insertCategory.run(name, slug);
    catIds[slug] = info.lastInsertRowid;
  }

  const insertProduct = db.prepare(`
    INSERT INTO products
    (sku, name, slug, category_id, price_cents, compare_at_cents, short_desc, full_desc, material, origin, image, gallery, stock, featured)
    VALUES (@sku, @name, @slug, @category_id, @price_cents, @compare_at_cents, @short_desc, @full_desc, @material, @origin, @image, @gallery, @stock, @featured)
  `);

  const products = [
    {
      sku: 'BLM-TW-001',
      name: 'The Meridian Chronograph',
      slug: 'meridian-chronograph',
      category_id: catIds['timepieces'],
      price_cents: 248000,
      compare_at_cents: 289000,
      short_desc: 'Hand-finished automatic chronograph, sapphire crystal, saddle-tan strap.',
      full_desc: 'An automatic movement finished by hand over eleven days, cased in brushed 316L steel and paired with a saddle-tan calfskin strap. The Meridian is built for a lifetime of winding, not a season of wearing.',
      material: '316L Steel, Sapphire Crystal, Calfskin',
      origin: 'Assembled in Switzerland',
      image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=1200&q=80',
      gallery: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=1200&q=80,https://images.unsplash.com/photo-1547996160-81dfa63595aa?w=1200&q=80',
      stock: 12,
      featured: 1,
    },
    {
      sku: 'BLM-LG-014',
      name: 'The Ledger Weekender',
      slug: 'ledger-weekender',
      category_id: catIds['leather-goods'],
      price_cents: 89000,
      compare_at_cents: null,
      short_desc: 'Full-grain leather weekender with brass hardware and a lifetime guarantee.',
      full_desc: 'Cut from a single hide of full-grain leather and stitched by hand along every seam, the Ledger Weekender is built to soften and darken with use. Solid brass hardware, a removable shoulder strap, and enough room for three days away.',
      material: 'Full-Grain Leather, Solid Brass',
      origin: 'Made in Portugal',
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=1200&q=80',
      gallery: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=1200&q=80,https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=1200&q=80',
      stock: 18,
      featured: 1,
    },
    {
      sku: 'BLM-AC-027',
      name: 'Sterling Cufflink Set',
      slug: 'sterling-cufflink-set',
      category_id: catIds['accessories'],
      price_cents: 32000,
      compare_at_cents: 38000,
      short_desc: 'Sterling silver cufflinks, hand-engraved, presented in a walnut box.',
      full_desc: 'Cast in sterling silver and engraved by hand under magnification, each cufflink carries a faint variation from the next — a mark of the maker rather than a flaw. Arrives in a walnut presentation box lined with felt.',
      material: 'Sterling Silver, Walnut',
      origin: 'Made in Italy',
      image: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=1200&q=80',
      gallery: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=1200&q=80',
      stock: 30,
      featured: 0,
    },
    {
      sku: 'BLM-OW-008',
      name: 'The Overcoat, Cashmere',
      slug: 'overcoat-cashmere',
      category_id: catIds['outerwear'],
      price_cents: 142000,
      compare_at_cents: null,
      short_desc: '100% Mongolian cashmere overcoat, half-canvas construction.',
      full_desc: 'Woven from 100% Mongolian cashmere and built with a traditional half-canvas construction so the coat moves with the body rather than against it. A silhouette cut to outlast trend cycles by decades.',
      material: '100% Mongolian Cashmere',
      origin: 'Tailored in England',
      image: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=1200&q=80',
      gallery: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=1200&q=80,https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=1200&q=80',
      stock: 9,
      featured: 1,
    },
    {
      sku: 'BLM-AC-033',
      name: 'The Aviator, Titanium',
      slug: 'aviator-titanium',
      category_id: catIds['accessories'],
      price_cents: 41000,
      compare_at_cents: null,
      short_desc: 'Titanium-framed sunglasses with polarised, diamond-cut lenses.',
      full_desc: 'A titanium frame weighing under sixteen grams, fitted with polarised lenses that are diamond-cut for a distortion-free edge. Spring-loaded hinges are rated for over 30,000 open-close cycles.',
      material: 'Titanium, Polarised Glass',
      origin: 'Made in Japan',
      image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=1200&q=80',
      gallery: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=1200&q=80',
      stock: 22,
      featured: 0,
    },
    {
      sku: 'BLM-LG-019',
      name: 'The Card Case',
      slug: 'card-case',
      category_id: catIds['leather-goods'],
      price_cents: 15000,
      compare_at_cents: 18000,
      short_desc: 'Slim full-grain card case, hand-burnished edges, four-card capacity.',
      full_desc: 'Three panels of vegetable-tanned leather, skived and hand-burnished at the edges until they hold a glass-like finish. Built to carry four cards and nothing you do not need.',
      material: 'Vegetable-Tanned Leather',
      origin: 'Made in Portugal',
      image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=1200&q=80',
      gallery: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=1200&q=80',
      stock: 40,
      featured: 0,
    },
    {
      sku: 'BLM-FR-002',
      name: 'Cedar & Amber Eau de Parfum',
      slug: 'cedar-amber-edp',
      category_id: catIds['fragrance'],
      price_cents: 21000,
      compare_at_cents: null,
      short_desc: 'A dry, resinous fragrance built on Atlas cedar and grey amber.',
      full_desc: 'Composed around Atlas cedar and grey amber with a single note of black pepper at the opening, this is a fragrance designed to sit close to the skin rather than announce itself across a room. 100ml, batch-numbered.',
      material: 'Eau de Parfum, 100ml',
      origin: 'Blended in France',
      image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=1200&q=80',
      gallery: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=1200&q=80',
      stock: 35,
      featured: 1,
    },
    {
      sku: 'BLM-TW-011',
      name: 'The Field Watch, Steel',
      slug: 'field-watch-steel',
      category_id: catIds['timepieces'],
      price_cents: 68000,
      compare_at_cents: null,
      short_desc: 'A no-date field watch with a hand-wound movement and matte dial.',
      full_desc: 'Stripped back to the essentials: a hand-wound movement, a matte dial with no date window to interrupt it, and a case sized to disappear under a cuff. The watch this house was built to make.',
      material: '316L Steel, Mineral Crystal',
      origin: 'Assembled in Switzerland',
      image: 'https://images.unsplash.com/photo-1508057198894-247b23fe5ade?w=1200&q=80',
      gallery: 'https://images.unsplash.com/photo-1508057198894-247b23fe5ade?w=1200&q=80',
      stock: 15,
      featured: 0,
    },
    {
      sku: 'BLM-OW-015',
      name: 'The Merino Crewneck',
      slug: 'merino-crewneck',
      category_id: catIds['outerwear'],
      price_cents: 24000,
      compare_at_cents: 29000,
      short_desc: '17-micron merino crewneck, fully fashioned, no side seams.',
      full_desc: 'Knit from 17-micron merino fine enough to wear against skin in any season, and fully fashioned so there is no side seam to wear through. Holds its shape wash after wash.',
      material: '100% Merino Wool',
      origin: 'Knit in Scotland',
      image: 'https://images.unsplash.com/photo-1614975059251-992f11792b9f?w=1200&q=80',
      gallery: 'https://images.unsplash.com/photo-1614975059251-992f11792b9f?w=1200&q=80',
      stock: 28,
      featured: 0,
    },
  ];

  const insertMany = db.transaction((rows) => {
    for (const p of rows) insertProduct.run(p);
  });
  insertMany(products);

  console.log(`Seeded ${categories.length} categories and ${products.length} products.`);
}

module.exports = db;
