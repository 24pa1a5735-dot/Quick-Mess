/* QuickMess web UI — clean, calm, mobile-first frontend talking to Spring Boot REST API. */

const API = '/api';
let token = localStorage.getItem('ce_token') || null;
let user = safeParseUser(localStorage.getItem('ce_user'));
let sessionEpoch = 0;

let canteens = [];
let menu = [];
let cart = {};              // menuItemId -> quantity
let myOrders = [];
let mySubs = [];
let staffOrders = [];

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
  fried_rice: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80',
  manchuria: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80',
  samosa: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
  coffee: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
  combo: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
  paneer: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
  pizza: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80',
  tea: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=600&q=80',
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

function getFoodImage(name, category) {
  const n = (name || '').toLowerCase();
  if (n.includes('chicken') && n.includes('biryani')) return FOOD_PHOTOS.chicken_biryani;
  if (n.includes('biryani')) return FOOD_PHOTOS.veg_biryani;
  if (n.includes('dosa') || n.includes('idli')) return FOOD_PHOTOS.dosa;
  if (n.includes('fried rice') || n.includes('noodle')) return FOOD_PHOTOS.fried_rice;
  if (n.includes('manchur') || n.includes('chilli')) return FOOD_PHOTOS.manchuria;
  if (n.includes('samosa') || n.includes('pakora') || n.includes('puff')) return FOOD_PHOTOS.samosa;
  if (n.includes('coffee') || n.includes('espresso') || n.includes('latte')) return FOOD_PHOTOS.coffee;
  if (n.includes('tea') || n.includes('chai')) return FOOD_PHOTOS.tea;
  if (n.includes('combo') || n.includes('thali') || n.includes('meal')) return FOOD_PHOTOS.combo;
  if (n.includes('paneer') || n.includes('roll')) return FOOD_PHOTOS.paneer;
  if (n.includes('burger')) return FOOD_PHOTOS.burger;
  if (n.includes('pizza')) return FOOD_PHOTOS.pizza;
  if (category && FOOD_PHOTOS[category]) return FOOD_PHOTOS[category];
  const match = menu.find(m => m.name && m.name.toLowerCase() === n);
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
  localStorage.removeItem('ce_token');
  localStorage.removeItem('ce_user');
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
  localStorage.setItem('ce_token', token);
  localStorage.setItem('ce_user', JSON.stringify(user));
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
    const auth = await api('/auth/login', {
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
  showScreen('auth');
  if (!silent) toast('Logged out.');
}

/* ---------- student navigation ---------- */
function showStudentTab(tab) {
  currentStudentTab = tab;
  $('stuTabMenu').classList.toggle('active', tab === 'menu');
  $('stuTabOrders').classList.toggle('active', tab === 'orders');
  $('stuTabPasses').classList.toggle('active', tab === 'passes');

  $('stuPanelMenu').classList.toggle('hidden', tab !== 'menu');
  $('stuPanelOrders').classList.toggle('hidden', tab !== 'orders');
  $('stuPanelPasses').classList.toggle('hidden', tab !== 'passes');
}

/* ---------- student: menu + cart ---------- */
async function loadStudent() {
  try {
    canteens = await api('/canteens');
    const sel = $('canteenSelect');
    sel.innerHTML = canteens
      .map(c => `<option value="${c.id}">${esc(c.name)} — ${esc(c.location)}</option>`)
      .join('');
    await Promise.all([loadWallet(), loadMenu(), loadMyOrders(), loadPlans()]);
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

  const btn = $('placeOrderBtn');
  btn.disabled = true;
  try {
    const order = await api('/orders', {
      method: 'POST',
      body: JSON.stringify({
        canteenId: Number($('canteenSelect').value),
        pickupSlot: $('pickupSlot').value,
        useMealCredit: $('useMealCredit').checked,
        items
      })
    });
    cart = {};
    $('useMealCredit').checked = false;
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
  $('walletBalance').textContent = inr(w.balance);
}

function toggleTopupPanel() {
  $('topupPanel').classList.toggle('hidden');
}

async function quickTopup(amount) {
  try {
    const w = await api('/wallet/topup', {
      method: 'POST',
      body: JSON.stringify({ amount, upiId: 'student@okhdfc' })
    });
    $('walletBalance').textContent = inr(w.balance);
    toast('Added ' + inr(amount) + ' to wallet (mock UPI)', 'ok');
    if (!$('txList').classList.contains('hidden')) {
      $('txList').classList.add('hidden');
      await toggleTx();
    }
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
  }
}

async function topup() {
  const amount = Number($('topupAmount').value);
  if (!amount || amount < 1) return toast('Enter an amount of at least ₹1.', 'error');
  try {
    const w = await api('/wallet/topup', {
      method: 'POST',
      body: JSON.stringify({
        amount,
        upiId: $('topupUpi').value.trim() || 'student@okhdfc'
      })
    });
    $('walletBalance').textContent = inr(w.balance);
    $('topupAmount').value = '';
    toast('Wallet topped up — new balance ' + inr(w.balance) + ' (mock UPI)', 'ok');
    if (!$('txList').classList.contains('hidden')) {
      $('txList').classList.add('hidden');
      await toggleTx();
    }
  } catch (err) {
    if (!err.isStale) toast(err.message, 'error');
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
          <button class="btn btn-small ${m.available ? 'btn-ghost' : 'btn-primary'}" type="button" onclick="toggleAvail(${m.id}, ${!m.available})">
            ${m.available ? 'Mark sold out' : 'Back in stock'}
          </button>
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
        prepTimeMinutes: Number($('newDishPrep').value) || 10
      })
    });
    $('newDishName').value = '';
    $('newDishPrice').value = '';
    $('newDishPrep').value = '';
    toast('Dish added to the menu!', 'ok');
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
