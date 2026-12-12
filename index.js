/* ==========================================================================
   TRIUMPHANT UMOREN LTD — LIVE CLOUD STOREFRONT ENGINE (index.js)
   Connected to Supabase PostgreSQL + Receipt Upload + WhatsApp Verification
   ========================================================================== */

// 1. SUPABASE CLOUD CREDENTIALS & COMPANY WHATSAPP NUMBER
const SUPABASE_URL = 'https://dvdjxyampgfkbbbryhdb.supabase.co'; 
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2ZGp4eWFtcGdma2JiYnJ5aGRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NDgwMjIsImV4cCI6MjExMDIyNDAyMn0.aXio7ZJRvkJqPX6Gm8iwxEY_-foiZG4EGU11RpuCgu0'; 
const COMPANY_WHATSAPP_NUMBER = '2348142282502'; 

const DB_STORAGE_KEY = 'TU_SHARED_DB_V1';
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
  // Legacy JWT anon keys start with 'eyJ' and use Bearer header; new sb_publishable_ keys only need apikey
  if (SUPABASE_ANON_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  return headers;
}

// 2. HERO LOOKBOOK SLIDES (3 Editorial Slides — Each With Its Own Video Reel)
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
    categoryTag: 'Category: Bridal & Occasion Couture',
    topRight: '#CELEBRATION COUTURE',
    titleLeft: 'crafted<br/><span class="dash">&mdash;</span> for',
    titleRight: 'rare<br/><span class="dash">&mdash;</span> moments',
    subtitle: 'Statement wedding, dinner, red-carpet, and milestone celebration ensembles engineered with couture precision.',
    badgeNum: '08',
    badgeLabel: 'Couture Atelier — Casual',
    img: 'Media/Casual.jpg',
    videoTitle: 'Bridal & Occasion Couture Reel',
    videoSrc: 'Media/VID-20261130-WA0007.mp4'
  }
];
let currentSlideIdx = 0;
// 3. DEFAULT CATALOG & GALLERY (CHANGE YOUR CLOTHES IMAGES HERE)
// Note: The first 3 items with category: 'pants-sets' appear in Home -> Featured Pants-Set Collection.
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
    // slot: '[FUTURE RTW SLOT 01]',
    details: 'Pre-built Ready-to-Wear expansion card demonstrating how future seasonal dresses and separates slot in.'
  }
];

const defaultGalleryItems = [
  { category: 'Pants Sets', title: 'Sovereign Wide-Leg Lookbook', img: 'Media/Pants.jpg' },
  { category: 'Corporate Wear', title: 'Executive Boardroom Pants Suit', img: 'Media/Blazzer.jpg' },
  { category: 'Bespoke', title: 'Custom Reception & Gala Couture', img: 'Media/double breasted.jpg' },
  { category: 'Fashion Academy/Training', title: 'Practical Trouser Drafting Cohort', img: 'Media/1777299ed3c6290aba182c02a95b6040.jpg' },
  // { category: 'Events', title: 'Private Client Showcase & Trunk Show', img: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=700&q=80' },
  // { category: 'Brand/Team', title: 'Triumphant Umoren Atelier Leadership', img: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=700&q=80' },
  { category: 'Pants Sets', title: 'Architect Belted Palazzo Co-ord', img: 'Media/Silk Pants.jpg' }
];

let catalogProducts = [...defaultCatalogProducts];
let galleryItems = [...defaultGalleryItems];
let pendingReceiptDataUrl = '';

function applyDatabasePayload(db) {
  if (!db) return;
  if (Array.isArray(db.catalogProducts) && db.catalogProducts.length > 0) {
    const localImgById = new Map(defaultCatalogProducts.map(item => [item.id, item.img]));
    catalogProducts = db.catalogProducts.map(item => ({
      ...item,
      img: localImgById.has(item.id) ? localImgById.get(item.id) : item.img
    }));
  }
  if (Array.isArray(db.galleryItems) && db.galleryItems.length > 0) {
    const localGalImgByTitle = new Map(defaultGalleryItems.map(item => [item.title, item.img]));
    galleryItems = db.galleryItems.map(item => ({
      ...item,
      img: localGalImgByTitle.has(item.title) ? localGalImgByTitle.get(item.title) : item.img
    }));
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
  // GALLERY FILTER
function renderGallery(category = 'All') {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;
  const items = category === 'All' ? galleryItems : galleryItems.filter(g => g.category === category);
  grid.innerHTML = items.map(item => `
    <div class="product-card">
      <div class="product-media">
        <img src="${item.img}" alt="${item.title}" />
      </div>
      <div class="product-body" style="padding:1.15rem;">
        <span class="eyebrow" style="font-size:0.64rem;">${item.category}</span>
        <h3 class="heading-md" style="font-size:1.3rem;">${item.title}</h3>
      </div>
    </div>
  `).join('');
}
  renderBag();
}

// 4. FETCH LIVE CATALOG FROM SUPABASE CLOUD DB
async function syncFromSharedDatabase() {
  const cachedRaw = localStorage.getItem(DB_STORAGE_KEY);
  if (cachedRaw) {
    try {
      applyDatabasePayload(JSON.parse(cachedRaw));
    } catch (e) {}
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

// 5. COMPRESS RECEIPT SCREENSHOT & SAVE ORDER TO SUPABASE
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
      customerName: extraData.customerName || '',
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
  return cfg.symbol + converted.toFixed(0).toLocaleString('en-US');
}

// LIVE CURRENCY SWITCHER IN TOP PILL (₦ · $ · £)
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

// NAVIGATION ROUTER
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
  if (open && window.innerWidth > 768) return;
  const overlay = document.getElementById('mobileMenuOverlay');
  overlay.classList.toggle('open', open);
  overlay.classList.toggle('is-open', open);
}

window.addEventListener('resize', () => {
  if (window.innerWidth > 768) {
    const overlay = document.getElementById('mobileMenuOverlay');
    if (overlay) {
      overlay.classList.remove('open', 'is-open');
    }
  }
});

function toggleSiteTheme() {
  const root = document.documentElement;
  const isDark = root.getAttribute('data-theme') === 'dark';
  if (isDark) {
    root.removeAttribute('data-theme');
    showToast('Editorial Light Mode', 'Switched to Warm Alabaster & Terracotta palette.');
  } else {
    root.setAttribute('data-theme', 'dark');
    showToast('Editorial Dark Mode', 'Switched to Smoked Espresso & Terracotta palette.');
  }
}

function toggleNavAccordion(triggerBtn) {
  const group = triggerBtn.closest('.nav-accordion-group');
  if (group) {
    group.classList.toggle('open');
  }
}

// QUICK SEARCH OVERLAY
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
    resultsEl.innerHTML = `<span>No exact catalog matches for "${query}". <button class="btn-text" style="color:var(--accent-terracotta); border-color:var(--accent-terracotta); margin-left:0.5rem;" onclick="toggleSearchOverlay(false); openBookingTab('bespoke')">Request Custom Bespoke &rarr;</button></span>`;
    return;
  }
  resultsEl.innerHTML = matchedProducts.map(p => `
    <div style="display:flex; align-items:center; justify-content:space-between; padding:0.45rem 0; border-bottom:1px solid var(--hairline);">
      <span>${p.name} &mdash; <strong style="color:var(--accent-terracotta);">${formatNaira(p.price)}</strong></span>
      <button type="button" class="filter-pill" style="padding:0.25rem 0.7rem; font-size:0.65rem;" onclick="toggleSearchOverlay(false); openProductModal('${p.id}')">View</button>
    </div>
  `).join('');
}

// WISHLIST HEART ICON HANDLER
function handleWishlistClick() {
  if (wishlistIds.length === 0) {
    wishlistIds.push('TU-PS-01');
    const badge = document.getElementById('wishlistBadge');
    badge.style.display = 'inline-flex';
    badge.textContent = wishlistIds.length;
    showToast('Saved to Wishlist', 'The Sovereign Wide-Leg Pants Set has been bookmarked. Navigating to Collection.');
  } else {
    showToast('Your Saved Wishlist', `Viewing ${wishlistIds.length} saved lookbook piece(s) in the Collection.`);
  }
  navigateTo('collection');
}

// HERO SLIDER LOGIC
function syncHeroSlideVideo(slide, autoPlay = false) {
  const video = document.getElementById('heroReelVideo');
  const fallback = document.getElementById('heroVideoFallback');
  const titleTag = document.getElementById('heroVideoTitleTag');
  const fallbackTitle = document.getElementById('heroVideoFallbackTitle');
  const fallbackText = document.getElementById('heroVideoFallbackText');

  if (titleTag) titleTag.textContent = slide.videoTitle.toUpperCase();
  if (fallbackTitle) fallbackTitle.textContent = slide.videoTitle;
  if (fallbackText) {
    fallbackText.innerHTML = `Add your video file as <strong>${slide.videoSrc}</strong> (or update <code>videoSrc</code> in <code>heroSlides</code> inside <code>index.js</code>).`;
  }

  if (video) {
    video.pause();
    video.style.display = 'block';
    if (fallback) fallback.style.display = 'none';
    video.src = slide.videoSrc;
    video.load();
    if (autoPlay) {
      video.play().catch(() => {});
    }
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
  btn.innerHTML = isOpening ? '&times; Show Editorial Still' : '&#9654; Video Reel Placeholder';

  if (isOpening) {
    syncHeroSlideVideo(heroSlides[currentSlideIdx], true);
  } else if (video) {
    video.pause();
  }
}

// RENDER PRODUCT CARD HTML
function createProductCardHTML(p) {
  const isSoon = p.availability.toLowerCase().includes('coming soon') || p.availability.toLowerCase().includes('sold out');
  return `
    <article class="product-card">
      <div>
        <div class="product-media" onclick="openProductModal('${p.id}')">
          <img src="${p.img}" alt="${p.name}" />
          <span class="badge-pill">${p.availability}</span>
        </div>
        <div class="product-body">
          <div class="product-title-row">
            <h3 class="heading-md" style="cursor:pointer;" onclick="openProductModal('${p.id}')">${p.name}</h3>
            <span class="product-price">${formatNaira(p.price)}</span>
          </div>
          <p class="body-sm">${p.details}</p>
          <div class="swatch-row">
            ${p.colors.map(c => `<span class="color-chip">${c}</span>`).join('')}
          </div>
          <p class="eyebrow-muted" style="font-size:0.64rem;">Sizes: ${p.sizes.join(' • ')}</p>
        </div>
      </div>
      <div class="product-card-actions">
        ${isSoon ? `
          <button class="btn btn-outline" onclick="showToast('Waitlist Alert', 'You will be notified when ${p.name} is available.')">
            Notify When Available
          </button>
        ` : `
          <button class="btn btn-primary" onclick="openProductModal('${p.id}')">
            Select &amp; Order
          </button>
          <button class="btn btn-outline" onclick="openBookingTab('bespoke', 'Custom Enquiry: ${p.name}')">
            Enquire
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

// PRODUCT MODAL
function openProductModal(id) {
  const p = catalogProducts.find(item => item.id === id);
  if (!p) return;
  document.getElementById('modalSkuLabel').textContent = `${p.id} • ${p.availability}`;
  document.getElementById('productModalBody').innerHTML = `
    <div class="grid-2" style="align-items:center;">
      <div style="border-radius:var(--radius-md); overflow:hidden; aspect-ratio:3/4; border:1px solid var(--hairline);">
        <img src="${p.img}" alt="${p.name}" style="width:100%; height:100%;" />
      </div>
      <div style="display:flex; flex-direction:column; gap:1.15rem;">
        <span class="eyebrow">SIGNATURE COLLECTION</span>
        <h2 class="heading-lg">${p.name}</h2>
        <p class="product-price" style="font-size:1.25rem;">${formatNaira(p.price)}</p>
        <p class="body-sm">${p.details}</p>
        <div>
          <label class="eyebrow-muted" style="display:block; margin-bottom:0.4rem;">Select Colour</label>
          <select id="modalColor" class="input-field">
            ${p.colors.map(c => `<option value="${c}">${c}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="eyebrow-muted" style="display:block; margin-bottom:0.4rem;">Select Size</label>
          <select id="modalSize" class="input-field">
            ${p.sizes.map(s => `<option value="${s}">${s}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" onclick="addModalToBag('${p.id}')">
          Add to Bag (Bank-Transfer Checkout) &rarr;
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

// SHOPPING BAG & BANK TRANSFER LOGIC
function addToBag(id, color, size) {
  const p = catalogProducts.find(item => item.id === id);
  if (!p) return;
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
  if (bag.length === 0) {
    listEl.innerHTML = `<p class="body-sm" style="text-align:center; padding:2.5rem 0;">Your Atelier Bag is currently empty.</p>`;
    workflowEl.style.display = 'none';
  } else {
    workflowEl.style.display = 'block';
    listEl.innerHTML = bag.map((item, idx) => `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:0.85rem; background:var(--bg-surface); border:1px solid var(--hairline); border-radius:var(--radius-sm);">
        <img src="${item.img}" alt="${item.name}" style="width:54px; height:68px; border-radius:6px; object-fit:cover;" />
        <div style="flex:1;">
          <p style="font-family:var(--font-serif); font-size:1.1rem; font-weight:600;">${item.name}</p>
          <p class="eyebrow-muted" style="font-size:0.65rem;">${item.color} &bull; ${item.size}</p>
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
  renderBag();
}

function toggleBagDrawer(open) {
  if (open) renderBag();
  document.getElementById('bagDrawerBackdrop').classList.toggle('open', open);
}

function copyBankAccount() {
  const acct = document.getElementById('bankAcctText').textContent.trim();
  const temp = document.createElement('textarea');
  temp.value = acct;
  document.body.appendChild(temp);
  temp.select();
  document.execCommand('copy');
  document.body.removeChild(temp);
  showToast('Account Number Copied', `Copied ${acct} to clipboard.`);
}

function triggerWhatsApp(msg) {
  showToast('Opening WhatsApp Concierge', 'Redirecting you to Triumphant Umoren Ltd on WhatsApp...');
  const encodedMsg = encodeURIComponent(msg);
  window.open(`https://wa.me/${COMPANY_WHATSAPP_NUMBER}?text=${encodedMsg}`, '_blank');
}

async function confirmBankTransferOrder(e) {
  e.preventDefault();
  const name = document.getElementById('chkName').value.trim();
  const phone = document.getElementById('chkPhone').value.trim();
  const sender = document.getElementById('chkSender').value.trim();
  const addr = document.getElementById('chkAddress').value.trim();
  const total = bag.reduce((sum, i) => sum + i.price * i.qty, 0);
  const formattedTotal = formatNaira(total);
  const itemsListText = bag.map(i => `• ${i.qty}x ${i.name} (${i.color}, ${i.size})`).join('\n');
  const currentRef = orderReference;

  // 1. Save Order + Receipt Screenshot to Live Supabase Database
  await logOrderOrLeadToSharedDB(
    'BANK-TRANSFER ORDER',
    `${currentRef} — ${name} (${formattedTotal})`,
    `Items: ${bag.map(i => `${i.qty}x ${i.name} (${i.color}, ${i.size})`).join(', ')}\nWhatsApp: ${phone} | Sender: ${sender}\nDelivery: ${addr}`,
    {
      status: 'Pending Verification',
      receiptImg: pendingReceiptDataUrl,
      customerName: name,
      customerPhone: phone,
      orderRef: currentRef,
      totalAmount: formattedTotal
    }
  );

  // 2. Open WhatsApp with Pre-Filled Receipt Confirmation
  const whatsappReceipt =
    `*NEW ORDER & RECEIPT UPLOADED — TRIUMPHANT UMOREN LTD*\n` +
    `*Order Ref:* ${currentRef}\n` +
    `------------------------------\n` +
    `*Items Ordered:*\n${itemsListText}\n\n` +
    `*Total Transferred:* ${formattedTotal}\n` +
    `*Transfer Sender / Bank:* ${sender}\n` +
    `*Receipt Status:* Uploaded to Atelier Portal ✅\n` +
    `------------------------------\n` +
    `*Customer Name:* ${name}\n` +
    `*Customer WhatsApp:* ${phone}\n` +
    `*Delivery Address:* ${addr}\n\n` +
    `Hello Triumphant Umoren Ltd, I have uploaded my bank transfer receipt on the website for Order ${currentRef}. Please confirm my order.`;

  triggerWhatsApp(whatsappReceipt);

  showToast(`Order ${currentRef} & Receipt Sent`, `Thank you ${name}. Your receipt has been uploaded and logged.`);
  bag = [];
  pendingReceiptDataUrl = '';
  const previewWrap = document.getElementById('chkReceiptPreviewWrap');
  if (previewWrap) previewWrap.style.display = 'none';
  orderReference = 'TU-2026-' + Math.floor(1000 + Math.random() * 9000);
  e.target.reset();
  renderBag();
  toggleBagDrawer(false);
}

// GALLERY FILTER
function renderGallery(category = 'All') {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;
  const items = category === 'All' ? galleryItems : galleryItems.filter(g => g.category === category);
  grid.innerHTML = items.map(item => `
    <div class="product-card">
      <div class="product-media">
        <img src="${item.img}" alt="${item.title}" />
        <span class="slot-tag">${item.slot}</span>
      </div>
      <div class="product-body" style="padding:1.15rem;">
        <span class="eyebrow" style="font-size:0.64rem;">${item.category}</span>
        <h3 class="heading-md" style="font-size:1.3rem;">${item.title}</h3>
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

// CONTACT TABS & ONBOARDING ROUTING
function switchContactForm(tab) {
  ['bespoke', 'consultation', 'general'].forEach(t => {
    document.getElementById('form-' + t).style.display = (t === tab) ? 'flex' : 'none';
    document.getElementById('tabBtn-' + t).classList.toggle('active', t === tab);
  });
}

function openBookingTab(tab, prefillValue) {
  navigateTo('contact');
  switchContactForm(tab);
  if (prefillValue) {
    if (tab === 'bespoke') document.getElementById('bespokeServiceSelect').value = prefillValue;
    if (tab === 'consultation') document.getElementById('consultServiceSelect').value = prefillValue;
    if (tab === 'general') document.getElementById('generalSubjectField').value = prefillValue;
  }
}

function submitContactForm(e, label) {
  e.preventDefault();
  const inputs = Array.from(e.target.querySelectorAll('input, select, textarea'))
    .map(el => el.value.trim())
    .filter(Boolean);

  logOrderOrLeadToSharedDB(label.toUpperCase(), `New ${label}`, inputs.join(' | '), {
    status: 'New Enquiry'
  });

  const whatsappEnquiry =
    `*${label.toUpperCase()} — TRIUMPHANT UMOREN LTD*\n` +
    `------------------------------\n` +
    inputs.map(val => `• ${val}`).join('\n');

  triggerWhatsApp(whatsappEnquiry);
  showToast(label + ' Received', 'Opening WhatsApp to connect you with our atelier concierge.');
  e.target.reset();
}

function prefillAcademyCourse(courseTitle) {
  document.getElementById('academyTrackSelect').value = courseTitle;
  document.getElementById('academyWaitlistCard').scrollIntoView({ behavior: 'smooth' });
}

function toggleFaq(btn) {
  const item = btn.closest('.faq-item');
  if (item) {
    item.classList.toggle('open');
  }
}

function handleAcademySignup(e) {
  e.preventDefault();
  const textInputs = e.target.querySelectorAll('input');
  const fullName = textInputs[0] ? textInputs[0].value.trim() : '';
  const contact = textInputs[1] ? textInputs[1].value.trim() : '';
  const course = document.getElementById('academyTrackSelect').value;
  const summary = `${fullName} | ${contact} | ${course}`;

  logOrderOrLeadToSharedDB('ACADEMY WAITLIST', 'Academy Enrolment Interest', summary, { status: 'Waitlist Joined' });

  const subject = encodeURIComponent(`New Academy Interest — ${course}`);
  const body = encodeURIComponent(
    `Hello Triumphant Umoren Fashion Academy,\n\n` +
    `I would like to register my interest for the following programme:\n\n` +
    `Full Name: ${fullName}\n` +
    `Email or WhatsApp: ${contact}\n` +
    `Selected Course: ${course}\n`
  );

  showToast('Opening Email App', 'Please press Send in your email app to complete your submission.');
  e.target.reset();
  window.location.href = `mailto:triumphantumoren@gmail.com?subject=${subject}&body=${body}`;
}

// TOAST HELPER
let toastTimeout = null;
function showToast(title, msg) {
  const el = document.getElementById('siteToast');
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastMsg').textContent = msg;
  el.classList.add('show');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 4200);
}

// LISTEN FOR UPDATES ACROSS TABS & POLL CLOUD DB EVERY 8 SECONDS
window.addEventListener('storage', (e) => {
  if (e.key === DB_STORAGE_KEY && e.newValue) {
    applyDatabasePayload(JSON.parse(e.newValue));
  }
});

if (syncChannel) {
  syncChannel.onmessage = (event) => {
    if (event.data && event.data.type === 'DB_UPDATED') {
      syncFromSharedDatabase();
    }
  };
}

// INITIALIZE ON LOAD
window.addEventListener('DOMContentLoaded', () => {
  renderHomeFeatured();
  renderCollection('all');
  renderGallery('All');
  renderBag();
  syncFromSharedDatabase();
  setInterval(syncFromSharedDatabase, 8000);
});