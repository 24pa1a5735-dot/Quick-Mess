/* QuickMess web UI — clean, calm, mobile-first frontend talking to Spring Boot REST API. */

const API = '/api';
let token = sessionStorage.getItem('ce_token') || null;
let user = safeParseUser(sessionStorage.getItem('ce_user'));
let sessionEpoch = 0;

let canteens = [];
let menu = [];
let cart = {};              // menuItemId -> quantity
let myOrders = [];
let mySubs = [];
let staffOrders = [];
let walletBalance = 0;
let pendingPayment = null;  // { mode: 'TOPUP' | 'ORDER', amount, ... }
let selectedPayMethod = 'UPI';

let categoryFilter = 'ALL';
let staffFilter = 'ALL';
let currentStudentTab = 'menu';

/* ---------- helpers ---------- */
function $(id) {
  return document.getElementById(id);
}

function safeParseUser(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inr(n) {
  return '₹' + Number(n || 0).toFixed(0);
}

const FOOD_PHOTOS = {
  veg_biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
  chicken_biryani: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80',
  dosa: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=600&q=80',
  idli: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&q=80',
  fried_rice: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80',
  noodles: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80',
  manchuria: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80',
  samosa: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
  coffee: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
  combo: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
  paneer: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
  pizza: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80',
  tea: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=600&q=80',
  sandwich: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80',
  pasta: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&q=80',
  fries: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80',
  momos: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80',
  roll: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80',
  paratha: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=600&q=80',
  chicken_curry: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=80',
  egg: 'https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=600&q=80',
  juice: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=600&q=80',
  milkshake: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80',
  cake: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=80',
  ice_cream: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80',
  salad: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
  pav_bhaji: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=600&q=80',
  BEVERAGES: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
  SNACKS: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
  NON_VEG: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80',
  COMBO: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
  VEG: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80'
};

function getFoodFallbackSvg(name) {
  const letter = esc((name || 'F').trim().charAt(0).toUpperCase());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160"><rect width="240" height="160" fill="#F3EFEA"/><circle cx="120" cy="80" r="42" fill="#3F6212" opacity="0.14"/><text x="120" y="92" font-family="sans-serif" font-size="38" font-weight="700" text-anchor="middle" fill="#3F6212">${letter}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function getFoodImage(name, category, imageUrl) {
  if (imageUrl) return imageUrl;
  const n = (name || '').toLowerCase();
  const match = menu.find(m => m.name && m.name.toLowerCase() === n);
  if (match && match.imageUrl) return match.imageUrl;

  if ((n.includes('chicken') || n.includes('mutton') || n.includes('egg')) && n.includes('biryani')) return FOOD_PHOTOS.chicken_biryani;
  if (n.includes('biryani') || n.includes('pulao')) return FOOD_PHOTOS.veg_biryani;
  if (n.includes('idli') || n.includes('vada')) return FOOD_PHOTOS.idli;
  if (n.includes('dosa') || n.includes('uttapam')) return FOOD_PHOTOS.dosa;
  if (n.includes('fried rice')) return FOOD_PHOTOS.fried_rice;
  if (n.includes('noodle') || n.includes('maggi') || n.includes('hakka') || n.includes('chowmein')) return FOOD_PHOTOS.noodles;
  if (n.includes('pasta') || n.includes('macaroni') || n.includes('spaghetti')) return FOOD_PHOTOS.pasta;
  if (n.includes('sandwich') || n.includes('toast') || n.includes('sub')) return FOOD_PHOTOS.sandwich;
  if (n.includes('burger')) return FOOD_PHOTOS.burger;
  if (n.includes('pizza')) return FOOD_PHOTOS.pizza;
  if (n.includes('momo') || n.includes('dumpling')) return FOOD_PHOTOS.momos;
  if (n.includes('fries') || n.includes('french') || n.includes('wedges')) return FOOD_PHOTOS.fries;
  if (n.includes('roll') || n.includes('wrap') || n.includes('frankie') || n.includes('shawarma')) return FOOD_PHOTOS.roll;
  if (n.includes('manchur') || n.includes('chilli') || n.includes('gobi')) return FOOD_PHOTOS.manchuria;
  if (n.includes('samosa') || n.includes('pakora') || n.includes('puff') || n.includes('kachori') || n.includes('cutlet')) return FOOD_PHOTOS.samosa;
  if (n.includes('paratha') || n.includes('roti') || n.includes('naan') || n.includes('chapati') || n.includes('chole') || n.includes('bhature') || n.includes('puri')) return FOOD_PHOTOS.paratha;
  if (n.includes('pav bhaji') || n.includes('vada pav')) return FOOD_PHOTOS.pav_bhaji;
  if (n.includes('paneer')) return FOOD_PHOTOS.paneer;
  if (n.includes('omelette') || n.includes('egg')) return FOOD_PHOTOS.egg;
  if (n.includes('chicken') || n.includes('tikka') || n.includes('kebab') || n.includes('curry')) return FOOD_PHOTOS.chicken_curry;
  if (n.includes('salad')) return FOOD_PHOTOS.salad;
  if (n.includes('coffee') || n.includes('espresso') || n.includes('latte') || n.includes('cappuccino')) return FOOD_PHOTOS.coffee;
  if (n.includes('tea') || n.includes('chai')) return FOOD_PHOTOS.tea;
  if (n.includes('shake') || n.includes('lassi') || n.includes('smoothie') || n.includes('cold coffee')) return FOOD_PHOTOS.milkshake;
  if (n.includes('juice') || n.includes('lemon') || n.includes('nimbu') || n.includes('soda') || n.includes('cola')) return FOOD_PHOTOS.juice;
  if (n.includes('ice cream') || n.includes('sundae') || n.includes('kulfi')) return FOOD_PHOTOS.ice_cream;
  if (n.includes('cake') || n.includes('pastry') || n.includes('brownie') || n.includes('gulab') || n.includes('sweet')) return FOOD_PHOTOS.cake;
  if (n.includes('combo') || n.includes('thali') || n.includes('meal') || n.includes('rice')) return FOOD_PHOTOS.combo;

  if (category && FOOD_PHOTOS[category]) return FOOD_PHOTOS[category];
  if (match && FOOD_PHOTOS[match.category]) return FOOD_PHOTOS[match.category];
  return FOOD_PHOTOS.VEG;
}

function renderOrderItemsChips(items) {
  return `<div class="order-items-grid">${items.map(i => `
    <span class="order-item-chip">
      <img class="order-item-thumb" src="${getFoodImage(i.menuItemName)}" alt="${esc(i.menuItemName)}" onerror="this.onerror=null;this.src='${getFoodFallbackSvg(i.menuItemName)}'">
      <span>${esc(i.menuItemName)} × ${i.quantity}</span>
    </span>`).join('')}</div>`;
}

function isTokenExpired(jwt) {
  if (!jwt || typeof jwt !== 'string') return true;
  const parts = jwt.split('.');
  if (parts.length !== 3) return true;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    const payload = JSON.parse(json);
    if (!payload.exp) return false;
    return payload.exp * 1000 <= Date.now() + 5000;
  } catch (e) {
    return true;
  }
}

let toastTimer;
function toast(msg, kind) {
  const t = $('toast');
  if (!t || !msg) return;
  t.textContent = msg;
  t.className = 'toast' + (kind ? ' ' + kind : '');
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3600);
}

class StaleSessionError extends Error {
  constructor() {
    super('Session changed');
    this.isStale = true;
  }
}

async function api(path, options) {
  const isAuthCall = path.startsWith('/auth/');
  const reqEpoch = sessionEpoch;
  const headers = {
    'Content-Type': 'application/json',
    ...(!isAuthCall && token ? { Authorization: 'Bearer ' + token } : {}),
    ...((options && options.headers) || {})
  };

  const res = await fetch(API + path, {
    ...(options || {}),
    headers
  });

  // Ignore responses from a previous login/logout epoch so switching accounts
  // never triggers a false "Session expired" on the new session.
  if (reqEpoch !== sessionEpoch && !isAuthCall) {
    throw new StaleSessionError();
  }

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    /* empty body */
  }

  if (res.status === 401 || res.status === 403) {
    if (isAuthCall) {
      const authMsg = (data && (data.message || data.error)) || 'Invalid email or password.';
      throw new Error(authMsg);
    }
    if (!token || isTokenExpired(token) || res.status === 401) {
      logout(true);
      throw new Error('Session expired — please log in again.');
    }
    throw new Error((data && (data.message || data.error)) || 'You do not have permission for this action.');
  }

  if (!res.ok) {
    const msg = (data && (data.message || data.error)) || ('Request failed (' + res.status + ')');
    throw new Error(msg);
  }
  return data;
}

function showScreen(name) {
  ['auth', 'student', 'staff', 'admin'].forEach(s => {
    $('screen-' + s).classList.toggle('hidden', s !== name);
  });
  $('logoutBtn').classList.toggle('hidden', name === 'auth');
  $('userChip').classList.toggle('hidden', name === 'auth');
  if (user && name !== 'auth') {
    const roleLabel = user.role === 'CANTEEN_STAFF' ? 'Staff' : user.role.charAt(0) + user.role.slice(1).toLowerCase();
    $('userChip').textContent = user.name + ' · ' + roleLabel;
  }
}

/* ---------- auth ---------- */
function togglePassword(inputId, btn) {
  const input = $(inputId);
  if (!input) return;
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  btn.innerHTML = show
    ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
    : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
}

function showAuthTab(tab) {
  $('tabLogin').classList.toggle('active', tab === 'login');
  $('tabRegister').classList.toggle('active', tab === 'register');
  $('loginForm').classList.toggle('hidden', tab !== 'login');
  $('registerForm').classList.toggle('hidden', tab !== 'register');
}

function clearStoredSession() {
  token = null;
  user = null;
  cart = {};
  myOrders = [];
  mySubs = [];
  staffOrders = [];
  walletBalance = 0;
  pendingPayment = null;
  sessionStorage.removeItem('ce_token');
  sessionStorage.removeItem('ce_user');
}

function afterLogin(auth) {
  sessionEpoch++;
  token = auth.token;
  user = {
    userId: auth.userId,
    name: auth.name,
    email: auth.email,
    role: auth.role
  };
  cart = {};
  pendingPayment = null;
  sessionStorage.setItem('ce_token', token);
  sessionStorage.setItem('ce_user', JSON.stringify(user));
  routeByRole();
}

async function doLogin(e) {
  e.preventDefault();
  const btn = $('loginSubmitBtn');
  btn.disabled = true;
  try {
    const auth = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: $('loginEmail').value.trim(),
        password: $('loginPassword').value
      })
    });
    afterLogin(auth);
    toast('Welcome back, ' + auth.name + '!', 'ok');
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
  return false;
}

async function doRegister(e) {
  e.preventDefault();
  const btn = $('registerSubmitBtn');
  btn.disabled = true;
  try {
    const auth = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: $('regName').value.trim(),
        email: $('regEmail').value.trim(),
        phone: $('regPhone').value.trim() || null,
        password: $('regPassword').value,
        role: $('regRole').value || 'STUDENT'
      })
    });
    afterLogin(auth);
    toast('Account created — welcome, ' + auth.name + '!', 'ok');
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
  return false;
}

async function demoLogin(email) {
  try {
    const auth = await api('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ email, password: 'password123' })
    });
    afterLogin(auth);
    toast('Signed in as ' + auth.name, 'ok');
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

function routeByRole() {
  if (!user || !token || isTokenExpired(token)) {
    clearStoredSession();
    return showScreen('auth');
  }
  if (user.role === 'STUDENT') {
    showScreen('student');
    showStudentTab('menu');
    loadStudent();
  } else if (user.role === 'CANTEEN_STAFF') {
    showScreen('staff');
    loadStaff();
  } else if (user.role === 'ADMIN') {
    showScreen('admin');
    loadAdmin();
  } else {
    showScreen('auth');
  }
}

function logout(silent) {
  sessionEpoch++;
  clearStoredSession();
  $('txList').classList.add('hidden');
  $('topupPanel').classList.add('hidden');
  $('paymentSection').classList.add('hidden');
  showScreen('auth');
  if (!silent) toast('Logged out.');
}

/* ---------- student navigation ---------- */
function showStudentTab(tab) {
  currentStudentTab = tab;
  $('stuTabMenu').classList.toggle('active', tab === 'menu');
  $('stuTabOrders').classList.toggle('active', tab === 'orders');
  $('stuTabPasses').classList.toggle('active', tab === 'passes');
  $('stuTabProfile').classList.toggle('active', tab === 'profile');

  $('stuPanelMenu').classList.toggle('hidden', tab !== 'menu');
  $('stuPanelOrders').classList.toggle('hidden', tab !== 'orders');
  $('stuPanelPasses').classList.toggle('hidden', tab !== 'passes');
  $('stuPanelProfile').classList.toggle('hidden', tab !== 'profile');

  if (tab === 'profile') renderProfileStats();
}

/* ---------- student: menu + cart ---------- */
async function loadStudent() {
  try {
    canteens = await api('/canteens');
    const sel = $('canteenSelect');
    sel.innerHTML = canteens
      .map(c => `<option value="${c.id}">${esc(c.name)} — ${esc(c.location)}</option>`)
      .join('');
    await Promise.all([loadWallet(), loadMenu(), loadMyOrders(), loadPlans(), loadProfile()]);
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

async function onCanteenChange() {
  cart = {};
  renderCart();
  await loadMenu();
}

async function loadMenu() {
  const id = $('canteenSelect').value;
  if (!id) return;
  menu = await api('/canteens/' + id + '/menu');
  renderMenu();
}

function setCategoryFilter(cat) {
  categoryFilter = cat;
  const pills = $('categoryFilters').querySelectorAll('.filter-pill');
  const order = ['ALL', 'VEG', 'NON_VEG', 'SNACKS', 'BEVERAGES', 'COMBO'];
  pills.forEach((btn, idx) => btn.classList.toggle('active', order[idx] === cat));
  renderMenu();
}

function formatCategory(cat) {
  if (cat === 'NON_VEG') return 'Non-Veg';
  if (cat === 'VEG') return 'Veg';
  return cat.charAt(0) + cat.slice(1).toLowerCase();
}

function renderMenu() {
  const query = ($('menuSearch').value || '').trim().toLowerCase();
  const filtered = menu.filter(m => {
    const matchCat = categoryFilter === 'ALL' || m.category === categoryFilter;
    const matchText = !query || m.name.toLowerCase().includes(query) || (m.description || '').toLowerCase().includes(query);
    return matchCat && matchText;
  });

  $('menuGrid').innerHTML = filtered.map(m => {
    const qty = cart[m.id] || 0;
    return `
      <div class="menu-card ${m.available ? '' : 'unavailable'}">
        <div class="menu-img-wrap">
          <img class="menu-img" src="${getFoodImage(m.name, m.category)}" alt="${esc(m.name)}" loading="lazy" onerror="this.onerror=null;this.src='${getFoodFallbackSvg(m.name)}'">
        </div>
        <div class="menu-card-top">
          <div class="name">${esc(m.name)}</div>
          <span class="badge badge-${esc(m.category)}">${esc(formatCategory(m.category))}</span>
        </div>
        <div class="desc">${esc(m.description || 'Freshly prepared at the canteen.')}</div>
        <div class="menu-meta">
          <span>Prep: ~${m.prepTimeMinutes} min</span>
          <span class="avail-tag ${m.available ? 'in' : 'out'}">${m.available ? 'Available' : 'Sold out'}</span>
        </div>
        <div class="price-row">
          <span class="price">${inr(m.price)}</span>
          ${m.available ? (qty > 0 ? `
            <div class="qty-row">
              <button class="qty-btn" type="button" aria-label="Decrease quantity" onclick="changeQty(${m.id}, -1)">−</button>
              <span class="qty-val">${qty}</span>
              <button class="qty-btn" type="button" aria-label="Increase quantity" onclick="changeQty(${m.id}, 1)">+</button>
            </div>
          ` : `
            <button class="btn btn-soft btn-small" type="button" onclick="changeQty(${m.id}, 1)">Add to cart</button>
          `) : ''}
        </div>
      </div>`;
  }).join('') || '<div class="card muted">No dishes match your filter.</div>';

  renderCart();
}

function changeQty(id, delta) {
  cart[id] = Math.max(0, (cart[id] || 0) + delta);
  if (cart[id] === 0) delete cart[id];
  renderMenu();
}

function clearCart() {
  cart = {};
  renderMenu();
}

function renderCart() {
  const ids = Object.keys(cart);
  const box = $('cartItems');
  const clearBtn = $('clearCartBtn');

  if (!ids.length) {
    box.innerHTML = '<p class="muted">Your cart is empty. Tap "Add to cart" on any dish above.</p>';
    $('cartSummary').classList.add('hidden');
    clearBtn.classList.add('hidden');
    return;
  }

  clearBtn.classList.remove('hidden');
  let total = 0;
  box.innerHTML = ids.map(id => {
    const m = menu.find(x => String(x.id) === String(id));
    if (!m) return '';
    const line = Number(m.price) * cart[id];
    total += line;
    return `
      <div class="cart-line">
        <span class="cart-item-left">
          <img class="item-thumb" src="${getFoodImage(m.name, m.category)}" alt="${esc(m.name)}" onerror="this.onerror=null;this.src='${getFoodFallbackSvg(m.name)}'">
          <span><b>${esc(m.name)}</b> × ${cart[id]}</span>
        </span>
        <span class="cart-line-right">
          <span>${inr(line)}</span>
          <button class="btn btn-ghost btn-small" type="button" onclick="changeQty(${m.id}, -1)">Remove 1</button>
        </span>
      </div>`;
  }).join('');

  const fee = total * 0.10;
  $('cartTotal').textContent = inr(total);
  $('cartFee').textContent = inr(fee);
  $('cartGrand').textContent = inr(total + fee);
  $('cartSummary').classList.remove('hidden');
}

async function placeOrder() {
  const items = Object.entries(cart).map(([menuItemId, quantity]) => ({
    menuItemId: Number(menuItemId),
    quantity
  }));
  if (!items.length) return toast('Your cart is empty.', 'error');

  openOrderPayment(items);
}

/* ---------- student: orders, wallet, passes ---------- */
function renderStepper(status) {
  if (status === 'CANCELLED') {
    return '<div class="cancelled-note">Order cancelled — amount refunded to your wallet.</div>';
  }
  const steps = [
    { key: 'PLACED', label: 'Placed' },
    { key: 'PREPARING', label: 'Preparing' },
    { key: 'READY', label: 'Ready' },
    { key: 'PICKED_UP', label: 'Picked up' }
  ];
  const idx = steps.findIndex(s => s.key === status);
  return `
    <div class="stepper" aria-label="Order progress">
      ${steps.map((s, i) => {
        const cls = i < idx ? 'done' : i === idx ? 'current' : '';
        const mark = i < idx ? '✓' : (i + 1);
        return `
          <div class="step ${cls}">
            <div class="step-dot">${mark}</div>
            <div class="step-label">${s.label}</div>
          </div>`;
      }).join('')}
    </div>`;
}

function formatStatusLabel(status) {
  return status.replace('_', ' ');
}

async function loadMyOrders() {
  myOrders = await api('/orders/my');
  const activeOrders = myOrders.filter(o => o.status !== 'PICKED_UP' && o.status !== 'CANCELLED');
  const badge = $('activeOrdersBadge');
  badge.textContent = activeOrders.length;
  badge.classList.toggle('hidden', activeOrders.length === 0);

  const banner = $('latestOrderBanner');
  if (activeOrders.length > 0) {
    const latest = activeOrders[0];
    banner.innerHTML = `
      <div>
        <b>Active order · Token #${latest.tokenNumber}</b>
        <span class="muted small"> · ${esc(formatStatusLabel(latest.status))} · ${esc(latest.pickupSlot || '')}</span>
      </div>
      <button class="btn btn-soft btn-small" type="button" onclick="showStudentTab('orders')">Track order</button>`;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }

  $('myOrders').innerHTML = myOrders.map(o => `
    <div class="order-card">
      <div class="order-top">
        <span class="token">Token #${o.tokenNumber}</span>
        <span class="status-pill status-${esc(o.status)}">${esc(formatStatusLabel(o.status))}</span>
      </div>
      <p class="muted small">${esc(o.canteenName)} · Slot ${esc(o.pickupSlot || '—')} · ${new Date(o.orderTime).toLocaleString()}</p>
      ${renderOrderItemsChips(o.items)}
      <p class="small">
        <b>${inr(o.totalAmount)}</b>
        <span class="muted">(${o.paymentMethod === 'MEAL_CREDIT' ? 'Meal credit' : 'Wallet'} · fee ${inr(o.platformFee)})</span>
      </p>
      ${renderStepper(o.status)}
      ${o.status === 'PICKED_UP' ? `
        <div class="rating-row">
          <span class="small muted">Rate this order:</span>
          ${[1, 2, 3, 4, 5].map(s => `<button class="rate-btn" type="button" onclick="rateOrder(${o.id}, ${s})">${s} ★</button>`).join('')}
        </div>` : ''}
    </div>`).join('') || '<div class="card muted">You have not placed any orders yet.</div>';
}

async function rateOrder(id, stars) {
  try {
    await api('/orders/' + id + '/rate', {
      method: 'POST',
      body: JSON.stringify({ stars, comment: '' })
    });
    toast('Thanks for rating ' + stars + ' ★!', 'ok');
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

async function loadWallet() {
  const w = await api('/wallet');
  walletBalance = Number(w.balance || 0);
  $('walletBalance').textContent = inr(walletBalance);
}

function toggleTopupPanel() {
  $('topupPanel').classList.toggle('hidden');
}

function quickTopup(amount) {
  openWalletPayment(amount);
}

function openCustomTopupPayment() {
  const amount = Number($('topupAmount').value);
  if (!amount || amount < 1) return toast('Enter an amount of at least ₹1.', 'error');
  $('topupPanel').classList.add('hidden');
  openWalletPayment(amount);
}

function openWalletPayment(amount) {
  pendingPayment = { mode: 'TOPUP', amount: Number(amount) };
  $('paymentTitle').textContent = 'Add Money to Wallet';
  $('paymentSummary').innerHTML = `
    <div class="pay-sum-row"><span>Action</span><b>Wallet Top-up</b></div>
    <div class="pay-sum-row"><span>Current wallet balance</span><span>${inr(walletBalance)}</span></div>
    <div class="pay-sum-row pay-sum-total"><span>Amount to pay</span><span>${inr(amount)}</span></div>`;

  $('payTabWallet').classList.add('hidden');
  $('payTabUpi').classList.remove('hidden');
  $('payTabCard').classList.remove('hidden');
  $('payTabNet').classList.remove('hidden');

  selectPaymentMethod('UPI');
  $('paymentSection').classList.remove('hidden');
  $('paymentSection').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function openOrderPayment(items) {
  let subtotal = 0;
  let itemCount = 0;
  items.forEach(i => {
    const m = menu.find(x => Number(x.id) === Number(i.menuItemId));
    if (m) {
      subtotal += Number(m.price) * i.quantity;
      itemCount += i.quantity;
    }
  });
  const fee = subtotal * 0.10;
  const grandTotal = subtotal + fee;
  const useMealCredit = $('useMealCredit').checked;
  const pickupSlot = $('pickupSlot').value;
  const canteenId = Number($('canteenSelect').value);

  pendingPayment = {
    mode: 'ORDER',
    amount: grandTotal,
    subtotal,
    fee,
    canteenId,
    pickupSlot,
    useMealCredit,
    items
  };

  $('paymentTitle').textContent = 'Order Payment';
  $('paymentSummary').innerHTML = `
    <div class="pay-sum-row"><span>Items (${itemCount})</span><span>${inr(subtotal)}</span></div>
    <div class="pay-sum-row"><span>Platform fee (10%)</span><span>${inr(fee)}</span></div>
    <div class="pay-sum-row"><span>Pickup slot</span><span>${esc(pickupSlot)}</span></div>
    <div class="pay-sum-row pay-sum-total"><span>${useMealCredit ? 'Pay with Meal Pass' : 'Total to pay'}</span><span>${useMealCredit ? '1 Meal Credit' : inr(grandTotal)}</span></div>`;

  if (useMealCredit) {
    $('payTabWallet').classList.remove('hidden');
    $('payTabUpi').classList.add('hidden');
    $('payTabCard').classList.add('hidden');
    $('payTabNet').classList.add('hidden');
    $('payTabWallet').querySelector('span').textContent = 'Meal Pass Credit';
    $('payWalletBalHint').textContent = '1 credit will be used';
    $('payWalletNote').textContent = 'Your order will be paid using 1 meal credit from your active meal pass.';
    selectPaymentMethod('WALLET');
  } else {
    $('payTabWallet').classList.remove('hidden');
    $('payTabUpi').classList.remove('hidden');
    $('payTabCard').classList.remove('hidden');
    $('payTabNet').classList.remove('hidden');
    $('payTabWallet').querySelector('span').textContent = 'QuickMess Wallet';
    $('payWalletBalHint').textContent = 'Balance: ' + inr(walletBalance);
    $('payWalletNote').textContent = walletBalance >= grandTotal
      ? `Sufficient balance (${inr(walletBalance)} available).`
      : `Low balance (${inr(walletBalance)} available). Select UPI, Card, or Net Banking to pay directly.`;
    selectPaymentMethod(walletBalance >= grandTotal ? 'WALLET' : 'UPI');
  }

  $('paymentSection').classList.remove('hidden');
  $('paymentSection').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function selectPaymentMethod(method) {
  selectedPayMethod = method;
  const map = {
    WALLET: 'payTabWallet',
    UPI: 'payTabUpi',
    CARD: 'payTabCard',
    NETBANKING: 'payTabNet'
  };
  Object.entries(map).forEach(([k, id]) => {
    $(id).classList.toggle('active', k === method);
  });
  $('payFormWallet').classList.toggle('hidden', method !== 'WALLET');
  $('payFormUpi').classList.toggle('hidden', method !== 'UPI');
  $('payFormCard').classList.toggle('hidden', method !== 'CARD');
  $('payFormNet').classList.toggle('hidden', method !== 'NETBANKING');

  if (pendingPayment) {
    const btn = $('confirmPaymentBtn');
    if (pendingPayment.mode === 'TOPUP') {
      btn.textContent = `Pay ${inr(pendingPayment.amount)} & Add to Wallet`;
    } else if (pendingPayment.useMealCredit) {
      btn.textContent = 'Confirm Order with Meal Credit';
    } else {
      btn.textContent = `Pay ${inr(pendingPayment.amount)} & Place Order`;
    }
  }
}

function closePaymentSection() {
  pendingPayment = null;
  $('paymentSection').classList.add('hidden');
}

function getPaymentReference() {
  if (selectedPayMethod === 'UPI') {
    return ($('payUpiId').value || '').trim() || 'student@okhdfc';
  }
  if (selectedPayMethod === 'CARD') {
    const num = ($('payCardNum').value || '').replace(/\s+/g, '');
    const last4 = num.slice(-4) || '4242';
    return 'Card **** ' + last4;
  }
  if (selectedPayMethod === 'NETBANKING') {
    return 'NetBanking (' + ($('payBankSelect').value || 'SBI') + ')';
  }
  return 'QuickMess Wallet';
}

async function confirmPayment() {
  if (!pendingPayment) return;
  const btn = $('confirmPaymentBtn');
  btn.disabled = true;
  try {
    if (pendingPayment.mode === 'TOPUP') {
      const ref = getPaymentReference();
      const w = await api('/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ amount: pendingPayment.amount, upiId: ref })
      });
      walletBalance = Number(w.balance || 0);
      $('walletBalance').textContent = inr(walletBalance);
      $('topupAmount').value = '';
      toast(`Added ${inr(pendingPayment.amount)} to wallet (${ref})`, 'ok');
      closePaymentSection();
      if (!$('txList').classList.contains('hidden')) {
        $('txList').classList.add('hidden');
        await toggleTx();
      }
      return;
    }

    // ORDER mode
    if (!pendingPayment.useMealCredit && selectedPayMethod !== 'WALLET') {
      const ref = getPaymentReference();
      const w = await api('/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ amount: pendingPayment.amount, upiId: ref })
      });
      walletBalance = Number(w.balance || 0);
      $('walletBalance').textContent = inr(walletBalance);
    }

    const order = await api('/orders', {
      method: 'POST',
      body: JSON.stringify({
        canteenId: pendingPayment.canteenId,
        pickupSlot: pendingPayment.pickupSlot,
        useMealCredit: pendingPayment.useMealCredit,
        items: pendingPayment.items
      })
    });
    cart = {};
    $('useMealCredit').checked = false;
    closePaymentSection();
    renderMenu();
    toast(`Order placed! Token #${order.tokenNumber} · ${inr(order.totalAmount)}`, 'ok');
    await Promise.all([loadWallet(), loadMyOrders(), loadMySubs()]);
    showStudentTab('orders');
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

async function toggleTx() {
  const box = $('txList');
  if (!box.classList.contains('hidden')) {
    box.classList.add('hidden');
    return;
  }
  try {
    const txs = await api('/wallet/transactions');
    box.innerHTML = '<h3 style="margin-bottom:8px">Recent Wallet Transactions</h3>' + (txs.map(t => `
      <div class="tx-row">
        <div>
          <div>${esc(t.reason)}</div>
          <div class="muted small">${new Date(t.createdAt).toLocaleString()}</div>
        </div>
        <span class="${t.type === 'CREDIT' ? 'credit' : 'debit'}">${t.type === 'CREDIT' ? '+' : '−'} ${inr(t.amount)}</span>
      </div>`).join('') || '<p class="muted">No transactions yet.</p>');
    box.classList.remove('hidden');
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

async function loadPlans() {
  try {
    const plans = await api('/subscriptions/plans');
    $('plansGrid').innerHTML = plans.map(p => `
      <div class="plan-card">
        <h3>${esc(p.name)}</h3>
        <div class="plan-price">${inr(p.price)}</div>
        <p class="muted small">${p.mealsIncluded} meals · valid for ${p.durationDays} days</p>
        <button class="btn btn-primary" type="button" onclick="buyPlan(${p.id})">Buy meal pass</button>
      </div>`).join('');
    await loadMySubs();
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

async function loadMySubs() {
  mySubs = await api('/subscriptions/my');
  const activeSubs = mySubs.filter(s => s.active);
  $('mySubs').innerHTML = activeSubs.map(s => `
    <div class="sub-pill">
      <span>Active: ${esc(s.planName)}</span>
      <span>${s.mealsRemaining} meals left · till ${esc(s.endDate)}</span>
    </div>`).join('') || '<div class="card muted small">No active meal pass yet. Choose a plan below to get started.</div>';
}

async function buyPlan(planId) {
  try {
    const s = await api('/subscriptions/buy', {
      method: 'POST',
      body: JSON.stringify({ planId })
    });
    toast(`Meal pass activated! ${s.mealsRemaining} meals available.`, 'ok');
    await Promise.all([loadWallet(), loadMySubs()]);
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

/* ---------- student: profile ---------- */
function getInitials(name) {
  return (name || 'S').trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

function renderProfileStats() {
  $('profileStatWallet').textContent = inr(walletBalance);
  $('profileStatOrders').textContent = myOrders.length;
  const active = (mySubs || []).find(s => s.active);
  $('profileStatPass').textContent = active ? `${active.mealsRemaining} left` : 'None';
}

function applyProfileToUI(p) {
  $('profileAvatar').textContent = getInitials(p.name);
  $('profileDisplayName').textContent = p.name || 'Student';
  $('profileDisplayMeta').textContent = [p.email, p.phone, p.hostel].filter(Boolean).join(' · ');
  $('profileRoleBadge').textContent = p.role || 'STUDENT';
  $('profName').value = p.name || '';
  $('profEmail').value = p.email || '';
  $('profPhone').value = p.phone || '';
  $('profHostel').value = p.hostel || '';
  $('profAddress').value = p.address || '';
  renderProfileStats();
}

async function loadProfile() {
  const p = await api('/profile');
  applyProfileToUI(p);
}

async function saveProfile(e) {
  e.preventDefault();
  const btn = $('saveProfileBtn');
  btn.disabled = true;
  try {
    const p = await api('/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: $('profName').value.trim(),
        phone: $('profPhone').value.trim(),
        hostel: $('profHostel').value,
        address: $('profAddress').value.trim()
      })
    });
    if (user) {
      user.name = p.name;
      sessionStorage.setItem('ce_user', JSON.stringify(user));
      $('userChip').textContent = user.name + ' · Student';
    }
    applyProfileToUI(p);
    toast('Profile updated!', 'ok');
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
  return false;
}

/* ---------- staff ---------- */
async function loadStaff() {
  try {
    staffOrders = await api('/orders/canteen');
    renderStaffOrders();

    canteens = await api('/canteens');
    const first = canteens[0];
    const staffMenu = first ? await api('/canteens/' + first.id + '/menu') : [];
    menu = staffMenu;
    $('staffMenu').innerHTML = staffMenu.map(m => `
      <div class="menu-card ${m.available ? '' : 'unavailable'}">
        <div class="menu-img-wrap">
          <img class="menu-img" src="${getFoodImage(m.name, m.category)}" alt="${esc(m.name)}" loading="lazy" onerror="this.onerror=null;this.src='${getFoodFallbackSvg(m.name)}'">
        </div>
        <div class="menu-card-top">
          <div class="name">${esc(m.name)}</div>
          <span class="badge badge-${esc(m.category)}">${esc(formatCategory(m.category))}</span>
        </div>
        <div class="menu-meta">
          <span>Prep: ~${m.prepTimeMinutes} min</span>
          <span class="avail-tag ${m.available ? 'in' : 'out'}">${m.available ? 'In stock' : 'Sold out'}</span>
        </div>
        <div class="price-row">
          <span class="price">${inr(m.price)}</span>
          <div class="staff-actions">
            <button class="btn btn-small ${m.available ? 'btn-ghost' : 'btn-primary'}" type="button" onclick="toggleAvail(${m.id}, ${!m.available})">
              ${m.available ? 'Mark sold out' : 'Back in stock'}
            </button>
            <button class="btn btn-danger-ghost btn-small" type="button" onclick="deleteDish(${m.id})">Remove</button>
          </div>
        </div>
      </div>`).join('');
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

function setStaffFilter(status) {
  staffFilter = status;
  const pills = $('staffStatusFilters').querySelectorAll('.filter-pill');
  const order = ['ALL', 'PLACED', 'PREPARING', 'READY', 'PICKED_UP'];
  pills.forEach((btn, idx) => btn.classList.toggle('active', order[idx] === status));
  renderStaffOrders();
}

function renderStaffOrders() {
  const filtered = staffFilter === 'ALL' ? staffOrders : staffOrders.filter(o => o.status === staffFilter);
  $('staffOrders').innerHTML = filtered.map(o => `
    <div class="order-card">
      <div class="order-top">
        <span class="token">Token #${o.tokenNumber}</span>
        <span class="status-pill status-${esc(o.status)}">${esc(formatStatusLabel(o.status))}</span>
      </div>
      <p class="small"><b>${esc(o.studentName)}</b> · ${esc(o.canteenName)} · Slot ${esc(o.pickupSlot || '—')}</p>
      ${renderOrderItemsChips(o.items)}
      <p class="small muted">${inr(o.totalAmount)} · ${new Date(o.orderTime).toLocaleTimeString()}</p>
      <div class="order-actions">
        ${o.status === 'PLACED' ? `
          <button class="btn btn-primary btn-small" type="button" onclick="setStatus(${o.id}, 'PREPARING')">Start preparing</button>
          <button class="btn btn-danger-ghost btn-small" type="button" onclick="setStatus(${o.id}, 'CANCELLED')">Cancel & refund</button>
        ` : ''}
        ${o.status === 'PREPARING' ? `
          <button class="btn btn-primary btn-small" type="button" onclick="setStatus(${o.id}, 'READY')">Mark ready</button>
          <button class="btn btn-danger-ghost btn-small" type="button" onclick="setStatus(${o.id}, 'CANCELLED')">Cancel & refund</button>
        ` : ''}
        ${o.status === 'READY' ? `
          <button class="btn btn-primary btn-small" type="button" onclick="setStatus(${o.id}, 'PICKED_UP')">Mark picked up</button>
        ` : ''}
      </div>
    </div>`).join('') || '<div class="card muted">No orders in this view.</div>';
}

async function setStatus(id, status) {
  try {
    await api('/orders/' + id + '/status', {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    toast('Order updated to ' + formatStatusLabel(status), 'ok');
    await loadStaff();
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

async function toggleAvail(id, available) {
  try {
    await api('/menu/' + id + '/availability', {
      method: 'PATCH',
      body: JSON.stringify({ available })
    });
    toast(available ? 'Dish is back in stock.' : 'Dish marked sold out.', 'ok');
    await loadStaff();
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

async function addDish() {
  const name = $('newDishName').value.trim();
  const price = Number($('newDishPrice').value);
  if (!name || !price || price <= 0) return toast('Enter a valid dish name and price.', 'error');
  if (!canteens.length) return toast('No canteen loaded.', 'error');
  try {
    await api('/menu', {
      method: 'POST',
      body: JSON.stringify({
        canteenId: canteens[0].id,
        name,
        description: '',
        price,
        category: $('newDishCategory').value,
        prepTimeMinutes: Number($('newDishPrep').value) || 10,
        imageUrl: ($('newDishImage').value || '').trim() || null
      })
    });
    $('newDishName').value = '';
    $('newDishPrice').value = '';
    $('newDishPrep').value = '';
    $('newDishImage').value = '';
    toast('Dish added to the menu!', 'ok');
    await loadStaff();
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

async function deleteDish(id) {
  const item = menu.find(x => x.id === id);
  const name = item ? item.name : 'this dish';
  if (!confirm(`Remove "${name}" from the menu?`)) return;
  try {
    await api('/menu/' + id, { method: 'DELETE' });
    toast(`Removed "${name}" from the menu.`, 'ok');
    await loadStaff();
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

/* ---------- admin ---------- */
async function loadAdmin() {
  try {
    const [s, canteenList] = await Promise.all([
      api('/admin/stats'),
      api('/canteens')
    ]);
    const primaryCanteen = canteenList[0] || null;
    const canteenMenu = primaryCanteen ? await api('/canteens/' + primaryCanteen.id + '/menu') : [];

    const qualifyingOrders = Math.max(0, Number(s.totalOrdersToday || 0) - Number(s.cancelledToday || 0));
    const activeOrders = Math.max(0, qualifyingOrders - Number(s.pickedUpToday || 0));
    const totalItemsSold = (s.topItems || []).reduce((sum, t) => sum + Number(t.quantity || 0), 0);
    const rev = Number(s.revenueToday || 0);
    const comm = Number(s.commissionToday || 0);
    const grossVolume = rev + comm;
    const avgOrderVal = qualifyingOrders > 0 ? rev / qualifyingOrders : 0;
    const avgCommPerOrder = qualifyingOrders > 0 ? comm / qualifyingOrders : 0;
    const fulfillmentPct = s.totalOrdersToday > 0 ? Math.round((s.pickedUpToday / s.totalOrdersToday) * 100) : 0;

    $('adminStats').innerHTML = `
      <div class="stat-card">
        <div class="num">${s.totalOrdersToday}</div>
        <div class="lbl">Orders today</div>
        <div class="stat-sub">${activeOrders} in progress · ${s.pickedUpToday} picked up · ${s.cancelledToday} cancelled</div>
      </div>
      <div class="stat-card">
        <div class="num">${inr(rev)}</div>
        <div class="lbl">Food revenue today</div>
        <div class="stat-sub">Across ${qualifyingOrders} non-cancelled orders · avg ${inr(avgOrderVal)}/order</div>
      </div>
      <div class="stat-card">
        <div class="num">${inr(comm)}</div>
        <div class="lbl">Commission earned (10%)</div>
        <div class="stat-sub">10% of ${inr(rev)} food revenue · avg ${inr(avgCommPerOrder)}/order</div>
      </div>
      <div class="stat-card">
        <div class="num">${inr(grossVolume)}</div>
        <div class="lbl">Gross customer spend</div>
        <div class="stat-sub">Food (${inr(rev)}) + 10% fee (${inr(comm)}) across ${totalItemsSold} items</div>
      </div>
      <div class="stat-card">
        <div class="num">${fulfillmentPct}%</div>
        <div class="lbl">Completion rate</div>
        <div class="stat-sub">${s.pickedUpToday} of ${s.totalOrdersToday} orders picked up today</div>
      </div>`;

    const revPct = grossVolume > 0 ? ((rev / grossVolume) * 100).toFixed(1) : '90.9';
    const commPct = grossVolume > 0 ? ((comm / grossVolume) * 100).toFixed(1) : '9.1';

    $('adminBreakdown').innerHTML = `
      <h3>Commission & Revenue Breakdown</h3>
      <p class="muted small">How today's ${inr(comm)} commission was earned across ${qualifyingOrders} qualifying orders and ${totalItemsSold} items sold</p>
      <div class="breakdown-grid">
        <div class="breakdown-box">
          <div class="b-lbl">Qualifying orders</div>
          <div class="b-val">${qualifyingOrders} orders</div>
        </div>
        <div class="breakdown-box">
          <div class="b-lbl">Total items sold</div>
          <div class="b-val">${totalItemsSold} items</div>
        </div>
        <div class="breakdown-box">
          <div class="b-lbl">Avg order value</div>
          <div class="b-val">${inr(avgOrderVal)}</div>
        </div>
        <div class="breakdown-box">
          <div class="b-lbl">Avg commission / order</div>
          <div class="b-val">${inr(avgCommPerOrder)}</div>
        </div>
      </div>
      <div class="split-bar" aria-label="Revenue vs Commission split">
        <div class="split-rev" style="width:${revPct}%"></div>
        <div class="split-comm" style="width:${commPct}%"></div>
      </div>
      <div class="split-legend">
        <span><span class="legend-dot" style="background:var(--espresso)"></span>Canteen food revenue: <b>${inr(rev)}</b> (${revPct}%)</span>
        <span><span class="legend-dot" style="background:var(--accent)"></span>QuickMess 10% commission: <b>${inr(comm)}</b> (${commPct}%)</span>
      </div>`;

    const maxQty = Math.max(1, ...(s.topItems || []).map(t => Number(t.quantity || 0)));
    $('topItems').innerHTML = (s.topItems || []).map((t, idx) => {
      const matched = canteenMenu.find(m => m.name === t.name);
      const estRevenue = matched ? Number(matched.price) * Number(t.quantity) : null;
      const estComm = estRevenue != null ? estRevenue * 0.10 : null;
      const pct = Math.round((Number(t.quantity) / maxQty) * 100);
      return `
        <div class="top-item-row">
          <div class="top-item-head">
            <span><b>#${idx + 1}</b> ${esc(t.name)} ${matched ? `<span class="muted small">(${inr(matched.price)} each)</span>` : ''}</span>
            <span><b>${t.quantity} sold</b>${estRevenue != null ? ` · <span class="muted small">${inr(estRevenue)} food (+${inr(estComm)} fee)</span>` : ''}</span>
          </div>
          <div class="top-item-track"><div class="top-item-fill" style="width:${pct}%"></div></div>
        </div>`;
    }).join('') || '<p class="muted">No sales yet today.</p>';

    const availCount = canteenMenu.filter(m => m.available).length;
    const soldOutCount = canteenMenu.length - availCount;
    const vegCount = canteenMenu.filter(m => m.category === 'VEG').length;
    const nonVegCount = canteenMenu.filter(m => m.category === 'NON_VEG').length;
    const otherCatCount = canteenMenu.length - vegCount - nonVegCount;

    $('adminCanteenInfo').innerHTML = primaryCanteen ? `
      <h3>Canteen & Menu Health</h3>
      <p class="muted small">${esc(primaryCanteen.name)} · ${esc(primaryCanteen.location)}</p>
      <div class="canteen-meta-grid">
        <div class="meta-tile">
          <div class="m-lbl">Operating hours</div>
          <div class="m-val">${esc((primaryCanteen.openingTime || '08:00').slice(0, 5))} – ${esc((primaryCanteen.closingTime || '20:00').slice(0, 5))}</div>
        </div>
        <div class="meta-tile">
          <div class="m-lbl">Status</div>
          <div class="m-val">${primaryCanteen.active ? 'Open' : 'Closed'}</div>
        </div>
        <div class="meta-tile">
          <div class="m-lbl">Menu availability</div>
          <div class="m-val">${availCount} in stock · ${soldOutCount} sold out</div>
        </div>
        <div class="meta-tile">
          <div class="m-lbl">Menu mix (${canteenMenu.length} items)</div>
          <div class="m-val">${vegCount} Veg · ${nonVegCount} Non-Veg · ${otherCatCount} Other</div>
        </div>
      </div>` : '<h3>Canteen & Menu Health</h3><p class="muted">No canteen configured.</p>';
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

/* ---------- boot ---------- */
routeByRole();
