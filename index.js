/* ==========================================================================
   TRIUMPHANT UMOREN LTD — LIVE CLOUD STOREFRONT ENGINE (index.js)
   100% Synced with admin.js | Supabase PostgreSQL + Direct On-Site Checkout
   ========================================================================== */

const SUPABASE_URL = 'https://dvdjxyampgfkbbbryhdb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2ZGp4eWFtcGdma2JiYnJ5aGRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NDgwMjIsImV4cCI6MjExMDIyNDAyMn0.aXio7ZJRvkJqPX6Gm8iwxEY_-foiZG4EGU11RpuCgu0';
const COMPANY_WHATSAPP_NUMBER = '2348142282502';
const COMPANY_EMAIL = 'concierge@triumphantumoren.com';
const DB_STORAGE_KEY = 'TU_SHARED_DB_V1';
const THEME_STORAGE_KEY = 'TU_THEME_PREF';
const syncChannel = ('BroadcastChannel' in window) ? new BroadcastChannel('tu_atelier_sync') : null;

function isCloudConfigured() {
  return (
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_ANON_KEY.includes('PASTE_YOUR')
  );
}

function getSupabaseHeaders(extra = {}) {
  const headers = { apikey: SUPABASE_ANON_KEY, ...extra };
  if (SUPABASE_ANON_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  return headers;
}

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// UNIFIED 3-STEP BRAND LOGO FALLBACK (Logo.png -> logo.png -> Logo.jpg -> SVG)
function handleBrandLogoFallback(imgEl) {
  if (!imgEl) return;
  const step = Number(imgEl.dataset.fallbackStep || 0);
  if (step === 0) {
    imgEl.dataset.fallbackStep = '1';
    imgEl.src = 'Media/logo.png';
  } else if (step === 1) {
    imgEl.dataset.fallbackStep = '2';
    imgEl.src = 'Media/Logo.jpg';
  } else {
    imgEl.style.display = 'none';
    const siblingSvg = imgEl.parentElement ? imgEl.parentElement.querySelector('.brand-logo-fallback') : null;
    if (siblingSvg) siblingSvg.style.display = 'block';
  }
}

// AUTOMATED EMAIL DISPATCH
async function sendWebsiteEmailNotification(subject, payloadFields, replyToEmail = '') {
  try {
    const bodyData = {
      _subject: subject,
      _template: 'table',
      _captcha: 'false',
      ...payloadFields
    };
    if (replyToEmail) {
      bodyData._replyto = replyToEmail;
      bodyData._cc = replyToEmail;
    }
    await fetch(`https://formsubmit.co/ajax/${COMPANY_EMAIL}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(bodyData)
    });
  } catch (err) {
    console.warn('Email notification queued locally:', err);
  }
}

// HERO LOOKBOOK SLIDES
const heroSlides = [
  {
    bgNum: '26',
    counter: '01 / 03',
    categoryTag: 'Category: Signature Pants Sets',
    topRight: '#STYLED FOR EXCELLENCE',
    titleLeft: 'where<br/><span class="dash">&mdash;</span> elegance',
    titleRight: 'commands<br/><span class="dash">&mdash;</span> presence',
    subtitle: 'Explore curated pants-set collections, executive corporate suiting, and occasion couture crafted for modern leadership.',
    badgeNum: '02',
    badgeLabel: 'Signature Looks — Pants Sets',
    img: 'Media/Pants.jpg',
    videoTitle: 'Signature Pants Sets Reel',
    videoSrc: 'Media/VID-20261130-WA0006.mp4'
  },
  {
    bgNum: '02',
    counter: '02 / 03',
    categoryTag: 'Category: Executive Corporate Bespoke',
    topRight: '#BOARDROOM AUTHORITY',
    titleLeft: 'tailored<br/><span class="dash">&mdash;</span> for',
    titleRight: 'modern<br/><span class="dash">&mdash;</span> power',
    subtitle: 'Bespoke corporate trousers, skirts, blazers, complete suits, pants suits, and skirt suits drafted to your posture.',
    badgeNum: '05',
    badgeLabel: 'Executive Bespoke — Corporate',
    img: 'Media/Blazzer.jpg',
    videoTitle: 'Executive Corporate Reel',
    videoSrc: 'Media/VID-20261130-WA0009.mp4'
  },
  {
    bgNum: '03',
    counter: '03 / 03',
    categoryTag: 'Category: Fashion Academy & Couture',
    topRight: '#CRAFT & EDUCATION',
    titleLeft: 'crafted<br/><span class="dash">&mdash;</span> with',
    titleRight: 'true<br/><span class="dash">&mdash;</span> mastery',
    subtitle: 'Hands-on pattern drafting, garment construction, and statement couture engineered with dignity and confidence.',
    badgeNum: '08',
    badgeLabel: 'Atelier & Academy — Calabar',
    img: 'Media/Casual.jpg',
    videoTitle: 'Atelier & Academy Reel',
    videoSrc: 'Media/VID-20261130-WA0007.mp4'
  }
];
let currentSlideIdx = 0;

// DEFAULT CATALOG & GALLERY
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

let catalogProducts = [...defaultCatalogProducts];
let galleryItems = [...defaultGalleryItems];
let pendingReceiptDataUrl = '';
let bespokeStyleRefImages = [];

function applyDatabasePayload(db) {
  if (!db) return;

  // Respect exact array from DB (including empty array if Admin intentionally cleared items)
  if (Array.isArray(db.catalogProducts)) {
    catalogProducts = db.catalogProducts;
  }

  if (Array.isArray(db.galleryItems)) {
    const blockedCategories = ['behind the scenes', 'events', 'brand/team'];
    const blockedTitles = [
      'atelier pattern drafting & cutting',
      'practical trouser drafting cohort',
      'private client showcase & trunk show',
      'triumphant umoren atelier leadership'
    ];
    galleryItems = db.galleryItems.filter(item => {
      const cat = (item.category || '').trim().toLowerCase();
      const title = (item.title || '').trim().toLowerCase();
      const imgUrl = (item.img || '').trim().toLowerCase();
      return (
        !blockedCategories.includes(cat) &&
        !blockedTitles.includes(title) &&
        !imgUrl.includes('images.unsplash.com')
      );
    });
  }

  if (db.bankDetails) {
    const bankNameEl = document.getElementById('bankNameText');
    const bankAcctEl = document.getElementById('bankAcctText');
    const bankHolderEl = document.getElementById('bankHolderText');
    if (bankNameEl && db.bankDetails.bankName) bankNameEl.textContent = db.bankDetails.bankName;
    if (bankAcctEl && db.bankDetails.accountNumber) bankAcctEl.textContent = db.bankDetails.accountNumber;
    if (bankHolderEl && db.bankDetails.accountName) bankHolderEl.textContent = db.bankDetails.accountName;
  }

  renderHomeFeatured();
  const activeColBtn = document.querySelector('[data-col-btn].active');
  renderCollection(activeColBtn ? activeColBtn.getAttribute('data-col-btn') : 'all');
  const activeGalBtn = document.querySelector('[data-gal-btn].active');
  renderGallery(activeGalBtn ? activeGalBtn.getAttribute('data-gal-btn') : 'All');
  renderBag();
}

async function syncFromSharedDatabase() {
  const cachedRaw = localStorage.getItem(DB_STORAGE_KEY);
  if (cachedRaw) {
    try {
      applyDatabasePayload(JSON.parse(cachedRaw));
    } catch (_) {}
  }
  if (!isCloudConfigured()) return;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/tu_store_state?id=eq.1&select=payload`, {
      headers: getSupabaseHeaders()
    });
    if (!res.ok) return;
    const rows = await res.json();
    if (rows.length > 0 && rows[0].payload) {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(rows[0].payload));
      applyDatabasePayload(rows[0].payload);
    }
  } catch (err) {
    console.error('Supabase sync error:', err);
  }
}

function compressReceiptFile(file, maxWidth = 850, quality = 0.8) {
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

async function previewReceiptImage(input) {
  if (input.files && input.files[0]) {
    pendingReceiptDataUrl = await compressReceiptFile(input.files[0]);
    const wrap = document.getElementById('chkReceiptPreviewWrap');
    const img = document.getElementById('chkReceiptPreviewImg');
    if (img) img.src = pendingReceiptDataUrl;
    if (wrap) wrap.style.display = 'flex';
  }
}

async function handleBespokeStyleFiles(input) {
  const files = Array.from(input.files || []).slice(0, 5);
  const grid = document.getElementById('bspStylePreviewGrid');
  bespokeStyleRefImages = [];
  if (!grid) return;
  if (files.length === 0) {
    grid.style.display = 'none';
    grid.innerHTML = '';
    return;
  }
  for (const file of files) {
    if (file.size > 10 * 1024 * 1024) {
      showToast('File Too Large', `${file.name} exceeds the 10 MB limit and was skipped.`);
      continue;
    }
    const dataUrl = await compressReceiptFile(file, 700, 0.78);
    bespokeStyleRefImages.push({ name: file.name, dataUrl });
  }
  grid.style.display = 'flex';
  grid.innerHTML = bespokeStyleRefImages
    .map(item => `<img src="${item.dataUrl}" alt="${escapeHTML(item.name)}" title="${escapeHTML(item.name)}" class="style-preview-thumb" />`)
    .join('');
}

async function logOrderOrLeadToSharedDB(type, title, summary, extraData = {}) {
  try {
    let db = {
      bankDetails: { bankName: 'Zenith Bank PLC', accountName: 'Triumphant Umoren Ltd', accountNumber: '1029384756' },
      catalogProducts,
      galleryItems,
      ordersAndLeads: []
    };
    if (isCloudConfigured()) {
      const getRes = await fetch(`${SUPABASE_URL}/rest/v1/tu_store_state?id=eq.1&select=payload`, {
        headers: getSupabaseHeaders()
      });
      if (getRes.ok) {
        const rows = await getRes.json();
        if (rows.length > 0 && rows[0].payload) db = rows[0].payload;
      }
    } else {
      const raw = localStorage.getItem(DB_STORAGE_KEY);
      if (raw) db = JSON.parse(raw);
    }
    if (!Array.isArray(db.ordersAndLeads)) db.ordersAndLeads = [];
    db.ordersAndLeads.unshift({
      id: 'ORD-' + Date.now(),
      type,
      title,
      summary,
      timestamp: new Date().toLocaleString(),
      status: extraData.status || 'Pending Verification',
      receiptImg: extraData.receiptImg || '',
      styleRefs: extraData.styleRefs || [],
      customerName: extraData.customerName || '',
      customerEmail: extraData.customerEmail || '',
      customerPhone: extraData.customerPhone || '',
      orderRef: extraData.orderRef || '',
      totalAmount: extraData.totalAmount || ''
    });
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    if (syncChannel) syncChannel.postMessage({ type: 'NEW_ORDER_LOGGED' });
    if (isCloudConfigured()) {
      await fetch(`${SUPABASE_URL}/rest/v1/tu_store_state`, {
        method: 'POST',
        headers: getSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal'
        }),
        body: JSON.stringify({
          id: 1,
          payload: db,
          updated_at: new Date().toISOString()
        })
      });
    }
  } catch (err) {
    console.error('Error logging order to cloud DB:', err);
  }
}

let bag = [];
let wishlistIds = [];
let activeCurrency = 'NGN';
const currencyRates = {
  NGN: { symbol: '₦', rate: 1 },
  USD: { symbol: '$', rate: 0.00065 },
  GBP: { symbol: '£', rate: 0.00051 }
};
let orderReference = 'TU-2026-' + Math.floor(1000 + Math.random() * 9000);

function formatNaira(n) {
  const cfg = currencyRates[activeCurrency] || currencyRates.NGN;
  const converted = Number(n) * cfg.rate;
  if (activeCurrency === 'NGN') {
    return cfg.symbol + Math.round(converted).toLocaleString('en-NG');
  }
  return cfg.symbol + Number(converted.toFixed(2)).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}

function setCurrency(curr) {
  activeCurrency = curr;
  document.querySelectorAll('.currency-switch-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-curr') === curr);
  });
  renderHomeFeatured();
  const activeColBtn = document.querySelector('[data-col-btn].active');
  const currentFilter = activeColBtn ? activeColBtn.getAttribute('data-col-btn') : 'all';
  renderCollection(currentFilter);
  renderBag();
  showToast('Currency Updated', `Prices are now displayed in ${curr} (${currencyRates[curr].symbol}).`);
}

function navigateTo(viewId) {
  document.querySelectorAll('.view-section').forEach(sec => {
    sec.classList.toggle('active', sec.id === 'view-' + viewId);
  });
  document.querySelectorAll('.desktop-nav-link').forEach(link => {
    const navTarget = link.getAttribute('data-nav');
    const isActive = (navTarget === viewId) || (viewId === 'president' && navTarget === 'about');
    link.classList.toggle('active', isActive);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleMobileMenu(open) {
  if (open && window.innerWidth > 1024) return;
  const overlay = document.getElementById('mobileMenuOverlay');
  overlay.classList.toggle('open', open);
  overlay.classList.toggle('is-open', open);
}

window.addEventListener('resize', () => {
  if (window.innerWidth > 1024) {
    const overlay = document.getElementById('mobileMenuOverlay');
    if (overlay) overlay.classList.remove('open', 'is-open');
  }
});

function toggleSiteTheme() {
  const root = document.documentElement;
  const isDark = root.getAttribute('data-theme') === 'dark';
  if (isDark) {
    root.removeAttribute('data-theme');
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    showToast('Editorial Light Mode', 'Switched to Warm Alabaster & Gold palette.');
  } else {
    root.setAttribute('data-theme', 'dark');
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    showToast('Editorial Dark Mode', 'Switched to Smoked Espresso & Gold palette.');
  }
}

function toggleNavAccordion(triggerBtn) {
  const group = triggerBtn.closest('.nav-accordion-group');
  if (group) group.classList.toggle('open');
}

function toggleSearchOverlay(forceState) {
  const el = document.getElementById('searchGlassOverlay');
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !el.classList.contains('open');
  el.classList.toggle('open', shouldOpen);
  if (shouldOpen) {
    setTimeout(() => document.getElementById('quickSearchInput').focus(), 100);
  }
}

function handleQuickSearch(query) {
  const q = query.trim().toLowerCase();
  const resultsEl = document.getElementById('quickSearchResults');
  if (!q) {
    resultsEl.innerHTML = `<span>Try searching: <em>Sovereign Pants Set</em>, <em>Blazers</em>, <em>Beginners Course</em>, or <em>Bezaleel</em>.</span>`;
    return;
  }
  const matchedProducts = catalogProducts.filter(p =>
    p.name.toLowerCase().includes(q) || p.details.toLowerCase().includes(q)
  );
  if (matchedProducts.length === 0) {
    resultsEl.innerHTML = `<span>No exact catalog matches for "${escapeHTML(query)}". <button class="btn-text" style="color:var(--accent-terracotta); border-color:var(--accent-terracotta); margin-left:0.5rem;" onclick="toggleSearchOverlay(false); openBookingTab('bespoke')">Request Custom Bespoke &rarr;</button></span>`;
    return;
  }
  resultsEl.innerHTML = matchedProducts.map(p => `
    <div style="display:flex; align-items:center; justify-content:space-between; padding:0.45rem 0; border-bottom:1px solid var(--hairline);">
      <span>${escapeHTML(p.name)} &mdash; <strong style="color:var(--accent-terracotta);">${formatNaira(p.price)}</strong></span>
      <button type="button" class="filter-pill" style="padding:0.25rem 0.7rem; font-size:0.65rem;" onclick="toggleSearchOverlay(false); openProductModal('${escapeHTML(p.id)}')">View</button>
    </div>
  `).join('');
}

function handleWishlistClick() {
  if (wishlistIds.length === 0 && catalogProducts.length > 0) {
    wishlistIds.push(catalogProducts[0].id);
    const badge = document.getElementById('wishlistBadge');
    badge.style.display = 'inline-flex';
    badge.textContent = wishlistIds.length;
    showToast('Saved to Wishlist', `${catalogProducts[0].name} has been bookmarked.`);
  } else {
    showToast('Your Saved Wishlist', `Viewing ${wishlistIds.length} saved lookbook piece(s) in the Collection.`);
  }
  navigateTo('collection');
}

function syncHeroSlideVideo(slide, autoPlay = false) {
  const video = document.getElementById('heroReelVideo');
  const fallback = document.getElementById('heroVideoFallback');
  const titleTag = document.getElementById('heroVideoTitleTag');
  const fallbackTitle = document.getElementById('heroVideoFallbackTitle');
  const fallbackText = document.getElementById('heroVideoFallbackText');
  if (titleTag) titleTag.textContent = slide.videoTitle.toUpperCase();
  if (fallbackTitle) fallbackTitle.textContent = slide.videoTitle;
  if (fallbackText) {
    fallbackText.innerHTML = `Add your video file as <strong>${escapeHTML(slide.videoSrc)}</strong> (or update <code>videoSrc</code> in <code>heroSlides</code> inside <code>index.js</code>).`;
  }
  if (video) {
    video.pause();
    video.style.display = 'block';
    if (fallback) fallback.style.display = 'none';
    video.src = slide.videoSrc;
    video.load();
    if (autoPlay) video.play().catch(() => {});
  }
}

function handleHeroVideoError() {
  const video = document.getElementById('heroReelVideo');
  const fallback = document.getElementById('heroVideoFallback');
  if (video) video.style.display = 'none';
  if (fallback) fallback.style.display = 'block';
}

function stepHeroSlide(dir) {
  currentSlideIdx = (currentSlideIdx + dir + heroSlides.length) % heroSlides.length;
  const s = heroSlides[currentSlideIdx];
  document.getElementById('heroBgNumeral').textContent = s.bgNum;
  document.getElementById('heroCounterText').textContent = s.counter;
  document.getElementById('heroSlideCategoryTag').textContent = s.categoryTag;
  document.getElementById('heroTopRightTag').textContent = s.topRight;
  document.getElementById('heroTitleLeft').innerHTML = s.titleLeft;
  document.getElementById('heroTitleRight').innerHTML = s.titleRight;
  document.getElementById('heroSlideSubtitle').textContent = s.subtitle;
  document.getElementById('heroBadgeNum').textContent = s.badgeNum;
  document.getElementById('heroBadgeLabel').textContent = s.badgeLabel;
  document.getElementById('heroMainImg').src = s.img;
  const box = document.getElementById('heroVideoBox');
  const isVideoOpen = box && box.classList.contains('active');
  syncHeroSlideVideo(s, isVideoOpen);
}

function toggleHeroVideo() {
  const box = document.getElementById('heroVideoBox');
  const btn = document.getElementById('heroVideoToggleBtn');
  const video = document.getElementById('heroReelVideo');
  const isOpening = !box.classList.contains('active');
  box.classList.toggle('active', isOpening);
  btn.innerHTML = isOpening ? '&times; Show Editorial Still' : '&#9654; Watch Lookbook Reel';
  if (isOpening) {
    syncHeroSlideVideo(heroSlides[currentSlideIdx], true);
  } else if (video) {
    video.pause();
  }
}

function createProductCardHTML(p) {
  const isSoon = p.availability.toLowerCase().includes('coming soon') || p.availability.toLowerCase().includes('sold out');
  return `
    <article class="product-card">
      <div>
        <div class="product-media" onclick="openProductModal('${escapeHTML(p.id)}')">
          <img src="${escapeHTML(p.img)}" alt="${escapeHTML(p.name)}" />
          <span class="badge-pill">${escapeHTML(p.availability)}</span>
        </div>
        <div class="product-body">
          <div class="product-title-row">
            <h3 class="heading-md" style="cursor:pointer;" onclick="openProductModal('${escapeHTML(p.id)}')">${escapeHTML(p.name)}</h3>
            <span class="product-price">${formatNaira(p.price)}</span>
          </div>
          <p class="body-sm">${escapeHTML(p.details)}</p>
          <div class="swatch-row">
            ${(p.colors || []).map(c => `<span class="color-chip">${escapeHTML(c)}</span>`).join('')}
          </div>
          <p class="eyebrow-muted" style="font-size:0.64rem;">Sizes: ${(p.sizes || []).map(escapeHTML).join(' • ')}</p>
        </div>
      </div>
      <div class="product-card-actions">
        ${isSoon ? `
          <button class="btn btn-outline" onclick="showToast('Waitlist Alert', 'You will be notified when ${escapeHTML(p.name)} is available.')">
            Notify When Available
          </button>
        ` : `
          <button class="btn btn-primary" onclick="openProductModal('${escapeHTML(p.id)}')">
            Select &amp; Order
          </button>
          <button class="btn btn-outline" onclick="openBookingTab('bespoke', '${escapeHTML(p.name)}')">
            Custom Fit
          </button>
        `}
      </div>
    </article>
  `;
}

function renderHomeFeatured() {
  const grid = document.getElementById('homeFeaturedGrid');
  if (!grid) return;
  const featured = catalogProducts.filter(p => p.category === 'pants-sets').slice(0, 3);
  grid.innerHTML = featured.map(createProductCardHTML).join('');
}

function renderCollection(filter = 'all') {
  const grid = document.getElementById('collectionGrid');
  if (!grid) return;
  const list = filter === 'all' ? catalogProducts : catalogProducts.filter(p => p.category === filter);
  grid.innerHTML = list.map(createProductCardHTML).join('');
}

function filterCollection(cat) {
  document.querySelectorAll('[data-col-btn]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-col-btn') === cat);
  });
  renderCollection(cat);
}

function openProductModal(id) {
  const p = catalogProducts.find(item => item.id === id);
  if (!p) return;
  document.getElementById('modalSkuLabel').textContent = `${p.id} • ${p.availability}`;
  document.getElementById('productModalBody').innerHTML = `
    <div class="grid-2" style="align-items:center;">
      <div style="border-radius:var(--radius-md); overflow:hidden; aspect-ratio:3/4; border:1px solid var(--hairline);">
        <img src="${escapeHTML(p.img)}" alt="${escapeHTML(p.name)}" style="width:100%; height:100%;" />
      </div>
      <div style="display:flex; flex-direction:column; gap:1.15rem;">
        <span class="eyebrow">READY-TO-WEAR COLLECTION</span>
        <h2 class="heading-lg">${escapeHTML(p.name)}</h2>
        <p class="product-price" style="font-size:1.25rem;">${formatNaira(p.price)}</p>
        <p class="body-sm">${escapeHTML(p.details)}</p>
        <div>
          <label class="eyebrow-muted" style="display:block; margin-bottom:0.4rem;">Select Colour</label>
          <select id="modalColor" class="input-field">
            ${(p.colors || []).map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="eyebrow-muted" style="display:block; margin-bottom:0.4rem;">Select Size</label>
          <select id="modalSize" class="input-field">
            ${(p.sizes || []).map(s => `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" onclick="addModalToBag('${escapeHTML(p.id)}')">
          Add to Bag (Direct On-Site Checkout) &rarr;
        </button>
      </div>
    </div>
  `;
  document.getElementById('productModalBackdrop').classList.add('open');
}

function closeProductModal() {
  document.getElementById('productModalBackdrop').classList.remove('open');
}

function addModalToBag(id) {
  const color = document.getElementById('modalColor').value;
  const size = document.getElementById('modalSize').value;
  closeProductModal();
  addToBag(id, color, size);
}

function addToBag(id, color, size) {
  const p = catalogProducts.find(item => item.id === id);
  if (!p) return;
  const confirmedBox = document.getElementById('rtwOrderConfirmedBox');
  if (confirmedBox) confirmedBox.style.display = 'none';
  const existing = bag.find(i => i.id === id && i.color === color && i.size === size);
  if (existing) {
    existing.qty += 1;
  } else {
    bag.push({ id: p.id, name: p.name, price: p.price, color, size, img: p.img, qty: 1 });
  }
  renderBag();
  toggleBagDrawer(true);
  showToast('Added to Bag', `${p.name} (${color}, ${size})`);
}

function renderBag() {
  const count = bag.reduce((sum, i) => sum + i.qty, 0);
  const total = bag.reduce((sum, i) => sum + i.price * i.qty, 0);
  document.getElementById('bagCountBadge').textContent = count;
  document.getElementById('bagSubtotalText').textContent = formatNaira(total);
  document.getElementById('orderRefDisplay').textContent = 'REF: ' + orderReference;
  const listEl = document.getElementById('bagItemsList');
  const workflowEl = document.getElementById('bankWorkflowSection');
  const confirmedBox = document.getElementById('rtwOrderConfirmedBox');
  if (bag.length === 0) {
    const isShowingConfirmation = confirmedBox && confirmedBox.style.display !== 'none';
    listEl.innerHTML = isShowingConfirmation
      ? ''
      : `<p class="body-sm" style="text-align:center; padding:2.5rem 0;">Your Atelier Bag is currently empty.</p>`;
    workflowEl.style.display = 'none';
  } else {
    workflowEl.style.display = 'block';
    listEl.innerHTML = bag.map((item, idx) => `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:0.85rem; background:var(--bg-surface); border:1px solid var(--hairline); border-radius:var(--radius-sm);">
        <img src="${escapeHTML(item.img)}" alt="${escapeHTML(item.name)}" style="width:54px; height:68px; border-radius:6px; object-fit:cover;" />
        <div style="flex:1;">
          <p style="font-family:var(--font-serif); font-size:1.1rem; font-weight:600;">${escapeHTML(item.name)}</p>
          <p class="eyebrow-muted" style="font-size:0.65rem;">${escapeHTML(item.color)} &bull; ${escapeHTML(item.size)}</p>
          <p class="product-price" style="font-size:0.8rem;">${formatNaira(item.price)} &times; ${item.qty}</p>
        </div>
        <button class="filter-pill" style="padding:0.25rem 0.6rem;" onclick="removeBagItem(${idx})">&times;</button>
      </div>
    `).join('');
  }
}

function removeBagItem(idx) {
  bag.splice(idx, 1);
  renderBag();
}

function clearBag() {
  bag = [];
  const confirmedBox = document.getElementById('rtwOrderConfirmedBox');
  if (confirmedBox) confirmedBox.style.display = 'none';
  renderBag();
}

function toggleBagDrawer(open) {
  if (open) renderBag();
  document.getElementById('bagDrawerBackdrop').classList.toggle('open', open);
}

function copyBankAccount() {
  const acct = document.getElementById('bankAcctText').textContent.trim();
  navigator.clipboard?.writeText(acct).catch(() => {});
  showToast('Account Number Copied', `Copied ${acct} to clipboard.`);
}

function triggerWhatsApp(msg) {
  showToast('Opening WhatsApp Concierge', 'Redirecting you to Triumphant Umoren Ltd on WhatsApp...');
  const encodedMsg = encodeURIComponent(msg);
  window.open(`https://wa.me/${COMPANY_WHATSAPP_NUMBER}?text=${encodedMsg}`, '_blank');
}

async function confirmBankTransferOrder(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('chkSubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Confirming Order...';
  }
  const name = document.getElementById('chkName').value.trim();
  const email = document.getElementById('chkEmail').value.trim();
  const phone = document.getElementById('chkPhone').value.trim();
  const sender = document.getElementById('chkSender').value.trim();
  const addr = document.getElementById('chkAddress').value.trim();
  const total = bag.reduce((sum, i) => sum + i.price * i.qty, 0);
  const formattedTotal = formatNaira(total);
  const itemsListText = bag.map(i => `${i.qty}x ${i.name} (${i.color}, ${i.size})`).join(' | ');
  const itemsHtml = bag.map(i => `<li>${i.qty}x <strong>${escapeHTML(i.name)}</strong> (${escapeHTML(i.color)}, ${escapeHTML(i.size)}) &mdash; ${formatNaira(i.price * i.qty)}</li>`).join('');
  const currentRef = orderReference;

  await logOrderOrLeadToSharedDB(
    'READY-TO-WEAR ORDER',
    `${currentRef} — ${name} (${formattedTotal})`,
    `Items: ${itemsListText}\nEmail: ${email} | Phone: ${phone} | Sender: ${sender}\nDelivery: ${addr}`,
    {
      status: 'Pending Verification (Receipt Uploaded)',
      receiptImg: pendingReceiptDataUrl,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      orderRef: currentRef,
      totalAmount: formattedTotal
    }
  );

  await sendWebsiteEmailNotification(
    `Order Confirmation ${currentRef} — Triumphant Umoren Ltd`,
    {
      Order_Reference: currentRef,
      Order_Status: 'CONFIRMED ON WEBSITE',
      Customer_Name: name,
      Customer_Email: email,
      Customer_Phone: phone,
      Items_Ordered: itemsListText,
      Total_Paid: formattedTotal,
      Transfer_Sender: sender,
      Delivery_Address: addr,
      Message: `Thank you for shopping with Triumphant Umoren Ltd. Your Ready-to-Wear order (${currentRef}) has been received and confirmed on our website.`
    },
    email
  );

  const confirmedBox = document.getElementById('rtwOrderConfirmedBox');
  if (confirmedBox) {
    confirmedBox.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem;">
        <span class="eyebrow" style="color:var(--emerald);">&#10003; READY-TO-WEAR ORDER CONFIRMED</span>
        <span style="font-family:var(--font-mono); font-size:0.72rem; font-weight:700;">${escapeHTML(currentRef)}</span>
      </div>
      <h4 class="heading-md">Thank you, ${escapeHTML(name)}!</h4>
      <p class="body-sm">
        Your payment receipt has been logged and your order is confirmed. A confirmation email has been sent to <strong>${escapeHTML(email)}</strong>.
      </p>
      <div style="padding:0.85rem; background:var(--bg-paper); border-radius:var(--radius-sm); border:1px solid var(--hairline); font-size:0.82rem;">
        <p style="font-weight:600; margin-bottom:0.35rem;">Order Summary (${formattedTotal}):</p>
        <ul style="padding-left:1rem; list-style:disc; display:flex; flex-direction:column; gap:0.25rem;">
          ${itemsHtml}
        </ul>
        <p style="margin-top:0.65rem; color:var(--ink-muted);"><strong>Delivery Address:</strong> ${escapeHTML(addr)}</p>
      </div>
      <div style="display:flex; gap:0.6rem; flex-wrap:wrap; margin-top:0.35rem;">
        <button type="button" class="btn btn-primary" style="flex:1;" onclick="window.print()">Print Receipt</button>
        <button type="button" class="btn btn-outline" style="flex:1;" onclick="toggleBagDrawer(false)">Continue Shopping</button>
      </div>
    `;
    confirmedBox.style.display = 'flex';
  }
  showToast(`Order ${currentRef} Confirmed`, `Confirmation email sent to ${email}.`);
  bag = [];
  pendingReceiptDataUrl = '';
  const previewWrap = document.getElementById('chkReceiptPreviewWrap');
  if (previewWrap) previewWrap.style.display = 'none';
  orderReference = 'TU-2026-' + Math.floor(1000 + Math.random() * 9000);
  e.target.reset();
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Complete &amp; Confirm Order &rarr;';
  }
  renderBag();
}

function renderGallery(category = 'All') {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;
  const items = category === 'All' ? galleryItems : galleryItems.filter(g => g.category === category);
  grid.innerHTML = items.map(item => `
    <div class="product-card">
      <div class="product-media">
        ${item.videoSrc ? `
          <video
            src="${escapeHTML(item.videoSrc)}"
            ${item.img ? `poster="${escapeHTML(item.img)}"` : ''}
            controls
            playsinline
            preload="metadata"
          ></video>
          <span class="media-type-pill">&#9654; VIDEO</span>
        ` : `
          <img src="${escapeHTML(item.img || '')}" alt="${escapeHTML(item.title)}" />
        `}
      </div>
      <div class="product-body" style="padding:1.15rem;">
        <span class="eyebrow" style="font-size:0.64rem;">${escapeHTML(item.category)}</span>
        <h3 class="heading-md" style="font-size:1.3rem;">${escapeHTML(item.title)}</h3>
      </div>
    </div>
  `).join('');
}

function filterGallery(cat) {
  document.querySelectorAll('[data-gal-btn]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-gal-btn') === cat);
  });
  renderGallery(cat);
}

function switchContactForm(tab) {
  ['bespoke', 'consultation', 'general'].forEach(t => {
    const formEl = document.getElementById('form-' + t);
    const btnEl = document.getElementById('tabBtn-' + t);
    if (formEl) formEl.style.display = (t === tab) ? 'flex' : 'none';
    if (btnEl) btnEl.classList.toggle('active', t === tab);
  });
  const confirmCard = document.getElementById('bespokeConfirmationCard');
  if (confirmCard && tab !== 'bespoke') {
    confirmCard.style.display = 'none';
  }
}

function openBookingTab(tab, prefillValue) {
  navigateTo('contact');
  switchContactForm(tab);
  if (prefillValue) {
    if (tab === 'bespoke') {
      const occasionInput = document.getElementById('bspOccasion');
      if (occasionInput) occasionInput.value = prefillValue;
    }
    if (tab === 'consultation') {
      const consultSelect = document.getElementById('consultServiceSelect');
      if (consultSelect) consultSelect.value = prefillValue;
    }
    if (tab === 'general') {
      const subjectField = document.getElementById('generalSubjectField');
      if (subjectField) subjectField.value = prefillValue;
    }
  }
}

function toggleLastOrderField(isReturningClient) {
  const input = document.getElementById('bspLastOrderDate');
  if (!input) return;
  if (isReturningClient) {
    input.focus();
  } else {
    input.value = '';
  }
}

function toggleOtherSourceInput(isOther) {
  const otherInput = document.getElementById('bspReferralOther');
  if (!otherInput) return;
  otherInput.style.display = isOther ? 'block' : 'none';
  otherInput.required = isOther;
  if (isOther) otherInput.focus();
}

async function submitBespokeOnboarding(e) {
  e.preventDefault();
  const fullName = document.getElementById('bspFullName').value.trim();
  const phone = document.getElementById('bspPhone').value.trim();
  const email = document.getElementById('bspEmail').value.trim();
  const location = document.getElementById('bspLocation').value.trim();
  const occasion = document.getElementById('bspOccasion').value.trim();
  const deliveryDate = document.getElementById('bspDeliveryDate').value;
  const budget = document.querySelector('input[name="bspBudget"]:checked')?.value || 'Not specified';
  const orderedBefore = document.querySelector('input[name="bspOrderedBefore"]:checked')?.value || 'No';
  const lastOrderDate = document.getElementById('bspLastOrderDate').value.trim() || 'N/A (New Client)';
  const fabricType = document.getElementById('bspFabricType').value.trim() || 'Open to Atelier Recommendation';
  const colorPref = document.getElementById('bspColorPref').value.trim() || 'Open to Atelier Recommendation';
  const referralChoice = document.querySelector('input[name="bspReferralSource"]:checked')?.value || '';
  const referralOther = document.getElementById('bspReferralOther').value.trim();
  const referralSource = referralChoice === 'Other' && referralOther ? `Other: ${referralOther}` : referralChoice;
  const additionalNotes = document.getElementById('bspAdditionalNotes').value.trim() || 'None';
  const bespokeRef = 'TU-BSP-' + Math.floor(1000 + Math.random() * 9000);
  const structuredSummary =
    `Ref: ${bespokeRef} | Client: ${fullName} (${phone}, ${email}, ${location})\n` +
    `Occasion: ${occasion} | Preferred Delivery: ${deliveryDate} | Budget: ₦${budget}\n` +
    `Ordered Before: ${orderedBefore} (Last Order: ${lastOrderDate})\n` +
    `Fabric: ${fabricType} | Colour: ${colorPref} | Style Refs Attached: ${bespokeStyleRefImages.length}\n` +
    `Heard About Us: ${referralSource} | Notes: ${additionalNotes}`;

  await logOrderOrLeadToSharedDB(
    'BESPOKE ORDER ONBOARDING',
    `${bespokeRef} — ${fullName} (${occasion})`,
    structuredSummary,
    {
      status: 'Bespoke Brief Submitted',
      styleRefs: bespokeStyleRefImages.map(i => i.dataUrl),
      customerName: fullName,
      customerEmail: email,
      customerPhone: phone,
      orderRef: bespokeRef
    }
  );

  await sendWebsiteEmailNotification(
    `New Bespoke Order Onboarding (${bespokeRef}) — ${fullName}`,
    {
      Bespoke_Reference: bespokeRef,
      Section_1_Personal: `${fullName} | ${phone} | ${email} | ${location}`,
      Section_2_Order_Details: `Occasion: ${occasion} | Delivery: ${deliveryDate} | Budget: ${budget}`,
      Section_3_Measurement_Status: `Ordered Before: ${orderedBefore} | Last Order: ${lastOrderDate}`,
      Section_4_Style_Preferences: `Fabric: ${fabricType} | Colour: ${colorPref} | Inspiration Files: ${bespokeStyleRefImages.length}`,
      Section_5_Additional_Info: `Source: ${referralSource} | Notes: ${additionalNotes}`
    },
    email
  );

  const confirmCard = document.getElementById('bespokeConfirmationCard');
  if (confirmCard) {
    confirmCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <span class="eyebrow" style="color:var(--emerald);">&#10003; BESPOKE ONBOARDING SUBMITTED</span>
        <span style="font-family:var(--font-mono); font-size:0.74rem; font-weight:700;">REF: ${escapeHTML(bespokeRef)}</span>
      </div>
      <h3 class="heading-md">Thank you, ${escapeHTML(fullName)}. Your Bespoke Brief is Recorded.</h3>
      <p class="body-sm">
        Our atelier team now has your complete consultation profile, budget range, preferred delivery date (<strong>${escapeHTML(deliveryDate)}</strong>), and style preferences. A confirmation copy has been sent to <strong>${escapeHTML(email)}</strong>.
      </p>
      <div style="padding:0.85rem; background:var(--bg-paper); border-radius:var(--radius-sm); border:1px solid var(--hairline); font-size:0.82rem; display:flex; flex-direction:column; gap:0.3rem;">
        <span><strong>Occasion:</strong> ${escapeHTML(occasion)}</span>
        <span><strong>Budget Range:</strong> &#8358;${escapeHTML(budget)}</span>
        <span><strong>Returning Client:</strong> ${escapeHTML(orderedBefore)} ${orderedBefore === 'Yes' ? `(${escapeHTML(lastOrderDate)})` : ''}</span>
        <span><strong>Fabric &amp; Colour:</strong> ${escapeHTML(fabricType)} &bull; ${escapeHTML(colorPref)}</span>
      </div>
      <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
        <button type="button" class="btn btn-outline" onclick="document.getElementById('bespokeConfirmationCard').style.display='none'; document.getElementById('form-bespoke').style.display='flex';">
          Submit Another Bespoke Request
        </button>
      </div>
    `;
    confirmCard.style.display = 'flex';
    document.getElementById('form-bespoke').style.display = 'none';
  }
  showToast(`Bespoke Brief ${bespokeRef} Saved`, 'Your full consultation details have been logged.');
  e.target.reset();
  bespokeStyleRefImages = [];
  const previewGrid = document.getElementById('bspStylePreviewGrid');
  if (previewGrid) {
    previewGrid.style.display = 'none';
    previewGrid.innerHTML = '';
  }
}

async function submitContactForm(e, label) {
  e.preventDefault();
  const inputs = Array.from(e.target.querySelectorAll('input, select, textarea'))
    .map(el => el.value.trim())
    .filter(Boolean);
  await logOrderOrLeadToSharedDB(label.toUpperCase(), `New ${label}`, inputs.join(' | '), {
    status: 'New Enquiry'
  });
  await sendWebsiteEmailNotification(
    `New ${label} — Triumphant Umoren Ltd`,
    {
      Enquiry_Type: label,
      Submitted_Details: inputs.join(' | ')
    }
  );
  showToast(label + ' Confirmed', 'Your request has been logged on our atelier portal.');
  e.target.reset();
}

function prefillAcademyCourse(courseTitle) {
  document.getElementById('academyTrackSelect').value = courseTitle;
  document.getElementById('academyWaitlistCard').scrollIntoView({ behavior: 'smooth' });
}

function toggleFaq(btn) {
  const item = btn.closest('.faq-item');
  if (item) item.classList.toggle('open');
}

async function handleAcademySignup(e) {
  e.preventDefault();
  const textInputs = e.target.querySelectorAll('input');
  const fullName = textInputs[0] ? textInputs[0].value.trim() : '';
  const contact = textInputs[1] ? textInputs[1].value.trim() : '';
  const course = document.getElementById('academyTrackSelect').value;
  const summary = `${fullName} | ${contact} | ${course}`;
  await logOrderOrLeadToSharedDB('ACADEMY ENROLMENT', 'Academy Enrolment Interest', summary, {
    status: 'Interest Registered',
    customerName: fullName,
    customerPhone: contact
  });
  await sendWebsiteEmailNotification(
    `Academy Enrolment Interest — ${course}`,
    {
      Applicant_Name: fullName,
      Contact: contact,
      Selected_Programme: course,
      Campus: '8 Miles, Calabar, Cross River State'
    },
    contact.includes('@') ? contact : ''
  );
  showToast('Academy Interest Registered', `Thank you ${fullName}. We have logged your interest in ${course}.`);
  e.target.reset();
}

async function handleNewsletter(e) {
  e.preventDefault();
  const name = document.getElementById('nlName')?.value.trim() || 'Subscriber';
  const email = document.getElementById('nlEmail')?.value.trim() || '';
  const interest = document.getElementById('nlInterest')?.value || 'General Updates';
  await logOrderOrLeadToSharedDB(
    'NEWSLETTER SUBSCRIBER',
    `${name} (${interest})`,
    `Name: ${name} | Email: ${email} | Interest: ${interest}`,
    {
      status: 'Subscribed',
      customerName: name,
      customerEmail: email
    }
  );
  await sendWebsiteEmailNotification(
    `New Privé Dispatch Subscriber — ${name}`,
    {
      Subscriber_Name: name,
      Email: email,
      Primary_Interest: interest
    },
    email
  );
  showToast('Welcome to Privé Dispatch', `${name}, you are now subscribed to Triumphant Umoren Ltd updates.`);
  e.target.reset();
}

let toastTimeout = null;
function showToast(title, msg) {
  const el = document.getElementById('siteToast');
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastMsg').textContent = msg;
  el.classList.add('show');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 4200);
}

window.addEventListener('storage', (e) => {
  if (e.key === DB_STORAGE_KEY && e.newValue) {
    applyDatabasePayload(JSON.parse(e.newValue));
  }
  if (e.key === THEME_STORAGE_KEY) {
    if (e.newValue === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }
});

if (syncChannel) {
  syncChannel.onmessage = (event) => {
    if (event.data && event.data.type === 'DB_UPDATED') {
      syncFromSharedDatabase();
    }
  };
}

window.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(THEME_STORAGE_KEY) === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  renderHomeFeatured();
  renderCollection('all');
  renderGallery('All');
  renderBag();
  syncFromSharedDatabase();
  setInterval(syncFromSharedDatabase, 8000);
});