// Shared frontend helpers: auth state + API calls.
const API_BASE = '/api';

const Auth = {
  getToken() { return localStorage.getItem('fb_token'); },
  getUser() {
    const raw = localStorage.getItem('fb_user');
    return raw ? JSON.parse(raw) : null;
  },
  set(token, user) {
    localStorage.setItem('fb_token', token);
    localStorage.setItem('fb_user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('fb_token');
    localStorage.removeItem('fb_user');
  },
  isLoggedIn() { return !!this.getToken(); },
  isAdmin() {
    const u = this.getUser();
    return u && u.role === 'admin';
  },
};

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = Auth.getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(API_BASE + path, { ...options, headers });
  let data = null;
  try { data = await res.json(); } catch (_) { /* no body */ }

  if (!res.ok) {
    const msg = (data && data.error) || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Render the navbar based on auth state. Pass the active page key.
function renderNav(active) {
  const user = Auth.getUser();
  const links = [];
  links.push(`<a href="/index.html"${active === 'home' ? ' style="color:var(--primary)"' : ''}>Search Flights</a>`);
  if (Auth.isLoggedIn()) {
    links.push(`<a href="/orders.html"${active === 'orders' ? ' style="color:var(--primary)"' : ''}>My Orders</a>`);
    if (Auth.isAdmin()) {
      links.push(`<a href="/admin/index.html">Admin</a>`);
    }
    links.push(`<span class="nav-user">${escapeHtml(user.username)}</span>`);
    links.push(`<a href="#" id="logout-link">Logout</a>`);
  } else {
    links.push(`<a href="/login.html"${active === 'login' ? ' style="color:var(--primary)"' : ''}>Login</a>`);
    links.push(`<a href="/register.html"${active === 'register' ? ' style="color:var(--primary)"' : ''}>Register</a>`);
  }

  const nav = document.createElement('div');
  nav.className = 'navbar';
  nav.innerHTML = `
    <a href="/index.html" class="brand">✈ FlightBooking</a>
    <div class="nav-links">${links.join('')}</div>
  `;
  document.body.prepend(nav);

  const logout = document.getElementById('logout-link');
  if (logout) {
    logout.addEventListener('click', (e) => {
      e.preventDefault();
      Auth.clear();
      window.location.href = '/index.html';
    });
  }
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleString('en-GB', {
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}
