// Belmore — API layer
// Talks to the Express backend and manages the auth token in localStorage.

const API_BASE = '/api';

const Auth = {
  getToken() { return localStorage.getItem('belmore_token'); },
  setToken(token) { localStorage.setItem('belmore_token', token); },
  clearToken() { localStorage.removeItem('belmore_token'); },
  getUser() {
    const raw = localStorage.getItem('belmore_user');
    return raw ? JSON.parse(raw) : null;
  },
  setUser(user) { localStorage.setItem('belmore_user', JSON.stringify(user)); },
  clearUser() { localStorage.removeItem('belmore_user'); },
  isLoggedIn() { return !!this.getToken(); },
  logout() { this.clearToken(); this.clearUser(); window.location.href = '/index.html'; },
};

async function apiRequest(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }

  if (!res.ok) {
    const message = (data && data.error) || 'Something went wrong. Please try again.';
    throw new Error(message);
  }
  return data;
}

const Api = {
  register: (name, email, password) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  login: (email, password) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => apiRequest('/auth/me'),

  getProducts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/products${qs ? '?' + qs : ''}`);
  },
  getCategories: () => apiRequest('/products/categories'),
  getProduct: (slug) => apiRequest(`/products/${slug}`),

  getCart: () => apiRequest('/cart'),
  addToCart: (product_id, quantity = 1) =>
    apiRequest('/cart', { method: 'POST', body: JSON.stringify({ product_id, quantity }) }),
  updateCartItem: (cartItemId, quantity) =>
    apiRequest(`/cart/${cartItemId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
  removeCartItem: (cartItemId) =>
    apiRequest(`/cart/${cartItemId}`, { method: 'DELETE' }),

  placeOrder: (shipping) =>
    apiRequest('/orders', { method: 'POST', body: JSON.stringify(shipping) }),
  getOrders: () => apiRequest('/orders'),
  getOrder: (id) => apiRequest(`/orders/${id}`),
};

function formatPrice(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}
