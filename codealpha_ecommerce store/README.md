<<<<<<< HEAD
# Belmore — Premium E-Commerce Store

A full-stack e-commerce site built for **Task 1: Simple E-commerce Store**, taken further than the basic brief — a real product catalog, working cart, user accounts, and order processing, wrapped in an original "leather atelier" brand design rather than a generic template.

- **Frontend:** HTML, CSS, vanilla JavaScript (no framework)
- **Backend:** Node.js + Express
- **Database:** SQLite (via `better-sqlite3`) — a real relational database, file-based so there's nothing extra to install
- **Auth:** JWT-based registration & login, passwords hashed with bcrypt

## Features

- Product catalog with categories, featured items, and search-ready filtering
- Product detail pages with image gallery and a spec sheet (material, origin, SKU)
- User registration & login (JWT, hashed passwords)
- Persistent shopping cart tied to the logged-in user (stored server-side, not just in the browser)
- Checkout flow with shipping form, tax + shipping calculation, and order confirmation
- Order history per user, with order numbers and line items
- Real stock tracking — checkout decrements inventory and blocks orders that exceed stock

## Project Structure

```
belmore/
├── backend/
│   ├── server.js          # Express app entry point
│   ├── database.js        # SQLite schema + seed data (10 products, 5 categories)
│   ├── middleware/auth.js # JWT verification
│   ├── routes/
│   │   ├── auth.js        # register, login, /me
│   │   ├── products.js    # catalog + product detail
│   │   ├── cart.js        # add/update/remove cart items
│   │   └── orders.js      # checkout + order history
│   └── package.json
└── frontend/
    ├── index.html          # homepage: hero, featured, full catalog
    ├── product.html        # product detail page
    ├── cart.html
    ├── checkout.html
    ├── login.html
    ├── register.html
    ├── orders.html
    ├── css/style.css
    └── js/                 # api.js, chrome.js (header/footer), and one file per page
```

## Running It

You need [Node.js](https://nodejs.org) installed (v18+).

```bash
cd backend
npm install        # only needed the first time
npm start
```

The server starts at **http://localhost:4000** and serves both the API (`/api/...`) and the frontend from the same process — just open that URL in a browser. There's nothing else to configure; the SQLite database file (`belmore.db`) and its seed data are created automatically on first run.

To reset the store back to its original seeded state, stop the server and delete `backend/belmore.db*`, then run `npm start` again.

### Optional: custom JWT secret

Copy `backend/.env.example` to `backend/.env` and set your own `JWT_SECRET` if you want to deploy this somewhere real. For local use, the default works fine.

## How to Demo It

1. Run `npm start`, open `http://localhost:4000`
2. Browse the catalog, click into a product
3. Register an account, add a couple of pieces to your cart
4. Go to Checkout, fill in shipping details, place the order
5. Check the **Orders** page — the order and its items are there, and the product's stock count has gone down

## Adding Background Video (Premium Touch)

The homepage hero and the mid-page "Inside the Workshop" section are built to **progressively upgrade** to looping background video — they work perfectly today with still images, and the moment you drop in a video file, they'll fade it in automatically. No code changes needed.

1. Download two short (15–30 second), silent, landscape MP4 clips. Good free, no-attribution sources:
   - [Pexels Videos](https://www.pexels.com/search/videos/leather%20craft/) — search "leather craft", "watchmaking", "tailoring"
   - [Coverr](https://coverr.co/)
   - [Mixkit](https://mixkit.co/free-stock-video/)
   - [Pixabay Videos](https://pixabay.com/videos/)

   Aim for footage that matches the brand: hands stitching leather, a watch movement macro shot, a tailor cutting cloth — moody, close-up, unhurried.

2. Compress them if they're large (target under ~8MB each so the page stays fast). [HandBrake](https://handbrake.fr/) (free) with the "Fast 1080p30" preset works well, or:
   ```bash
   ffmpeg -i input.mp4 -vcodec h264 -crf 28 -an output.mp4
   ```
   (`-an` strips audio since it's muted anyway, which shrinks the file further.)

3. Rename and drop the files into `frontend/assets/video/`:
   - `hero.mp4` — the homepage hero background
   - `atelier.mp4` — the "Inside the Workshop" cinematic section

4. Refresh the page. That's it — the video fades in over the image automatically. If you skip this step entirely, the site still looks complete with the static images, so there's no rush.

### How the fallback works

`frontend/js/motion.js` does a `HEAD` request for each video file before ever touching the `<video>` element. If the file isn't there (404), the section just keeps its CSS background image — visitors never see a broken player or a flash of black. If it is there, the video fades in over 1.2s and loops silently. Users with "reduce motion" turned on in their OS never get video at all, by design.

## Scroll Animation

Sections and product cards now fade/slide into view as you scroll (see `frontend/js/motion.js`, class `.reveal`). This is on by default and respects `prefers-reduced-motion`.



- The database is real (SQLite), not mocked — orders, users, and stock all persist across restarts.
- Checkout payment is a placeholder (no real payment gateway is wired up), since Task 1 only calls for order processing, not payment integration.
- All UI is hand-built CSS — no Bootstrap/Tailwind — matching the "premium/exclusive" direction rather than the basic template look.

## Luxury Redesign (this pass)

The frontend was redesigned into a premium ecommerce experience in the spirit of Aesop, Rimowa, Rolex, COS, and Saint Laurent — **no backend routes, database schema, or auth logic were touched**, so everything that worked before (register, login, cart, checkout, order history, stock decrement) still works exactly the same way.

**Design system** (`frontend/css/style.css`, rewritten):
- Palette: charcoal `#111111`, warm white `#F9F9F7`, soft gray `#F1F1F1`, gold accent `#C8A96A`, ink `#222222`.
- Type: Cormorant Garamond (display/serif headings) + Inter (body) + IBM Plex Mono (prices/SKUs/labels).
- Rounded 16–20px cards, layered shadows, floating hover states, image zoom on hover, 100px-radius pill buttons with a gold hover border and a gold spinner loading state.

**New homepage sections** (`index.html`): full-screen cinematic hero with slow zoom + parallax + scroll cue, trust strip, Featured Collection, "Crafted to Last" value strip, Brand Story (editorial split), Materials & Quality cinematic break, press/awards strip, Testimonials, full Catalog, Lifestyle Gallery, Instagram-inspired gallery, FAQ accordion, and a styled Newsletter section.

**Navigation** (`js/chrome.js`): glassmorphism sticky header, mega menu, minimal full-screen search, wishlist icon + counter, animated cart badge, account dropdown.

**Product cards** (`js/home.js`, `js/product.js`): New/Sale/low-stock badges, star ratings, wishlist heart, Quick View modal, magnetic Add to Cart.

**Product page**: sticky buy box, tabbed Description/Specifications/Shipping & Warranty/Reviews, related products rail, recently-viewed rail (stored in `localStorage`).

**Cart**: free-shipping progress bar, coupon field (demo code `BELMORE10`), gift-wrap checkbox, "Complete the Look" upsell rail, empty-cart illustration.

**Checkout & orders**: step indicator, secure-payment badges, animated success check on order confirmation.

A few of these (star ratings, wishlist, coupon, reviews, recently viewed) are presentation-layer only, since the original schema has no `reviews`/`wishlist` tables — they're clearly marked as such in the code (see the comments in `home.js`/`product.js`/`cart.js`) so a real implementation knows exactly what to wire up server-side later.
=======
# Belmore--a-full-stack-e-commerce-website
Belmore — a premium full-stack luxury leather goods e-commerce platform. Built with Node.js, Express, and SQLite on the backend, featuring JWT authentication and bcrypt security. The frontend uses vanilla JS with GSAP/ScrollTrigger animations, glassmorphism UI, and magnetic buttons for a polished, animation-rich shopping experience.
>>>>>>> 1a33fb17d797030483d2289910a6b69a574f3240
