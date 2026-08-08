// Belmore — login & register logic

function getNextUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('next') || '/index.html';
}

function showError(msg) {
  const el = document.getElementById('formError');
  el.textContent = msg;
  el.classList.add('show');
}

async function handleLogin(e) {
  e.preventDefault();
  document.getElementById('formError').classList.remove('show');
  const btn = document.getElementById('loginBtn');
  btn.disabled = true;
  btn.classList.add('is-loading');

  try {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const { token, user } = await Api.login(email, password);
    Auth.setToken(token);
    Auth.setUser(user);
    window.location.href = getNextUrl();
  } catch (err) {
    showError(err.message);
    btn.disabled = false;
    btn.classList.remove('is-loading');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  document.getElementById('formError').classList.remove('show');
  const btn = document.getElementById('registerBtn');
  btn.disabled = true;
  btn.classList.add('is-loading');

  try {
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const { token, user } = await Api.register(name, email, password);
    Auth.setToken(token);
    Auth.setUser(user);
    window.location.href = getNextUrl();
  } catch (err) {
    showError(err.message);
    btn.disabled = false;
    btn.classList.remove('is-loading');
  }
}

(function init() {
  renderHeader();
  renderFooter();

  const loginForm = document.getElementById('loginForm');
  if (loginForm) loginForm.addEventListener('submit', handleLogin);

  const registerForm = document.getElementById('registerForm');
  if (registerForm) registerForm.addEventListener('submit', handleRegister);
})();
