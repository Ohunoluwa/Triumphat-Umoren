/* ==========================================================================
   TRIUMPHANT UMOREN LTD — LIVE CLOUD ADMIN ENGINE (admin.js)
   Supabase Auth + Private tu_orders + Public tu_store_state + Cloudinary
   ========================================================================== */

// 1. SUPABASE CLOUD CREDENTIALS (Matches index.js)
const SUPABASE_URL = 'https://dvdjxyampgfkbbbryhdb.supabase.co';
// Note: Legacy anon JWT keys are being deprecated by Supabase in early 2027.
// Swap this for your sb_publishable_... key from Settings -> API Keys when ready.
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2ZGp4eWFtcGdma2JiYnJ5aGRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NDgwMjIsImV4cCI6MjExMDIyNDAyMn0.aXio7ZJRvkJqPX6Gm8iwxEY_-foiZG4EGU11RpuCgu0';
const DB_STORAGE_KEY = 'TU_SHARED_DB_V1';
const STOREFRONT_CACHE_KEY = 'TU_STOREFRONT_CACHE_V1';
const THEME_STORAGE_KEY = 'TU_THEME_PREF';
const AUTH_SESSION_STORAGE = 'TU_ADMIN_AUTH_SESSION'; // cleared when this tab closes
const syncChannel = ('BroadcastChannel' in window) ? new BroadcastChannel('tu_atelier_sync') : null;

// 1b. VIDEO UPLOAD & AUTOMATIC CONVERSION (Cloudinary)
const CLOUDINARY_CLOUD_NAME = 'nxhivx7u';
const CLOUDINARY_UPLOAD_PRESET = 'Triumphant Umoren';
const CLOUDINARY_VIDEO_TRANSFORM = 'c_limit,w_1280,h_1280,f_mp4,vc_h264,ac_aac,q_auto';
const MAX_VIDEO_UPLOAD_MB = 100;
const VIDEO_CONVERT_TIMEOUT_MS = 8 * 60 * 1000;

const CLOUDINARY_DELETE_FUNCTION = 'delete-cloudinary-video';
const ADMIN_DELETE_KEY_STORAGE = 'TU_ADMIN_DELETE_KEY';

// Order emails go through FormSubmit to this address (same one the storefront uses),
// with the customer copied in. Keep it identical to COMPANY_EMAIL in index.js.
const COMPANY_EMAIL = 'triumphantumoren@gmail.com';
const EMAIL_TIMEOUT_MS = 12000;

function isCloudConfigured() {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_ANON_KEY.includes('PASTE_YOUR')
  );
}

// ==========================================================================
// 1c. SUPABASE AUTH SESSION MANAGER (sessionStorage + auto-refresh)
// ==========================================================================
let currentSession = null;
let isAdminUnlocked = false;
let activeRefreshPromise = null;
let adminPollTimer = null;

function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_STORAGE);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function saveAdminSession(data) {
  if (!data || !data.access_token) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt = typeof data.expires_at === 'number'
    ? data.expires_at
    : nowSec + Number(data.expires_in || 3600);
  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || '',
    expires_at: expiresAt,
    user: {
      id: data.user?.id || '',
      email: data.user?.email || ''
    }
  };
  currentSession = session;
  try {
    sessionStorage.setItem(AUTH_SESSION_STORAGE, JSON.stringify(session));
  } catch (_) {}
  return session;
}

function clearStoredSession() {
  currentSession = null;
  try {
    sessionStorage.removeItem(AUTH_SESSION_STORAGE);
  } catch (_) {}
}

function showAuthError(msg) {
  const el = document.getElementById('adminLoginError');
  if (!el) return;
  if (!msg) {
    el.textContent = '';
    el.style.display = 'none';
    return;
  }
  el.textContent = msg;
  el.style.display = 'block';
}

function toggleLoginPasswordVisibility() {
  const input = document.getElementById('adminLoginPassword');
  const btn = document.getElementById('adminLoginPwdToggleBtn');
  if (!input) return;
  const showing = input.type === 'text';
  input.type = showing ? 'password' : 'text';
  if (btn) btn.textContent = showing ? 'Show' : 'Hide';
}

async function refreshAdminSession() {
  if (activeRefreshPromise) return activeRefreshPromise;
  if (!currentSession || !currentSession.refresh_token) return null;

  activeRefreshPromise = (async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refresh_token: currentSession.refresh_token })
      });
      if (!res.ok) return null;
      const data = await res.json();
      return saveAdminSession(data);
    } catch (_) {
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

async function getValidAccessToken() {
  if (!currentSession || !currentSession.access_token) return '';
  const nowSec = Math.floor(Date.now() / 1000);
  if ((currentSession.expires_at || 0) - 60 <= nowSec) {
    const refreshed = await refreshAdminSession();
    return refreshed ? refreshed.access_token : '';
  }
  return currentSession.access_token;
}

async function authedFetch(url, options = {}, retried = false) {
  const token = await getValidAccessToken();
  if (!token) {
    lockAdminPortal('Your session expired. Please sign in again.');
    throw new Error('Authentication required');
  }

  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token}`,
    ...(options.headers || {})
  };

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401 && !retried) {
    const refreshed = await refreshAdminSession();
    if (refreshed) {
      return authedFetch(url, options, true);
    }
    lockAdminPortal('Your session expired. Please sign in again.');
    throw new Error('Session expired');
  }

  return res;
}

async function verifyAdminRole() {
  try {
    const res = await authedFetch(`${SUPABASE_URL}/rest/v1/rpc/is_tu_admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
    const result = await res.json();
    return { ok: result === true, reason: result === true ? '' : 'not-admin' };
  } catch (err) {
    return { ok: false, reason: err.message };
  }
}

function lockAdminPortal(errorMsg = '') {
  isAdminUnlocked = false;
  if (adminPollTimer) {
    clearInterval(adminPollTimer);
    adminPollTimer = null;
  }

  clearStoredSession();
  clearAdminDeleteKey(false);

  // Wipe private orders, pending uploads, forms, KPIs, and rendered markup from memory and DOM
  liveDB = JSON.parse(JSON.stringify(DEFAULT_SEED_DB));
  pendingProductDataUrl = '';
  pendingGalleryDataUrl = '';
  lastAdminGalleryHTML = '';
  lastAdminCatalogHTML = '';
  lastAdminOrdersHTML = '';

  ['adminOrdersList', 'adminCatalogGrid', 'adminGalleryGrid'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });

  ['adminProductForm', 'adminGalleryForm'].forEach(id => {
    document.getElementById(id)?.reset();
  });
  ['cmsBankInput', 'cmsAcctInput', 'cmsAcctHolderInput'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  ['cmsImagePreview', 'galImagePreview'].forEach(id => {
    document.getElementById(id)?.removeAttribute('src');
  });
  ['cmsImagePreviewWrap', 'galImagePreviewWrap'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  const videoInfo = document.getElementById('galVideoFileInfo');
  if (videoInfo) videoInfo.textContent = '';
  setGalleryUploadStatus('');

  const resetText = {
    statTotalProducts: '0',
    navCatalogCount: '0',
    statTotalGallery: '0',
    navGalleryCount: '0',
    statTotalOrders: '0',
    navOrderCount: '0',
    statBankAcct: '—',
    statBankName: 'Loading…'
  };
  Object.entries(resetText).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  });

  document.getElementById('adminReceiptLightbox')?.classList.remove('open');
  closeAdminMobileMenu();

  const userBadge = document.getElementById('adminUserBadge');
  if (userBadge) userBadge.textContent = '';

  const statusEl = document.getElementById('dbSyncIndicator');
  if (statusEl) {
    statusEl.style.color = 'var(--ink-muted)';
    statusEl.innerHTML = '&#9679; SIGN IN REQUIRED';
  }

  document.body.classList.add('admin-locked');
  showAuthError(errorMsg);
}

function unlockAdminPortal() {
  isAdminUnlocked = true;
  document.body.classList.remove('admin-locked');
  showAuthError('');

  const userBadge = document.getElementById('adminUserBadge');
  if (userBadge) userBadge.textContent = currentSession?.user?.email || '';

  syncAdminKeyUI();
  loadFromCloudDB(false);
  if (adminPollTimer) clearInterval(adminPollTimer);
  adminPollTimer = setInterval(() => {
    if (isAdminUnlocked && !document.hidden) loadFromCloudDB(false);
  }, 10000);
}

async function handleAdminLogin(e) {
  e.preventDefault();
  if (!isCloudConfigured()) {
    showAuthError('Supabase URL or API key is missing in admin.js.');
    return;
  }

  const emailEl = document.getElementById('adminLoginEmail');
  const passEl = document.getElementById('adminLoginPassword');
  const btnEl = document.getElementById('adminLoginSubmitBtn');
  const email = (emailEl?.value || '').trim();
  const password = passEl?.value || '';

  if (!email || !password) {
    showAuthError('Enter both your admin email and password.');
    return;
  }

  showAuthError('');
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = 'Signing In...';
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    let data = {};
    try { data = await res.json(); } catch (_) {}

    if (!res.ok || !data.access_token) {
      const msg = data.error_description || data.msg || 'Invalid email or password.';
      showAuthError(msg);
      return;
    }

    saveAdminSession(data);
    const roleCheck = await verifyAdminRole();
    if (!roleCheck.ok) {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${data.access_token}`
        }
      }).catch(() => {});
      const message = roleCheck.reason === 'not-admin'
        ? 'This account is not listed in public.tu_admins and cannot access the admin portal.'
        : `Could not verify admin access (${roleCheck.reason}). Make sure SQL Step A has been run.`;
      lockAdminPortal(message);
      return;
    }

    if (passEl) {
      passEl.value = '';
      passEl.type = 'password';
    }
    const toggleBtn = document.getElementById('adminLoginPwdToggleBtn');
    if (toggleBtn) toggleBtn.textContent = 'Show';

    unlockAdminPortal();
    showToast('Signed In', `Welcome back, ${currentSession?.user?.email || 'Admin'}.`);
  } catch (err) {
    showAuthError(`Could not reach Supabase Auth (${err.message}).`);
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = 'Sign In to Admin Portal &rarr;';
    }
  }
}

async function handleAdminSignOut(showFeedback = false) {
  const token = currentSession?.access_token;
  if (token && isCloudConfigured()) {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`
      }
    }).catch(() => {});
  }
  try { localStorage.removeItem(DB_STORAGE_KEY); } catch (_) {}
  lockAdminPortal('');
  if (showFeedback) {
    showToast('Signed Out', 'Your admin session and delete key have been cleared from this tab.');
  }
}

async function initAdminAuth() {
  if (!isCloudConfigured()) {
    lockAdminPortal('Supabase credentials are not configured in admin.js.');
    return;
  }

  const stored = readStoredSession();
  if (!stored || !stored.access_token) {
    lockAdminPortal('');
    return;
  }

  currentSession = stored;
  const token = await getValidAccessToken();
  if (!token) {
    lockAdminPortal('Your previous session expired. Please sign in again.');
    return;
  }

  const roleCheck = await verifyAdminRole();
  if (!roleCheck.ok) {
    lockAdminPortal(
      roleCheck.reason === 'not-admin'
        ? 'This account is not authorized for admin access.'
        : ''
    );
    return;
  }

  unlockAdminPortal();
}

// ==========================================================================
// 1d. UTILITIES & SANITIZERS
// ==========================================================================
function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttrArg(str) {
  const jsEscaped = String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return escapeHTML(jsEscaped);
}

function sanitizeUrl(url) {
  const s = String(url ?? '').trim();
  if (!s) return '';
  if (/^\s*(javascript|vbscript):/i.test(s)) return '';
  if (/^\s*data:/i.test(s) && !/^\s*data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(s)) {
    return '';
  }
  return s;
}

function safeSetLocalStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn(`Skipped localStorage write for ${key}:`, err.message);
    return false;
  }
}

function saveSlimStorefrontCache(db) {
  safeSetLocalStorage(STOREFRONT_CACHE_KEY, JSON.stringify({
    bankDetails: db.bankDetails || null,
    catalogProducts: db.catalogProducts,
    galleryItems: db.galleryItems
  }));
}

function buildVideoSourceTag(videoSrc) {
  const safeSrc = sanitizeUrl(videoSrc);
  if (!safeSrc) return '';
  const typeAttr = /\.mp4(\?|$)/i.test(safeSrc) ? ' type="video/mp4"' : '';
  return `<source src="${escapeHTML(safeSrc)}"${typeAttr}>`;
}

function hashStringFNV1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0') + '-' + str.length;
}

function galleryItemSignature(item) {
  const raw = `${item?.title || ''}|${item?.category || ''}|${item?.videoSrc || ''}|${item?.img || ''}`;
  return hashStringFNV1a(raw);
}

function handleBrandLogoFallback(imgEl) {
  if (!imgEl) return;
  const step = Number(imgEl.dataset.fallbackStep || 0);
  if (step === 0) {
    imgEl.dataset.fallbackStep = '1';
    imgEl.src = 'Media/Logo.png';
  } else if (step === 1) {
    imgEl.dataset.fallbackStep = '2';
    imgEl.src = 'Media/logo.png';
  } else {
    imgEl.style.display = 'none';
    const siblingSvg = imgEl.parentElement ? imgEl.parentElement.querySelector('.brand-logo-fallback') : null;
    if (siblingSvg) siblingSvg.style.display = 'block';
  }
}

function mapOrderRowToUI(row) {
  return {
    id: row.id || '',
    type: row.type || 'ORDER',
    title: row.title || '',
    summary: row.summary || '',
    timestamp: row.timestamp_label || (row.created_at ? new Date(row.created_at).toLocaleString() : ''),
    status: row.status || 'Pending Verification',
    receiptImg: row.receipt_img || '',
    styleRefs: Array.isArray(row.style_refs) ? row.style_refs : [],
    customerName: row.customer_name || '',
    customerEmail: row.customer_email || '',
    customerPhone: row.customer_phone || '',
    orderRef: row.order_ref || '',
    totalAmount: row.total_amount || ''
  };
}

// 2. EXACT DEFAULT CATALOG & GALLERY FROM index.js
const defaultCatalogProducts = [
  {
    id: 'TU-PS-01',
    name: 'The Sovereign Wide-Leg Pants Set',
    category: 'pants-sets',
    price: 95000,
    availability: 'In Stock — Ready to Ship',
    colors: ['Ivory Bone', 'Terracotta Rust', 'Obsidian Noir', 'Emerald'],
    sizes: ['UK 6', 'UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'UK 18', 'UK 20', 'Custom Fit'],
    img: 'Media/Pants.jpg',
    details: 'Sculpted shoulder tunic paired with high-waist floor-skimming wide-leg trousers in luxury heavy crepe.'
  },
  {
    id: 'TU-PS-02',
    name: 'The Architect Belted Vest & Palazzo Set',
    category: 'pants-sets',
    price: 98000,
    availability: 'In Stock — Ready to Ship',
    colors: ['Champagne Sand', 'Midnight Navy', 'Espresso'],
    sizes: ['UK 6', 'UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'UK 18', 'Custom Fit'],
    img: 'Media/Silk Pants.jpg',
    details: 'Waist-defining tailored vest with hand-covered buttons and pleated palazzo trousers.'
  },
  {
    id: 'TU-PS-03',
    name: 'The Empress Asymmetric Cape Pants Set',
    category: 'pants-sets',
    price: 115000,
    availability: 'Made to Order (5–7 Days)',
    colors: ['Burgundy Wine', 'Ivory Bone', 'Obsidian Noir'],
    sizes: ['UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'UK 18', 'Custom Fit'],
    img: 'Media/1777299ed3c6290aba182c02a95b6040.jpg',
    details: 'Draped architectural shoulder cape overlay paired with sleek ankle-grazer tailored trousers.'
  },
  {
    id: 'TU-PS-04',
    name: 'The Meridian Pintuck Linen Co-ord Set',
    category: 'pants-sets',
    price: 88000,
    availability: 'In Stock — Ready to Ship',
    colors: ['Olive Sage', 'Warm Terracotta', 'Crisp White'],
    sizes: ['UK 6', 'UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'Custom Fit'],
    img: 'Media/Meridian.jpg',
    details: 'Breathable linen-blend blouse with architectural pintucks and relaxed straight-cut trousers.'
  },
  {
    id: 'TU-PS-05',
    name: 'The Diplomat Double-Breasted Pants Suit Set',
    category: 'pants-sets',
    price: 135000,
    availability: 'Made to Order (5–7 Days)',
    colors: ['Charcoal Slate', 'Cobalt Blue', 'Camel Gold'],
    sizes: ['UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'UK 18', 'UK 20', 'Custom Fit'],
    img: 'Media/double breasted.jpg',
    details: 'Structured peak-lapel blazer paired with precision-pleated executive wide-leg trousers.'
  },
  {
    id: 'TU-PS-06',
    name: 'The Lumina Silk-Crepe Evening Pants Set',
    category: 'pants-sets',
    price: 120000,
    availability: 'In Stock — Ready to Ship',
    colors: ['Blush Rose', 'Noir', 'Champagne Gold'],
    sizes: ['UK 6', 'UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'Custom Fit'],
    img: 'Media/Silk Pants.jpg',
    details: 'Fluid silk-crepe wrap top with artisanal cuff detailing and floor-length tailored trousers.'
  },
  {
    id: 'TU-RTW-01',
    name: 'Future RTW Expansion: Sculpted Midi Dress',
    category: 'rtw',
    price: 92000,
    availability: 'Coming Soon — Future RTW Drop',
    colors: ['Terracotta', 'Ivory'],
    sizes: ['UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16'],
    img: 'Media/Meridian.jpg',
    details: 'Pre-built Ready-to-Wear expansion card demonstrating how future seasonal dresses and separates slot in.'
  }
];

const defaultGalleryItems = [
  {
    category: 'Fashion Academy/Training',
    title: 'Academy Practical Session — Live Studio Reel',
    videoSrc: 'Media/VID-20261130-WA0007.mp4'
  },
  {
    category: 'Fashion Academy/Training',
    title: 'Students Work Showcase',
    videoSrc: 'Media/IMG_7382.MOV_1.mp4'
  },
  {
    category: 'Fashion Academy/Training',
    title: 'Bodice, Sleeve & Pant Block Drafting Lab',
    img: 'Media/sleeve.jpg'
  },
  {
    category: 'Fashion Academy/Training',
    title: 'Apprentice & Student Cohort Showcase (Calabar)',
    img: 'Media/house.jpg'
  },
  {
    category: 'Bespoke',
    title: 'Tailoring & Garment Construction',
    img: 'Media/Blazzer.jpg',
    videoSrc: 'Media/VID-20261130-WA0009.mp4'
  },
  {
    category: 'Pants Sets',
    title: 'Sovereign Wide-Leg Lookbook',
    img: 'Media/Pants.jpg'
  },
  {
    category: 'Bespoke',
    title: 'Executive Boardroom Pants Suit',
    img: 'Media/Blazzer.jpg'
  },
  {
    category: 'Bespoke',
    title: 'Custom Reception & Gala Couture',
    img: 'Media/double breasted.jpg'
  },
  {
    category: 'Pants Sets',
    title: 'Architect Belted Palazzo Co-ord',
    img: 'Media/Silk Pants.jpg'
  }
];

const DEFAULT_SEED_DB = {
  bankDetails: { bankName: '', accountName: '', accountNumber: '' },
  catalogProducts: JSON.parse(JSON.stringify(defaultCatalogProducts)),
  galleryItems: JSON.parse(JSON.stringify(defaultGalleryItems)),
  ordersAndLeads: []
};

let liveDB = JSON.parse(JSON.stringify(DEFAULT_SEED_DB));
let pendingProductDataUrl = '';
let pendingGalleryDataUrl = '';
let currentAdminFilter = 'all';
let currentGalleryFilter = 'all';
let currentOrderFilter = 'all';
let isSavingDB = false;

let lastAdminGalleryHTML = '';
let lastAdminCatalogHTML = '';
let lastAdminOrdersHTML = '';

function normalizePublicState(raw) {
  const out = {
    bankDetails: { bankName: '', accountName: '', accountNumber: '' },
    catalogProducts: Array.isArray(raw?.catalogProducts)
      ? raw.catalogProducts
      : JSON.parse(JSON.stringify(defaultCatalogProducts)),
    galleryItems: Array.isArray(raw?.galleryItems)
      ? raw.galleryItems
      : JSON.parse(JSON.stringify(defaultGalleryItems))
  };

  if (raw?.bankDetails && typeof raw.bankDetails === 'object') {
    out.bankDetails = {
      bankName: String(raw.bankDetails.bankName || '').trim(),
      accountName: String(raw.bankDetails.accountName || '').trim(),
      accountNumber: String(raw.bankDetails.accountNumber || '').trim()
    };
  }

  const blockedCategories = ['behind the scenes', 'events', 'brand/team'];
  const blockedTitles = [
    'atelier pattern drafting & cutting',
    'practical trouser drafting cohort',
    'private client showcase & trunk show',
    'triumphant umoren atelier leadership'
  ];

  out.galleryItems = out.galleryItems.filter(item => {
    const cat = String(item?.category || '').trim().toLowerCase();
    const title = String(item?.title || '').trim().toLowerCase();
    const imgUrl = String(item?.img || '').trim().toLowerCase();
    return (
      !blockedCategories.includes(cat) &&
      !blockedTitles.includes(title) &&
      !imgUrl.includes('images.unsplash.com')
    );
  });

  return out;
}

// 3. FETCH PUBLIC STORE STATE + PRIVATE ORDERS (authenticated only)
async function loadFromCloudDB(manualTrigger = false) {
  if (!isAdminUnlocked) return;
  if (isSavingDB && !manualTrigger) return;
  const statusEl = document.getElementById('dbSyncIndicator');

  try {
    const [stateRes, ordersRes] = await Promise.all([
      authedFetch(`${SUPABASE_URL}/rest/v1/tu_store_state?id=eq.1&select=payload`, { cache: 'no-store' }),
      authedFetch(`${SUPABASE_URL}/rest/v1/tu_orders?select=*&order=created_at.desc`, { cache: 'no-store' })
    ]);

    if (!stateRes.ok) {
      throw new Error(
        stateRes.status === 404
          ? 'TABLE "tu_store_state" NOT FOUND (404)'
          : `STORE STATE HTTP ${stateRes.status}`
      );
    }

    if (!ordersRes.ok) {
      throw new Error(
        ordersRes.status === 404
          ? 'TABLE "tu_orders" MISSING — RUN SQL STEP A'
          : ordersRes.status === 403
          ? 'ACCESS DENIED ON tu_orders (CHECK tu_admins)'
          : `ORDERS HTTP ${ordersRes.status}`
      );
    }

    const stateRows = await stateRes.json();
    const orderRows = await ordersRes.json();
    if (isSavingDB && !manualTrigger) return;

    const publicState = stateRows.length > 0 && stateRows[0].payload
      ? normalizePublicState(stateRows[0].payload)
      : normalizePublicState(liveDB);

    liveDB = {
      ...publicState,
      ordersAndLeads: Array.isArray(orderRows) ? orderRows.map(mapOrderRowToUI) : []
    };

    refreshAdminUI();
    saveSlimStorefrontCache(publicState);
    // Clean up any legacy localStorage copy that may have held customer orders
    try { localStorage.removeItem(DB_STORAGE_KEY); } catch (_) {}

    if (statusEl) {
      statusEl.style.color = 'var(--emerald)';
      statusEl.innerHTML = '&#9679; LIVE CLOUD CONNECTED (AUTH PROTECTED)';
    }
    if (manualTrigger) {
      showToast('Supabase Connected', 'Catalog, gallery, bank details, and private orders synced.');
    }
  } catch (err) {
    if (!isAdminUnlocked) return;
    const isNetworkFail = String(err.message).includes('Failed to fetch');
    const detail = isNetworkFail
      ? 'SUPABASE PROJECT PAUSED OR NETWORK BLOCKED'
      : err.message;
    console.warn('Cloud DB sync status:', detail);
    if (statusEl) {
      statusEl.style.color = 'var(--accent-text)';
      statusEl.innerHTML = `&#9679; ${escapeHTML(detail)}`;
    }
    if (manualTrigger) {
      showToast('Cloud Sync Notice', detail);
    }
  }
}

// 4. ATOMIC FETCH -> MUTATE -> SAVE FOR PUBLIC tu_store_state (excludes ordersAndLeads)
async function mutateAndSaveCloudDB(mutatorFn, actionLabel = 'Database Updated') {
  if (!isAdminUnlocked) {
    showToast('Sign In Required', 'Please sign in to save changes.');
    return false;
  }
  if (isSavingDB) {
    showToast('Please Wait', 'Another save is currently in progress.');
    return false;
  }

  isSavingDB = true;
  let saved = false;
  try {
    const getRes = await authedFetch(
      `${SUPABASE_URL}/rest/v1/tu_store_state?id=eq.1&select=payload`,
      { cache: 'no-store' }
    );
    if (!getRes.ok) {
      throw new Error(`Could not fetch latest data (HTTP ${getRes.status})`);
    }
    const rows = await getRes.json();
    const workingState = rows.length > 0 && rows[0].payload
      ? normalizePublicState(rows[0].payload)
      : normalizePublicState(liveDB);

    const shouldProceed = mutatorFn(workingState);
    if (shouldProceed === false) {
      liveDB = { ...workingState, ordersAndLeads: liveDB.ordersAndLeads };
      return false;
    }

    // Explicitly write ONLY public storefront keys (never ordersAndLeads)
    const publicPayload = {
      bankDetails: workingState.bankDetails,
      catalogProducts: workingState.catalogProducts,
      galleryItems: workingState.galleryItems
    };

    const postRes = await authedFetch(`${SUPABASE_URL}/rest/v1/tu_store_state`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        id: 1,
        payload: publicPayload,
        updated_at: new Date().toISOString()
      })
    });
    if (!postRes.ok) {
      throw new Error(`Supabase Write Error ${postRes.status}`);
    }

    liveDB = { ...publicPayload, ordersAndLeads: liveDB.ordersAndLeads };
    saveSlimStorefrontCache(publicPayload);
    if (syncChannel) {
      syncChannel.postMessage({ type: 'DB_UPDATED', timestamp: Date.now(), action: actionLabel });
    }
    saved = true;
  } catch (err) {
    console.warn('Cloud save failed:', err.message);
    if (isAdminUnlocked) {
      showToast('Cloud Save Failed', `Change was not saved (${err.message}).`);
    }
  } finally {
    isSavingDB = false;
    if (isAdminUnlocked) refreshAdminUI();
  }

  return saved;
}

// 5. IMAGE COMPRESSION FOR DEVICE PHOTO UPLOADS
function compressImageFile(file, maxWidth = 800, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function isValidImageSource(val) {
  if (!val) return false;
  const trimmed = String(val).trim();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('Media/') ||
    trimmed.startsWith('./') ||
    /^data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(trimmed)
  );
}

async function previewProductImage(input) {
  const wrap = document.getElementById('cmsImagePreviewWrap');
  const img = document.getElementById('cmsImagePreview');
  if (!input.files || !input.files[0]) {
    pendingProductDataUrl = '';
    const urlVal = document.getElementById('cmsImageUrl')?.value.trim() || '';
    if (isValidImageSource(urlVal) && img && wrap) {
      img.src = sanitizeUrl(urlVal);
      wrap.style.display = 'flex';
    } else {
      if (img) img.removeAttribute('src');
      if (wrap) wrap.style.display = 'none';
    }
    return;
  }
  const file = input.files[0];
  if (file.type && !file.type.startsWith('image/')) {
    input.value = '';
    pendingProductDataUrl = '';
    showToast('Invalid File', 'Please select a JPG, PNG, or WebP image file.');
    return;
  }
  try {
    pendingProductDataUrl = await compressImageFile(file);
    if (img) img.src = pendingProductDataUrl;
    if (wrap) wrap.style.display = 'flex';
  } catch (_) {
    pendingProductDataUrl = '';
    if (img) img.removeAttribute('src');
    if (wrap) wrap.style.display = 'none';
    showToast('Invalid Image', 'Could not read that product image. Please pick a JPG or PNG file.');
  }
}

function previewProductUrl(url) {
  const wrap = document.getElementById('cmsImagePreviewWrap');
  const img = document.getElementById('cmsImagePreview');
  const trimmed = String(url || '').trim();
  if (trimmed) {
    pendingProductDataUrl = '';
    const fileInput = document.getElementById('cmsImageFile');
    if (fileInput) fileInput.value = '';
  }
  if (!wrap || !img) return;
  if (isValidImageSource(trimmed)) {
    img.src = sanitizeUrl(trimmed);
    wrap.style.display = 'flex';
  } else if (!pendingProductDataUrl) {
    img.removeAttribute('src');
    wrap.style.display = 'none';
  }
}

async function previewGalleryImage(input) {
  const wrap = document.getElementById('galImagePreviewWrap');
  const img = document.getElementById('galImagePreview');
  if (!input.files || !input.files[0]) {
    pendingGalleryDataUrl = '';
    const urlVal = document.getElementById('galImageUrl')?.value.trim() || '';
    if (isValidImageSource(urlVal) && img && wrap) {
      img.src = sanitizeUrl(urlVal);
      wrap.style.display = 'flex';
    } else {
      if (img) img.removeAttribute('src');
      if (wrap) wrap.style.display = 'none';
    }
    return;
  }
  const file = input.files[0];
  if (file.type && !file.type.startsWith('image/')) {
    input.value = '';
    pendingGalleryDataUrl = '';
    showToast('Invalid File', 'Please select a JPG, PNG, or WebP image file.');
    return;
  }
  try {
    pendingGalleryDataUrl = await compressImageFile(file);
    if (img) img.src = pendingGalleryDataUrl;
    if (wrap) wrap.style.display = 'flex';
    showToast('Gallery Photo Ready', 'Device photo compressed for upload.');
  } catch (_) {
    pendingGalleryDataUrl = '';
    if (img) img.removeAttribute('src');
    if (wrap) wrap.style.display = 'none';
    showToast('Invalid Image', 'Could not read that gallery photo. Please pick a JPG or PNG file.');
  }
}

function previewGalleryUrl(url) {
  const wrap = document.getElementById('galImagePreviewWrap');
  const img = document.getElementById('galImagePreview');
  const trimmed = String(url || '').trim();
  if (trimmed) {
    pendingGalleryDataUrl = '';
    const fileInput = document.getElementById('galImageFile');
    if (fileInput) fileInput.value = '';
  }
  if (!wrap || !img) return;
  if (isValidImageSource(trimmed)) {
    img.src = sanitizeUrl(trimmed);
    wrap.style.display = 'flex';
  } else if (!pendingGalleryDataUrl) {
    img.removeAttribute('src');
    wrap.style.display = 'none';
  }
}

// 6. PUBLISH NEW PRODUCT TO LIVE DATABASE
async function handleAddCMSProduct(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('cmsProductSubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Publishing...';
  }
  try {
    const name = document.getElementById('cmsName').value.trim();
    const rawPrice = document.getElementById('cmsPrice').value.trim();
    const price = Number(rawPrice);
    if (rawPrice === '' || !Number.isFinite(price) || price < 0) {
      showToast('Invalid Price', 'Please enter a valid non-negative price in Naira.');
      return;
    }
    const category = document.getElementById('cmsCat').value;
    const availability = document.getElementById('cmsAvail').value;
    const colorsRaw = document.getElementById('cmsColors').value;
    const sizesRaw = document.getElementById('cmsSizes').value;
    const urlInput = document.getElementById('cmsImageUrl').value.trim();
    const details = document.getElementById('cmsDetails').value.trim();

    if (urlInput && !isValidImageSource(urlInput) && !pendingProductDataUrl) {
      showToast('Invalid Image URL', 'Use a Media/ path or an https:// image link.');
      return;
    }

    const colors = colorsRaw
      ? colorsRaw.split(',').map(c => c.trim()).filter(Boolean)
      : ['Ivory Bone', 'Obsidian Noir'];
    const sizes = sizesRaw
      ? sizesRaw.split(',').map(s => s.trim()).filter(Boolean)
      : ['UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'Custom Fit'];
    const img = pendingProductDataUrl || sanitizeUrl(urlInput) || 'Media/Pants.jpg';
    const prefix = 'TU-' + (category === 'rtw' ? 'RTW' : 'PS') + '-';

    const saved = await mutateAndSaveCloudDB(db => {
      let newId = prefix + Math.floor(1000 + Math.random() * 9000);
      let attempts = 0;
      while (db.catalogProducts.some(p => p.id === newId) && attempts < 20) {
        newId = prefix + Math.floor(1000 + Math.random() * 9000);
        attempts += 1;
      }
      if (db.catalogProducts.some(p => p.id === newId)) {
        newId = prefix + Date.now();
      }
      db.catalogProducts.unshift({
        id: newId,
        name,
        category,
        price,
        availability,
        colors,
        sizes,
        img,
        details
      });
    }, `Published ${name}`);

    if (saved) {
      e.target.reset();
      pendingProductDataUrl = '';
      const imgPreview = document.getElementById('cmsImagePreview');
      if (imgPreview) imgPreview.removeAttribute('src');
      const wrap = document.getElementById('cmsImagePreviewWrap');
      if (wrap) wrap.style.display = 'none';
      showToast('Published to Live Database', `${name} is now live on index.html!`);
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '+ Publish Product to Live Catalog &rarr;';
    }
  }
}

// 7. UPDATE CORPORATE BANK TRANSFER ACCOUNT
async function handleUpdateBank(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('cmsBankSubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving Bank Details...';
  }
  try {
    const newBankDetails = {
      bankName: document.getElementById('cmsBankInput').value.trim(),
      accountNumber: document.getElementById('cmsAcctInput').value.trim(),
      accountName: document.getElementById('cmsAcctHolderInput').value.trim()
    };

    if (!newBankDetails.bankName || !newBankDetails.accountNumber || !newBankDetails.accountName) {
      showToast('Incomplete Bank Details', 'Please fill in bank name, account number, and account name.');
      return;
    }

    const saved = await mutateAndSaveCloudDB(db => {
      db.bankDetails = newBankDetails;
    }, 'Updated Bank Account');

    if (saved) {
      showToast('Bank Details Saved', 'Live storefront checkout bank details updated.');
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Save Corporate Bank Info &rarr;';
    }
  }
}

// 8. UPLOAD & MANAGE GALLERY PHOTOS & VIDEOS
function isVideoUploadConfigured() {
  return Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET);
}

function setGalleryUploadStatus(message, percent) {
  const box = document.getElementById('galUploadStatus');
  const text = document.getElementById('galUploadStatusText');
  const bar = document.getElementById('galUploadBar');
  if (!box) return;
  if (!message) {
    box.style.display = 'none';
    if (bar) bar.style.width = '0%';
    return;
  }
  box.style.display = 'block';
  if (text) text.textContent = message;
  if (bar && typeof percent === 'number') {
    bar.style.width = Math.max(0, Math.min(100, percent)) + '%';
  }
}

function previewGalleryVideoFile(input) {
  const info = document.getElementById('galVideoFileInfo');
  if (!info) return;
  const file = input.files && input.files[0];
  if (!file) {
    info.textContent = '';
    return;
  }
  const mb = file.size / 1048576;
  if (!isVideoUploadConfigured()) {
    info.style.color = 'var(--accent-text)';
    info.textContent = 'Video upload is not set up yet. Add your Cloudinary details at the top of admin.js.';
  } else if (mb > MAX_VIDEO_UPLOAD_MB) {
    info.style.color = 'var(--accent-text)';
    info.textContent = `${file.name} is ${mb.toFixed(1)} MB. The limit is ${MAX_VIDEO_UPLOAD_MB} MB, so please trim or compress it first.`;
  } else {
    info.style.color = 'var(--emerald)';
    info.textContent = `${file.name} (${mb.toFixed(1)} MB) will be converted to a web-ready MP4 automatically.`;
  }
}

function uploadVideoToCloudinary(file, onProgress) {
  return new Promise((resolve, reject) => {
    const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/video/upload`;
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.upload.onprogress = e => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      let data = null;
      try { data = JSON.parse(xhr.responseText); } catch (_) {}
      if (xhr.status >= 200 && xhr.status < 300 && data && data.public_id) {
        resolve(data);
      } else {
        const reason = data && data.error && data.error.message
          ? data.error.message
          : `HTTP ${xhr.status}`;
        reject(new Error(reason));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading. Check your connection and try again.'));
    xhr.onabort = () => reject(new Error('Upload was cancelled.'));
    xhr.send(form);
  });
}

function encodeCloudinaryPublicId(publicId) {
  return String(publicId).split('/').map(encodeURIComponent).join('/');
}

function buildCloudinaryVideoUrl(publicId) {
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/video/upload/${CLOUDINARY_VIDEO_TRANSFORM}/${encodeCloudinaryPublicId(publicId)}.mp4`;
}

function buildCloudinaryPosterUrl(publicId) {
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/video/upload/so_auto,w_700,c_limit,f_jpg,q_auto/${encodeCloudinaryPublicId(publicId)}.jpg`;
}

function probeVideoOnce(url) {
  return new Promise(resolve => {
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    let finished = false;
    const done = ok => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      probe.onloadedmetadata = null;
      probe.onerror = null;
      probe.removeAttribute('src');
      try { probe.load(); } catch (_) {}
      resolve(ok);
    };
    const timer = setTimeout(() => done(false), 20000);
    probe.onloadedmetadata = () => done(true);
    probe.onerror = () => done(false);
    probe.src = url;
  });
}

async function waitForVideoReady(url, onTick) {
  const started = Date.now();
  let attempt = 0;
  while (Date.now() - started < VIDEO_CONVERT_TIMEOUT_MS) {
    attempt += 1;
    if (await probeVideoOnce(`${url}?r=${attempt}`)) return true;
    if (onTick) onTick(Math.round((Date.now() - started) / 1000));
    await new Promise(r => setTimeout(r, 4000));
  }
  return false;
}

async function handleAddGalleryItem(e) {
  e.preventDefault();
  const form = e.target;
  const submitBtn = document.getElementById('cmsGallerySubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Uploading to Gallery...';
  }
  try {
    const title = document.getElementById('galTitle').value.trim();
    const category = document.getElementById('galCategory').value;
    const urlInput = document.getElementById('galImageUrl').value.trim();
    const rawVideoUrl = document.getElementById('galVideoUrl')?.value.trim() || '';
    let videoInput = sanitizeUrl(rawVideoUrl);
    const videoFile = document.getElementById('galVideoFile')?.files?.[0] || null;
    let posterFromVideo = '';
    let conversionPending = false;

    if (urlInput && !isValidImageSource(urlInput) && !pendingGalleryDataUrl) {
      showToast('Invalid Image URL', 'Use a Media/ path or an https:// image link.');
      return;
    }

    if (rawVideoUrl && !videoInput && !videoFile) {
      showToast('Invalid Video URL', 'Use a Media/ path or an https:// video link.');
      return;
    }

    if (videoFile) {
      if (!isVideoUploadConfigured()) {
        showToast('Video Upload Not Set Up', 'Add your Cloudinary details at the top of admin.js first.');
        return;
      }
      if (videoFile.size > MAX_VIDEO_UPLOAD_MB * 1048576) {
        showToast('Video Too Large', `Please use a video under ${MAX_VIDEO_UPLOAD_MB} MB.`);
        return;
      }

      if (submitBtn) submitBtn.textContent = 'Uploading video...';
      setGalleryUploadStatus(`Uploading ${videoFile.name}...`, 0);

      let result;
      try {
        result = await uploadVideoToCloudinary(videoFile, fraction => {
          const pct = Math.round(fraction * 100);
          setGalleryUploadStatus(`Uploading video... ${pct}%`, pct);
        });
      } catch (err) {
        showToast('Video Upload Failed', err.message);
        return;
      }

      videoInput = buildCloudinaryVideoUrl(result.public_id);
      posterFromVideo = buildCloudinaryPosterUrl(result.public_id);

      if (submitBtn) submitBtn.textContent = 'Converting video...';
      setGalleryUploadStatus('Upload complete. Converting to a web-ready MP4...', 100);
      const ready = await waitForVideoReady(videoInput, secs => {
        setGalleryUploadStatus(`Converting to a web-ready MP4... ${secs}s`, 100);
      });
      conversionPending = !ready;
    }

    const img = pendingGalleryDataUrl || sanitizeUrl(urlInput) || posterFromVideo || (videoInput ? '' : 'Media/Pants.jpg');

    const newItem = { category, title };
    if (img) newItem.img = img;
    if (videoInput) newItem.videoSrc = videoInput;

    const saved = await mutateAndSaveCloudDB(db => {
      db.galleryItems.push(newItem);
    }, `Added Gallery Item: ${title}`);

    if (saved) {
      form.reset();
      pendingGalleryDataUrl = '';
      const galImg = document.getElementById('galImagePreview');
      if (galImg) galImg.removeAttribute('src');
      const galWrap = document.getElementById('galImagePreviewWrap');
      if (galWrap) galWrap.style.display = 'none';
      const videoInfo = document.getElementById('galVideoFileInfo');
      if (videoInfo) videoInfo.textContent = '';
      if (conversionPending) {
        showToast('Gallery Updated', `${title} added. The video is still converting and will play within a few minutes.`);
      } else {
        showToast('Gallery Updated', `${title} added to ${category}.`);
      }
    }
  } finally {
    setGalleryUploadStatus('');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '+ Upload Item to Storefront Gallery &rarr;';
    }
  }
}

function renderAdminGallery(filter = currentGalleryFilter) {
  currentGalleryFilter = filter;
  document.querySelectorAll('[data-gal-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-gal-filter') === filter);
  });

  const grid = document.getElementById('adminGalleryGrid');
  if (!grid) return;

  const indexedList = liveDB.galleryItems.map((item, idx) => ({ item, idx }));
  const list = filter === 'all'
    ? indexedList
    : indexedList.filter(({ item }) => item.category === filter);

  if (list.length === 0) {
    lastAdminGalleryHTML = '';
    grid.innerHTML = `
      <div class="arch-card" style="grid-column:1/-1;text-align:center;padding:2rem;background-color:var(--bg-ivory);">
        <span class="eyebrow-muted">NO GALLERY ITEMS IN THIS CATEGORY</span>
      </div>
    `;
    return;
  }

  const galleryHTML = list.map(({ item, idx }) => {
    const safeVideo = sanitizeUrl(item.videoSrc);
    const safeImg = sanitizeUrl(item.img);
    return `
      <article class="product-card">
        <div>
          <div class="product-media">
            ${safeVideo ? `
              <video
                controls
                playsinline
                webkit-playsinline
                preload="metadata"
                ${safeImg ? `poster="${escapeHTML(safeImg)}"` : ''}
              >
                ${buildVideoSourceTag(safeVideo)}
                Your browser does not support HTML5 video.
              </video>
              <span class="media-type-pill">&#9654; VIDEO</span>
            ` : `
              <img src="${escapeHTML(safeImg)}" alt="${escapeHTML(item.title)}" />
            `}
            <span class="badge-pill">${escapeHTML(item.category)}</span>
          </div>
          <div class="product-body" style="padding:1.1rem;">
            <h4 class="heading-md" style="font-size:1.15rem;">${escapeHTML(item.title)}</h4>
          </div>
        </div>
        <div class="product-card-actions" style="padding:0 1.1rem 1.1rem;">
          <button
            type="button"
            class="btn btn-terracotta"
            style="padding:0.55rem 0.8rem;font-size:0.62rem;"
            onclick="deleteGalleryItem(${idx}, '${escapeAttrArg(galleryItemSignature(item))}')"
          >
            Delete Item
          </button>
        </div>
      </article>
    `;
  }).join('');

  if (galleryHTML === lastAdminGalleryHTML && grid.children.length === list.length) return;
  lastAdminGalleryHTML = galleryHTML;
  grid.innerHTML = galleryHTML;

  grid.querySelectorAll('video').forEach(video => {
    ['error', 'stalled', 'abort'].forEach(evt => {
      video.addEventListener(evt, () => {
        console.warn('Video issue (' + evt + '):', video.currentSrc, video.error);
      });
    });
  });
}

// 8b. ADMIN DELETE PASSPHRASE UI (Tab-scoped sessionStorage)
function getCloudinaryPublicIdFromUrl(url) {
  if (!url || typeof url !== 'string' || !CLOUDINARY_CLOUD_NAME) return '';
  const marker = `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/video/upload/`;
  if (!url.startsWith(marker)) return '';

  let rest = url.slice(marker.length).split(/[?#]/)[0];
  if (rest.startsWith(`${CLOUDINARY_VIDEO_TRANSFORM}/`)) {
    rest = rest.slice(CLOUDINARY_VIDEO_TRANSFORM.length + 1);
  } else {
    const parts = rest.split('/');
    while (parts.length > 1 && (/^v\d+$/.test(parts[0]) || parts[0].includes(','))) parts.shift();
    rest = parts.join('/');
  }
  rest = rest.replace(/^v\d+\//, '').replace(/\.[A-Za-z0-9]{2,5}$/, '');
  if (!rest) return '';
  try {
    return rest.split('/').map(decodeURIComponent).join('/');
  } catch (_) {
    return rest;
  }
}

function syncAdminKeyUI() {
  const statusEl = document.getElementById('adminDeleteKeyStatus');
  const inputEl = document.getElementById('adminDeleteKeyInput');
  let savedKey = '';
  try { savedKey = sessionStorage.getItem(ADMIN_DELETE_KEY_STORAGE) || ''; } catch (_) {}

  if (statusEl) {
    statusEl.classList.toggle('is-set', Boolean(savedKey));
    statusEl.innerHTML = savedKey ? '&#9679; SAVED FOR THIS TAB' : '&#9679; NOT SET';
  }
  if (inputEl && !inputEl.value) {
    inputEl.placeholder = savedKey
      ? 'Saved for this tab — enter new key to replace'
      : 'Enter admin delete passphrase...';
  }
}

function toggleAdminKeyVisibility() {
  const inputEl = document.getElementById('adminDeleteKeyInput');
  const btnEl = document.getElementById('adminKeyToggleBtn');
  if (!inputEl) return;
  const showing = inputEl.type === 'text';
  inputEl.type = showing ? 'password' : 'text';
  if (btnEl) btnEl.textContent = showing ? 'Show' : 'Hide';
}

function handleSaveAdminPassphrase(e) {
  e.preventDefault();
  const inputEl = document.getElementById('adminDeleteKeyInput');
  const key = (inputEl?.value || '').trim();
  if (!key) {
    showToast('Passphrase Required', 'Enter your admin delete passphrase first.');
    inputEl?.focus();
    return;
  }
  try {
    sessionStorage.setItem(ADMIN_DELETE_KEY_STORAGE, key);
  } catch (_) {
    showToast('Session Storage Blocked', 'Your browser blocked session storage for this tab.');
    return;
  }
  if (inputEl) {
    inputEl.value = '';
    inputEl.type = 'password';
  }
  const btnEl = document.getElementById('adminKeyToggleBtn');
  if (btnEl) btnEl.textContent = 'Show';
  syncAdminKeyUI();
  showToast('Passphrase Saved', 'Saved for this browser tab only.');
}

function getAdminDeleteKey() {
  let key = '';
  try { key = sessionStorage.getItem(ADMIN_DELETE_KEY_STORAGE) || ''; } catch (_) {}
  if (key) return key;

  const inputEl = document.getElementById('adminDeleteKeyInput');
  if (inputEl) {
    const typed = inputEl.value.trim();
    if (typed) {
      try { sessionStorage.setItem(ADMIN_DELETE_KEY_STORAGE, typed); } catch (_) {}
      inputEl.value = '';
      syncAdminKeyUI();
      return typed;
    }
    document.getElementById('sec-security')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    inputEl.focus();
    return '';
  }

  return '';
}

function clearAdminDeleteKey(showFeedback = false) {
  try { sessionStorage.removeItem(ADMIN_DELETE_KEY_STORAGE); } catch (_) {}
  const inputEl = document.getElementById('adminDeleteKeyInput');
  if (inputEl) {
    inputEl.value = '';
    inputEl.type = 'password';
  }
  const btnEl = document.getElementById('adminKeyToggleBtn');
  if (btnEl) btnEl.textContent = 'Show';
  syncAdminKeyUI();
  if (showFeedback) {
    showToast('Passphrase Cleared', 'Removed the admin delete passphrase from this tab.');
  }
}

async function deleteCloudinaryVideo(publicId) {
  const key = getAdminDeleteKey();
  if (!key) {
    return {
      ok: false,
      message: 'No passphrase set. Save it in the Security card above, then delete the video file manually in Cloudinary if needed.'
    };
  }
  try {
    const res = await authedFetch(`${SUPABASE_URL}/functions/v1/${CLOUDINARY_DELETE_FUNCTION}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': key
      },
      body: JSON.stringify({ public_id: publicId })
    });
    let data = {};
    try { data = await res.json(); } catch (_) {}

    if (res.status === 403) {
      clearAdminDeleteKey(false);
      return { ok: false, message: 'Wrong passphrase, so the video file was kept in Cloudinary.' };
    }
    if (res.status === 404) {
      return { ok: false, message: 'The Cloudinary delete function is not set up in Supabase yet, so the video file was kept.' };
    }
    if (res.ok && data.ok) {
      return {
        ok: true,
        message: data.result === 'not found'
          ? 'The video file was already gone from Cloudinary.'
          : 'The video file was also deleted from Cloudinary.'
      };
    }
    return { ok: false, message: data.error || `Cloudinary cleanup failed (HTTP ${res.status}).` };
  } catch (err) {
    return { ok: false, message: `Could not reach the delete function (${err.message}), so the video file was kept.` };
  }
}

async function deleteGalleryItem(idx, expectedSig = '') {
  const current = expectedSig
    ? liveDB.galleryItems.find(item => galleryItemSignature(item) === expectedSig)
    : liveDB.galleryItems[idx];

  if (current) {
    const hasCloudVideo = Boolean(getCloudinaryPublicIdFromUrl(current.videoSrc));
    let hasKey = false;
    try {
      hasKey = Boolean(
        sessionStorage.getItem(ADMIN_DELETE_KEY_STORAGE) ||
        document.getElementById('adminDeleteKeyInput')?.value.trim()
      );
    } catch (_) {}

    const message = hasCloudVideo
      ? (hasKey
          ? `Delete "${current.title || 'this item'}"?\n\nThe video file will also be permanently deleted from Cloudinary. This cannot be undone.`
          : `Delete "${current.title || 'this item'}" from the gallery?\n\nNote: No Cloudinary delete passphrase is saved in the Security card, so the video file will remain in Cloudinary unless you cancel and enter it first.`)
      : `Delete "${current.title || 'this item'}" from the gallery?`;
    if (!window.confirm(message)) return;
  }

  let deletedTitle = '';
  let publicIdToRemove = '';
  const saved = await mutateAndSaveCloudDB(db => {
    const targetIdx = expectedSig
      ? db.galleryItems.findIndex(item => galleryItemSignature(item) === expectedSig)
      : idx;
    if (targetIdx < 0 || targetIdx >= db.galleryItems.length) {
      showToast('Already Removed', 'That gallery item was already deleted or updated.');
      return false;
    }
    const removed = db.galleryItems[targetIdx];
    deletedTitle = removed.title || 'Item';
    db.galleryItems.splice(targetIdx, 1);

    const publicId = getCloudinaryPublicIdFromUrl(removed.videoSrc);
    if (publicId) {
      const stillUsed = db.galleryItems.some(g => getCloudinaryPublicIdFromUrl(g.videoSrc) === publicId);
      if (!stillUsed) publicIdToRemove = publicId;
    }
  }, 'Deleted Gallery Item');

  if (!saved) return;

  if (!publicIdToRemove) {
    showToast('Removed from Gallery', `${deletedTitle} deleted.`);
    return;
  }

  showToast('Removed from Gallery', `${deletedTitle} deleted. Removing the video file from Cloudinary...`);
  const result = await deleteCloudinaryVideo(publicIdToRemove);
  showToast(
    result.ok ? 'Video Deleted' : 'Video File Kept in Cloudinary',
    result.ok
      ? `${deletedTitle}: ${result.message}`
      : `${deletedTitle} is off the gallery. ${result.message} You can delete it by hand in the Cloudinary Media Library.`
  );
}

// 9. CYCLE STOCK STATUS OR DELETE PRODUCT
async function toggleProductStock(id) {
  let updatedName = '';
  let updatedAvail = '';
  const saved = await mutateAndSaveCloudDB(db => {
    const item = db.catalogProducts.find(p => p.id === id);
    if (!item) {
      showToast('Not Found', 'This product is no longer in the database.');
      return false;
    }
    const avail = String(item.availability || '');
    if (avail.includes('In Stock')) {
      item.availability = 'Made to Order (5–7 Days)';
    } else if (avail.includes('Made to Order')) {
      item.availability = 'Sold Out — Archive Only';
    } else {
      item.availability = 'In Stock — Ready to Ship';
    }
    updatedName = item.name;
    updatedAvail = item.availability;
  }, `Updated status for ${id}`);

  if (saved) {
    showToast('Status Updated', `${updatedName} is now "${updatedAvail}".`);
  }
}

async function deleteProduct(id) {
  const existing = liveDB.catalogProducts.find(p => p.id === id);
  if (!window.confirm(`Delete "${existing?.name || id}" from the live storefront catalog?`)) return;

  let deletedName = id;
  const saved = await mutateAndSaveCloudDB(db => {
    const target = db.catalogProducts.find(p => p.id === id);
    if (!target) {
      showToast('Already Removed', 'This product was already deleted.');
      return false;
    }
    deletedName = target.name;
    db.catalogProducts = db.catalogProducts.filter(p => p.id !== id);
  }, 'Deleted Product');

  if (saved) {
    showToast('Product Deleted', `${deletedName} removed.`);
  }
}

// 10. RENDER ADMIN CATALOG & PRIVATE tu_orders CRUD
function renderAdminCatalog(filter = currentAdminFilter) {
  currentAdminFilter = filter;
  document.querySelectorAll('[data-admin-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-admin-filter') === filter);
  });

  const list = filter === 'all'
    ? liveDB.catalogProducts
    : liveDB.catalogProducts.filter(p => p.category === filter);

  const grid = document.getElementById('adminCatalogGrid');
  if (!grid) return;

  if (list.length === 0) {
    lastAdminCatalogHTML = '';
    grid.innerHTML = `
      <div class="arch-card" style="grid-column: 1 / -1; text-align:center; padding:2.5rem; background-color:var(--bg-ivory);">
        <span class="eyebrow-muted">NO PRODUCTS FOUND IN THIS CATEGORY</span>
      </div>
    `;
    return;
  }

  const catalogHTML = list.map(p => {
    const safeId = escapeAttrArg(p.id);
    const safeImg = sanitizeUrl(p.img);
    return `
      <article class="product-card">
        <div>
          <div class="product-media">
            <img src="${escapeHTML(safeImg)}" alt="${escapeHTML(p.name)}" />
            <span class="badge-pill">${escapeHTML(p.id)} &bull; ${escapeHTML(p.availability || 'In Stock')}</span>
          </div>
          <div class="product-body">
            <span class="eyebrow">${p.category === 'rtw' ? 'READY-TO-WEAR' : 'SIGNATURE PANTS SET'}</span>
            <h3 class="heading-md">${escapeHTML(p.name)}</h3>
            <p class="product-price">₦${Math.round(Number(p.price) || 0).toLocaleString('en-NG')}</p>
            <p class="body-sm">${escapeHTML(p.details)}</p>
          </div>
        </div>
        <div class="product-card-actions">
          <button type="button" class="btn btn-outline" style="padding:0.65rem 0.8rem; font-size:0.62rem;" onclick="toggleProductStock('${safeId}')">
            Cycle Status
          </button>
          <button type="button" class="btn btn-terracotta" style="padding:0.65rem 0.9rem; font-size:0.62rem;" onclick="deleteProduct('${safeId}')">
            Delete
          </button>
        </div>
      </article>
    `;
  }).join('');

  if (catalogHTML === lastAdminCatalogHTML && grid.children.length === list.length) return;
  lastAdminCatalogHTML = catalogHTML;
  grid.innerHTML = catalogHTML;
}

function renderAdminOrders(filter = currentOrderFilter) {
  currentOrderFilter = filter;
  document.querySelectorAll('[data-order-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-order-filter') === filter);
  });

  const container = document.getElementById('adminOrdersList');
  if (!container) return;

  const entriesWithIndex = (liveDB.ordersAndLeads || []).map((entry, idx) => ({ entry, idx }));
  const filtered = entriesWithIndex.filter(({ entry }) => {
    const isVerified = entry.status === 'Paid & Verified';
    if (filter === 'verified') return isVerified;
    if (filter === 'pending') return !isVerified;
    return true;
  });

  if (filtered.length === 0) {
    lastAdminOrdersHTML = '';
    container.innerHTML = `
      <div class="arch-card" style="grid-column: 1 / -1; text-align:center; padding:2.5rem;">
        <span class="eyebrow-muted">NO ORDERS OR RECEIPTS IN THIS VIEW</span>
        <p class="body-sm" style="margin-top:0.5rem;">When a customer submits a Bank-Transfer order or Bespoke brief on <code>index.html</code>, it appears here automatically.</p>
      </div>
    `;
    return;
  }

  const ordersHTML = filtered.map(({ entry, idx }) => {
    const isVerified = entry.status === 'Paid & Verified';
    const safeEntryId = escapeAttrArg(entry.id || '');
    const safeReceipt = sanitizeUrl(entry.receiptImg);
    const styleRefs = Array.isArray(entry.styleRefs) ? entry.styleRefs.map(sanitizeUrl).filter(Boolean) : [];
    const statusBadge = isVerified
      ? `<span class="filter-pill" style="background:#1F5E4B; color:#FFFFFF; border-color:#1F5E4B; padding:0.25rem 0.7rem; font-size:0.6rem;">&#10003; PAID &amp; VERIFIED</span>`
      : `<span class="filter-pill" style="background:var(--accent-blush); color:var(--accent-text); border-color:var(--accent-terracotta); padding:0.25rem 0.7rem; font-size:0.6rem;">&#9679; ${escapeHTML(entry.status || 'PENDING VERIFICATION')}</span>`;

    return `
      <div class="arch-card" style="background-color:var(--bg-paper);">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
            <span class="eyebrow">${escapeHTML(entry.type)}</span>
            ${statusBadge}
          </div>
          <p class="eyebrow-muted" style="margin-top:0.35rem; font-size:0.62rem;">Logged: ${escapeHTML(entry.timestamp || '')}</p>
          <h3 class="heading-md" style="margin-top:0.4rem;">${escapeHTML(entry.title)}</h3>
          <p class="body-sm" style="margin-top:0.5rem; white-space:pre-line;">${escapeHTML(entry.summary)}</p>

          ${safeReceipt ? `
            <div style="margin-top:1rem; padding:0.85rem; background:var(--bg-ivory); border:1px solid var(--hairline-strong); border-radius:var(--radius-sm); display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:0.85rem;">
                <img
                  src="${escapeHTML(safeReceipt)}"
                  alt="Bank Transfer Receipt"
                  style="width:64px; height:84px; object-fit:cover; border-radius:6px; border:1px solid var(--hairline-strong); cursor:pointer;"
                  onclick="openReceiptModal(${idx}, '${safeEntryId}')"
                />
                <div>
                  <span class="eyebrow" style="color:var(--emerald);">BANK RECEIPT UPLOADED</span>
                  <p class="body-sm" style="font-size:0.78rem;">Click thumbnail or button to inspect full receipt.</p>
                </div>
              </div>
              <button type="button" class="filter-pill" onclick="openReceiptModal(${idx}, '${safeEntryId}')">
                View Receipt &nearr;
              </button>
            </div>
          ` : ''}

          ${styleRefs.length > 0 ? `
            <div style="margin-top:0.85rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
              ${styleRefs.map(src => `<img src="${escapeHTML(src)}" alt="Bespoke Style Reference" style="width:54px; height:72px; object-fit:cover; border-radius:6px; border:1px solid var(--hairline-strong);" />`).join('')}
            </div>
          ` : ''}
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:0.55rem; padding-top:0.85rem; border-top:1px solid var(--hairline);">
          <button
            type="button"
            class="btn ${isVerified ? 'btn-outline' : 'btn-primary'}"
            style="flex:1; padding:0.65rem 0.85rem; font-size:0.62rem;"
            onclick="toggleVerifyOrder(${idx}, '${safeEntryId}')"
          >
            ${isVerified ? 'Mark as Pending' : (canEmailPaymentConfirmation(entry) ? '&#10003; Accept Order &amp; Notify Customer' : '&#10003; Mark Paid & Verified')}
          </button>

          ${entry.customerPhone ? `
            <button
              type="button"
              class="btn"
              style="flex:1; background:#1F5E4B; color:#FFFFFF; border:1px solid #1F5E4B; padding:0.65rem 0.85rem; font-size:0.62rem;"
              onclick="sendWhatsAppReceiptConfirmation(${idx}, '${safeEntryId}')"
            >
              Confirm on WhatsApp &nearr;
            </button>
          ` : ''}

          <button
            type="button"
            class="btn btn-terracotta"
            style="padding:0.65rem 0.85rem; font-size:0.62rem;"
            onclick="deleteSingleOrder(${idx}, '${safeEntryId}')"
          >
            Delete
          </button>
        </div>
      </div>
    `;
  }).join('');

  if (ordersHTML === lastAdminOrdersHTML && container.children.length === filtered.length) return;
  lastAdminOrdersHTML = ordersHTML;
  container.innerHTML = ordersHTML;
}

// Supabase answers "success" even when row-level security blocks a change and nothing was touched.
// Returns how many rows were really changed (-1 = could not tell, treated as success).
async function countAffectedRows(res) {
  try {
    const rows = await res.json();
    return Array.isArray(rows) ? rows.length : -1;
  } catch (_) {
    return -1;
  }
}

function findOrderIndex(list, idx, entryId) {
  if (entryId) {
    return list.findIndex(o => o.id === entryId);
  }
  return idx >= 0 && idx < list.length ? idx : -1;
}

// ---- Customer email when an order is verified -------------------------------------------
const paymentEmailSentIds = new Set();

function isValidEmailAddress(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

// Only real paid orders (with a reference and a total) get a "payment confirmed" email,
// never newsletter sign-ups, enquiries or bespoke briefs.
function canEmailPaymentConfirmation(item) {
  return Boolean(item && isValidEmailAddress(item.customerEmail) && item.orderRef && item.totalAmount);
}

async function sendPaymentConfirmedEmail(item) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);
  try {
    const itemsLine = String(item.summary || '')
      .split('\n')
      .find(line => line.startsWith('Items:'));
    const fields = {
      _subject: `Payment Confirmed — Order ${item.orderRef} — Triumphant Umoren Ltd`,
      _template: 'table',
      _captcha: 'false',
      _replyto: COMPANY_EMAIL,
      _cc: String(item.customerEmail).trim(),
      Order_Reference: item.orderRef,
      Order_Status: 'PAYMENT CONFIRMED',
      Customer_Name: item.customerName || 'Valued Client',
      Customer_Email: String(item.customerEmail).trim(),
      Total_Paid: item.totalAmount,
      Message:
        `Hello ${item.customerName || 'Valued Client'}, we have received and verified your bank transfer for ` +
        `Order ${item.orderRef} (${item.totalAmount}). Your pieces are now being prepared at our atelier for ` +
        `dispatch, and we will share your delivery details shortly. Thank you for choosing Triumphant Umoren Ltd.`
    };
    if (itemsLine) fields.Items_Ordered = itemsLine.replace(/^Items:\s*/, '');

    const res = await fetch(`https://formsubmit.co/ajax/${COMPANY_EMAIL}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(fields),
      signal: controller.signal
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return Boolean(data && (data.success === true || String(data.success).toLowerCase() === 'true'));
  } catch (err) {
    console.warn('Payment confirmation email could not be sent:', err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function notifyCustomerPaymentConfirmed(item) {
  const sent = await sendPaymentConfirmedEmail(item);
  if (sent) {
    paymentEmailSentIds.add(item.id);
    showToast('Customer Emailed', `Payment confirmation sent to ${item.customerEmail}.`);
  } else {
    showToast(
      'Email Not Sent',
      `The order is verified, but the email to ${item.customerEmail} could not be sent. Use "Confirm on WhatsApp" instead.`
    );
  }
}

async function toggleVerifyOrder(idx, entryId = '') {
  const targetIdx = findOrderIndex(liveDB.ordersAndLeads, idx, entryId);
  if (targetIdx < 0 || !liveDB.ordersAndLeads[targetIdx].id) {
    showToast('Not Found', 'This order log is no longer available.');
    return;
  }
  const item = liveDB.ordersAndLeads[targetIdx];
  const newStatus = item.status === 'Paid & Verified' ? 'Pending Verification' : 'Paid & Verified';

  try {
    const res = await authedFetch(
      `${SUPABASE_URL}/rest/v1/tu_orders?id=eq.${encodeURIComponent(item.id)}&select=id`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        },
        body: JSON.stringify({ status: newStatus })
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if ((await countAffectedRows(res)) === 0) {
      throw new Error('Supabase blocked this change. Check the tu_orders update policy for admins');
    }
    item.status = newStatus;
    refreshAdminUI();

    if (newStatus === 'Paid & Verified' && canEmailPaymentConfirmation(item)) {
      const alreadyEmailed = paymentEmailSentIds.has(item.id);
      const sendIt = !alreadyEmailed ||
        window.confirm(`A payment confirmation was already emailed to ${item.customerEmail} in this session. Send it again?`);
      if (sendIt) {
        showToast('Order Verified', `Marked as "Paid & Verified". Emailing ${item.customerEmail}...`);
        notifyCustomerPaymentConfirmed(item); // runs in the background
        return;
      }
    }
    showToast('Order Status Updated', `Marked as "${newStatus}".`);
  } catch (err) {
    if (isAdminUnlocked) showToast('Update Failed', `Could not update order (${err.message}).`);
  }
}

function sendWhatsAppReceiptConfirmation(idx, entryId = '') {
  const targetIdx = findOrderIndex(liveDB.ordersAndLeads, idx, entryId);
  const item = targetIdx >= 0 ? liveDB.ordersAndLeads[targetIdx] : null;
  if (!item || !item.customerPhone) return;

  let cleanPhone = String(item.customerPhone).replace(/\D/g, '');
  if (cleanPhone.length < 7) {
    showToast('Invalid Phone Number', 'This entry does not have a valid WhatsApp phone number.');
    return;
  }
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '234' + cleanPhone.slice(1);
  }

  const msg =
    `*PAYMENT CONFIRMED — TRIUMPHANT UMOREN LTD*\n` +
    `------------------------------\n` +
    `Hello ${item.customerName || 'Valued Client'},\n\n` +
    `We have received and verified your bank transfer receipt for *Order ${item.orderRef || ''}* (${item.totalAmount || ''}). ✅\n\n` +
    `Your pieces are now being prepared at our atelier for dispatch. We will share your delivery tracking details shortly.\n\n` +
    `Warm regards,\n*Triumphant Umoren Ltd*`;

  window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
}

async function deleteSingleOrder(idx, entryId = '') {
  const targetIdx = findOrderIndex(liveDB.ordersAndLeads, idx, entryId);
  const existing = targetIdx >= 0 ? liveDB.ordersAndLeads[targetIdx] : null;
  if (!existing || !existing.id) {
    showToast('Already Removed', 'That order entry was already deleted.');
    return;
  }
  if (!window.confirm(`Delete order log "${existing.title || 'this entry'}"? This cannot be undone.`)) return;

  try {
    const res = await authedFetch(
      `${SUPABASE_URL}/rest/v1/tu_orders?id=eq.${encodeURIComponent(existing.id)}&select=id`,
      { method: 'DELETE', headers: { Prefer: 'return=representation' } }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if ((await countAffectedRows(res)) === 0) {
      throw new Error('Supabase blocked this delete. Check the tu_orders delete policy for admins');
    }
    liveDB.ordersAndLeads = liveDB.ordersAndLeads.filter(o => o.id !== existing.id);
    refreshAdminUI();
    showToast('Entry Removed', 'Order log removed from database.');
  } catch (err) {
    if (isAdminUnlocked) showToast('Delete Failed', `Could not delete order (${err.message}).`);
  }
}

function openReceiptModal(idx, entryId = '') {
  const targetIdx = findOrderIndex(liveDB.ordersAndLeads, idx, entryId);
  const item = targetIdx >= 0 ? liveDB.ordersAndLeads[targetIdx] : null;
  const safeReceipt = sanitizeUrl(item?.receiptImg);
  if (!item || !safeReceipt) return;

  let modal = document.getElementById('adminReceiptLightbox');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'adminReceiptLightbox';
    modal.className = 'modal-backdrop';
    modal.onclick = e => { if (e.target === modal) modal.classList.remove('open'); };
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal-card" style="max-width:540px; padding:1.5rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; padding-bottom:1rem; border-bottom:1px solid var(--hairline);">
        <div>
          <span class="eyebrow">UPLOADED PAYMENT RECEIPT</span>
          <h3 class="heading-md">${escapeHTML(item.title)}</h3>
        </div>
        <button type="button" class="filter-pill" onclick="document.getElementById('adminReceiptLightbox').classList.remove('open')">Close &times;</button>
      </div>
      <div style="margin-top:1rem; max-height:70vh; overflow-y:auto; text-align:center; background:var(--bg-surface); padding:0.75rem; border-radius:var(--radius-sm);">
        <img src="${escapeHTML(safeReceipt)}" alt="Full Bank Receipt" style="max-width:100%; height:auto; margin:0 auto; border-radius:8px;" />
      </div>
    </div>
  `;
  modal.classList.add('open');
}

async function clearAllOrders() {
  if (!liveDB.ordersAndLeads || liveDB.ordersAndLeads.length === 0) {
    showToast('Already Empty', 'There are no order logs to clear.');
    return;
  }
  if (!window.confirm('Clear ALL incoming order logs and uploaded receipts? This cannot be undone.')) return;
  try {
    const res = await authedFetch(
      `${SUPABASE_URL}/rest/v1/tu_orders?id=not.is.null`,
      { method: 'DELETE' }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    liveDB.ordersAndLeads = [];
    refreshAdminUI();
    showToast('Logs Cleared', 'All incoming order logs have been cleared.');
  } catch (err) {
    if (isAdminUnlocked) showToast('Clear Failed', `Could not clear orders (${err.message}).`);
  }
}

function refreshAdminUI() {
  if (!isAdminUnlocked) return;
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setText('statTotalProducts', liveDB.catalogProducts.length);
  setText('navCatalogCount', liveDB.catalogProducts.length);
  setText('statTotalGallery', liveDB.galleryItems.length);
  setText('navGalleryCount', liveDB.galleryItems.length);
  setText('statTotalOrders', liveDB.ordersAndLeads.length);
  setText('navOrderCount', liveDB.ordersAndLeads.length);

  const bank = liveDB.bankDetails || {};
  const hasBank = Boolean(bank.bankName && bank.accountNumber && bank.accountName);
  setText('statBankAcct', hasBank ? bank.accountNumber : '—');
  setText('statBankName', hasBank ? `${bank.bankName} (${bank.accountName})` : 'Not configured yet');

  const activeEl = document.activeElement;
  const bankInput = document.getElementById('cmsBankInput');
  const acctInput = document.getElementById('cmsAcctInput');
  const holderInput = document.getElementById('cmsAcctHolderInput');
  if (bankInput && activeEl !== bankInput) bankInput.value = bank.bankName || '';
  if (acctInput && activeEl !== acctInput) acctInput.value = bank.accountNumber || '';
  if (holderInput && activeEl !== holderInput) holderInput.value = bank.accountName || '';

  renderAdminCatalog(currentAdminFilter);
  renderAdminGallery(currentGalleryFilter);
  renderAdminOrders(currentOrderFilter);
}

function exportDatabaseJSON() {
  const blob = new Blob([JSON.stringify(liveDB, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'triumphant-umoren-db.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Database Exported', 'Downloaded triumphant-umoren-db.json');
}

async function resetDatabaseToDefaults() {
  if (!window.confirm('Reset the catalog and gallery back to the default items?\n\nYour bank details and customer orders will be preserved.')) {
    return;
  }
  const saved = await mutateAndSaveCloudDB(db => {
    db.catalogProducts = JSON.parse(JSON.stringify(defaultCatalogProducts));
    db.galleryItems = JSON.parse(JSON.stringify(defaultGalleryItems));
  }, 'Reset Catalog & Gallery to Defaults');

  if (saved) {
    showToast(
      'Catalog & Gallery Reset',
      `Restored ${defaultCatalogProducts.length} catalog pieces and ${defaultGalleryItems.length} gallery items. Bank details & orders preserved.`
    );
  }
}

function scrollToAdminSection(id) {
  document.querySelectorAll('.desktop-nav-link[data-sec]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-sec') === id);
  });
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function openAdminMobileMenu() {
  document.getElementById('adminMobileDrawer')?.classList.add('open');
}

function closeAdminMobileMenu() {
  document.getElementById('adminMobileDrawer')?.classList.remove('open');
}

// Light mode is the default on every visit. Dark mode only switches on when the visitor
// clicks the theme button, and is remembered for this browser tab only (never for future visits).
function saveThemeChoice(mode) {
  try { sessionStorage.setItem(THEME_STORAGE_KEY, mode); } catch (_) {}
}

function toggleAdminTheme() {
  const root = document.documentElement;
  if (root.getAttribute('data-theme') === 'dark') {
    root.removeAttribute('data-theme');
    saveThemeChoice('light');
  } else {
    root.setAttribute('data-theme', 'dark');
    saveThemeChoice('dark');
  }
}

let toastTimeout = null;
function showToast(title, msg) {
  const el = document.getElementById('siteToast');
  const titleEl = document.getElementById('toastTitle');
  const msgEl = document.getElementById('toastMsg');
  if (!el || !titleEl || !msgEl) return;
  titleEl.textContent = title;
  msgEl.textContent = msg;
  el.classList.add('show');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 4200);
}

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!isAdminUnlocked) return;
  document.getElementById('adminReceiptLightbox')?.classList.remove('open');
  closeAdminMobileMenu();
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && isAdminUnlocked) loadFromCloudDB(false);
});

if (syncChannel) {
  syncChannel.onmessage = event => {
    if (isAdminUnlocked && event.data && (event.data.type === 'DB_UPDATED' || event.data.type === 'NEW_ORDER_LOGGED')) {
      loadFromCloudDB(false);
    }
  };
}

window.addEventListener('storage', e => {
  if (isAdminUnlocked && !isSavingDB && e.key === STOREFRONT_CACHE_KEY && e.newValue) {
    try {
      const publicState = normalizePublicState(JSON.parse(e.newValue));
      liveDB = { ...publicState, ordersAndLeads: liveDB.ordersAndLeads };
      refreshAdminUI();
    } catch (_) {}
  }
});

window.addEventListener('DOMContentLoaded', () => {
  // Forget any "dark" choice saved by earlier versions of this site, then start in light mode.
  try { localStorage.removeItem(THEME_STORAGE_KEY); } catch (_) {}
  let savedTheme = '';
  try { savedTheme = sessionStorage.getItem(THEME_STORAGE_KEY) || ''; } catch (_) {}
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  initAdminAuth();
});