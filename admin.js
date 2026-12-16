/* ==========================================================================
   TRIUMPHANT UMOREN LTD — LIVE CLOUD ADMIN ENGINE (admin.js)
   100% Synced with index.js (defaultCatalogProducts, defaultGalleryItems,
   3-step Logo Fallback, Video Gallery Support & Supabase PostgreSQL)
   ========================================================================== */

// 1. SUPABASE CLOUD CREDENTIALS (Matches index.js)
const SUPABASE_URL = 'https://dvdjxyampgfkbbbryhdb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2ZGp4eWFtcGdma2JiYnJ5aGRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NDgwMjIsImV4cCI6MjExMDIyNDAyMn0.aXio7ZJRvkJqPX6Gm8iwxEY_-foiZG4EGU11RpuCgu0';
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

// UNIFIED 3-STEP BRAND LOGO FALLBACK HANDLER (Matches index.html & index.js)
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
  bankDetails: {
    bankName: 'Zenith Bank PLC',
    accountName: 'Triumphant Umoren Ltd',
    accountNumber: '1029384756'
  },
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

// Normalized state loader (matches index.js applyDatabasePayload so deletions persist)
function normalizeStorefrontData(db) {
  if (!Array.isArray(db.catalogProducts)) {
    db.catalogProducts = JSON.parse(JSON.stringify(defaultCatalogProducts));
  }

  const blockedCategories = ['behind the scenes', 'events', 'brand/team'];
  const blockedTitles = [
    'atelier pattern drafting & cutting',
    'practical trouser drafting cohort',
    'private client showcase & trunk show',
    'triumphant umoren atelier leadership'
  ];

  if (Array.isArray(db.galleryItems)) {
    db.galleryItems = db.galleryItems.filter(item => {
      const cat = (item.category || '').trim().toLowerCase();
      const title = (item.title || '').trim().toLowerCase();
      const imgUrl = (item.img || '').trim().toLowerCase();
      return (
        !blockedCategories.includes(cat) &&
        !blockedTitles.includes(title) &&
        !imgUrl.includes('images.unsplash.com')
      );
    });
  } else {
    db.galleryItems = JSON.parse(JSON.stringify(defaultGalleryItems));
  }

  if (!db.bankDetails) {
    db.bankDetails = JSON.parse(JSON.stringify(DEFAULT_SEED_DB.bankDetails));
  }

  if (!Array.isArray(db.ordersAndLeads)) {
    db.ordersAndLeads = [];
  }

  return db;
}

function normalizeStorefrontMediaSafe(rawObj) {
  return normalizeStorefrontData({ ...DEFAULT_SEED_DB, ...rawObj });
}

// 3. FETCH FROM LIVE CLOUD DATABASE (Mirrors index.js syncFromSharedDatabase)
async function loadFromCloudDB(manualTrigger = false) {
  const statusEl = document.getElementById('dbSyncIndicator');
  const localRaw = localStorage.getItem(DB_STORAGE_KEY);
  if (localRaw) {
    try {
      liveDB = normalizeStorefrontData({ ...DEFAULT_SEED_DB, ...JSON.parse(localRaw) });
    } catch (_) {}
  } else {
    liveDB = normalizeStorefrontData(JSON.parse(JSON.stringify(DEFAULT_SEED_DB)));
  }
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(liveDB));
  refreshAdminUI();

  if (!isCloudConfigured()) {
    if (statusEl) {
      statusEl.style.color = 'var(--accent-terracotta)';
      statusEl.innerHTML = '&#9679; LOCAL STORAGE MODE (PASTE SUPABASE KEY IN admin.js)';
    }
    return;
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/tu_store_state?id=eq.1&select=payload`, {
      headers: getSupabaseHeaders()
    });
    if (!res.ok) {
      const errLabel =
        res.status === 404
          ? 'SUPABASE TABLE "tu_store_state" NOT FOUND (404)'
          : res.status === 401 || res.status === 403
          ? 'SUPABASE RLS/AUTH DENIED (401)'
          : `SUPABASE HTTP ${res.status}`;
      throw new Error(errLabel);
    }

    const rows = await res.json();
    if (rows.length > 0 && rows[0].payload) {
      const remote = rows[0].payload;
      liveDB = normalizeStorefrontData({
        ...remote,
        bankDetails: remote.bankDetails || liveDB.bankDetails || DEFAULT_SEED_DB.bankDetails,
        catalogProducts: Array.isArray(remote.catalogProducts) ? remote.catalogProducts : liveDB.catalogProducts,
        galleryItems: Array.isArray(remote.galleryItems) ? remote.galleryItems : liveDB.galleryItems,
        ordersAndLeads: Array.isArray(remote.ordersAndLeads) ? remote.ordersAndLeads : []
      });
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(liveDB));
      refreshAdminUI();
    }

    if (statusEl) {
      statusEl.style.color = 'var(--emerald)';
      statusEl.innerHTML = '&#9679; LIVE CLOUD DATABASE CONNECTED (SUPABASE POSTGRESQL)';
    }
    if (manualTrigger) {
      showToast('Supabase Connected', 'Cloud database synced with storefront.');
    }
  } catch (err) {
    const isNetworkFail = String(err.message).includes('Failed to fetch');
    const detail = isNetworkFail
      ? 'SUPABASE PROJECT PAUSED OR NETWORK BLOCKED'
      : err.message;
    console.warn('Cloud DB sync status:', detail);
    if (statusEl) {
      statusEl.style.color = 'var(--accent-terracotta)';
      statusEl.innerHTML = `&#9679; ${escapeHTML(detail)} — USING LOCAL CACHE`;
    }
    if (manualTrigger) {
      showToast('Cloud Sync Notice', `${detail}. Local storefront sync remains active.`);
    }
  }
}

// 4. SAVE TO LIVE CLOUD DATABASE + LOCAL CACHE
async function saveSharedDB(dbState, actionLabel = 'Database Updated') {
  liveDB = dbState;
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(liveDB));
  if (syncChannel) {
    syncChannel.postMessage({ type: 'DB_UPDATED', timestamp: Date.now(), action: actionLabel });
  }

  if (isCloudConfigured()) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/tu_store_state`, {
        method: 'POST',
        headers: getSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal'
        }),
        body: JSON.stringify({
          id: 1,
          payload: liveDB,
          updated_at: new Date().toISOString()
        })
      });
      if (!res.ok) throw new Error(`Supabase Write Error ${res.status}`);
    } catch (err) {
      console.warn('Saved locally; Supabase write failed:', err.message);
      showToast('Saved Locally', `Synced to index.html locally (Supabase: ${err.message}).`);
    }
  }

  refreshAdminUI();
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
  const trimmed = val.trim();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('Media/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('data:image/')
  );
}

async function previewProductImage(input) {
  if (input.files && input.files[0]) {
    pendingProductDataUrl = await compressImageFile(input.files[0]);
    const wrap = document.getElementById('cmsImagePreviewWrap');
    const img = document.getElementById('cmsImagePreview');
    img.src = pendingProductDataUrl;
    wrap.style.display = 'flex';
  }
}

function previewProductUrl(url) {
  const wrap = document.getElementById('cmsImagePreviewWrap');
  const img = document.getElementById('cmsImagePreview');
  if (isValidImageSource(url)) {
    img.src = url.trim();
    wrap.style.display = 'flex';
  } else if (!pendingProductDataUrl) {
    wrap.style.display = 'none';
  }
}

async function previewGalleryImage(input) {
  if (input.files && input.files[0]) {
    pendingGalleryDataUrl = await compressImageFile(input.files[0]);
    const wrap = document.getElementById('galImagePreviewWrap');
    const img = document.getElementById('galImagePreview');
    if (img && wrap) {
      img.src = pendingGalleryDataUrl;
      wrap.style.display = 'flex';
    }
    showToast('Gallery Photo Ready', 'Device photo compressed for upload.');
  }
}

function previewGalleryUrl(url) {
  const wrap = document.getElementById('galImagePreviewWrap');
  const img = document.getElementById('galImagePreview');
  if (!wrap || !img) return;
  if (isValidImageSource(url)) {
    img.src = url.trim();
    wrap.style.display = 'flex';
  } else if (!pendingGalleryDataUrl) {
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
    const price = Number(document.getElementById('cmsPrice').value);
    const category = document.getElementById('cmsCat').value;
    const availability = document.getElementById('cmsAvail').value;
    const colorsRaw = document.getElementById('cmsColors').value;
    const sizesRaw = document.getElementById('cmsSizes').value;
    const urlInput = document.getElementById('cmsImageUrl').value.trim();
    const details = document.getElementById('cmsDetails').value.trim();

    const colors = colorsRaw
      ? colorsRaw.split(',').map(c => c.trim()).filter(Boolean)
      : ['Ivory Bone', 'Obsidian Noir'];
    const sizes = sizesRaw
      ? sizesRaw.split(',').map(s => s.trim()).filter(Boolean)
      : ['UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'Custom Fit'];
    const img = pendingProductDataUrl || urlInput || 'Media/Pants.jpg';

    const newProduct = {
      id: 'TU-' + (category === 'rtw' ? 'RTW' : 'PS') + '-' + Math.floor(100 + Math.random() * 900),
      name,
      category,
      price,
      availability,
      colors,
      sizes,
      img,
      details
    };

    liveDB.catalogProducts.unshift(newProduct);
    await saveSharedDB(liveDB, `Published ${name}`);
    e.target.reset();
    pendingProductDataUrl = '';
    document.getElementById('cmsImagePreviewWrap').style.display = 'none';
    showToast('Published to Live Database', `${name} is now live on index.html!`);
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
    liveDB.bankDetails = {
      bankName: document.getElementById('cmsBankInput').value.trim(),
      accountNumber: document.getElementById('cmsAcctInput').value.trim(),
      accountName: document.getElementById('cmsAcctHolderInput').value.trim()
    };
    await saveSharedDB(liveDB, 'Updated Bank Account');
    showToast('Bank Details Saved', 'Storefront checkout bank details updated.');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Save Corporate Bank Info &rarr;';
    }
  }
}

// 8. UPLOAD & MANAGE GALLERY PHOTOS & VIDEOS
async function handleAddGalleryItem(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('cmsGallerySubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Uploading to Gallery...';
  }
  try {
    const title = document.getElementById('galTitle').value.trim();
    const category = document.getElementById('galCategory').value;
    const urlInput = document.getElementById('galImageUrl').value.trim();
    const videoInput = document.getElementById('galVideoUrl')?.value.trim() || '';
    const img = pendingGalleryDataUrl || urlInput || (videoInput ? '' : 'Media/Pants.jpg');

    const newItem = { category, title };
    if (img) newItem.img = img;
    if (videoInput) newItem.videoSrc = videoInput;

    liveDB.galleryItems.push(newItem);
    await saveSharedDB(liveDB, `Added Gallery Item: ${title}`);
    e.target.reset();
    pendingGalleryDataUrl = '';
    const galWrap = document.getElementById('galImagePreviewWrap');
    if (galWrap) galWrap.style.display = 'none';
    showToast('Gallery Updated', `${title} added to ${category}.`);
  } finally {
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
    grid.innerHTML = `
      <div class="arch-card" style="grid-column: 1 / -1; text-align:center; padding:2rem; background-color:var(--bg-ivory);">
        <span class="eyebrow-muted">NO GALLERY ITEMS IN THIS CATEGORY</span>
      </div>
    `;
    return;
  }

  grid.innerHTML = list.map(({ item, idx }) => `
    <article class="product-card">
      <div>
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
          <span class="badge-pill">${escapeHTML(item.category)}</span>
        </div>
        <div class="product-body" style="padding:1.1rem;">
          <h4 class="heading-md" style="font-size:1.15rem;">${escapeHTML(item.title)}</h4>
        </div>
      </div>
      <div class="product-card-actions" style="padding:0 1.1rem 1.1rem;">
        <button type="button" class="btn btn-terracotta" style="padding:0.55rem 0.8rem; font-size:0.62rem;" onclick="deleteGalleryItem(${idx})">
          Delete Item
        </button>
      </div>
    </article>
  `).join('');
}

async function deleteGalleryItem(idx) {
  const target = liveDB.galleryItems[idx];
  if (!target) return;
  liveDB.galleryItems.splice(idx, 1);
  await saveSharedDB(liveDB, 'Deleted Gallery Item');
  showToast('Removed from Gallery', `${target.title} deleted.`);
}

// 9. CYCLE STOCK STATUS OR DELETE PRODUCT
async function toggleProductStock(id) {
  const item = liveDB.catalogProducts.find(p => p.id === id);
  if (!item) return;

  if (item.availability.includes('In Stock')) {
    item.availability = 'Made to Order (5–7 Days)';
  } else if (item.availability.includes('Made to Order')) {
    item.availability = 'Sold Out — Archive Only';
  } else {
    item.availability = 'In Stock — Ready to Ship';
  }

  await saveSharedDB(liveDB, `Updated status for ${item.name}`);
  showToast('Status Updated', `${item.name} is now "${item.availability}".`);
}

async function deleteProduct(id) {
  const target = liveDB.catalogProducts.find(p => p.id === id);
  liveDB.catalogProducts = liveDB.catalogProducts.filter(p => p.id !== id);
  await saveSharedDB(liveDB, 'Deleted Product');
  showToast('Product Deleted', `${target ? target.name : id} removed.`);
}

// 10. RENDER ADMIN CATALOG & RECEIPT-ENABLED ORDERS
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
    grid.innerHTML = `
      <div class="arch-card" style="grid-column: 1 / -1; text-align:center; padding:2.5rem; background-color:var(--bg-ivory);">
        <span class="eyebrow-muted">NO PRODUCTS FOUND IN THIS CATEGORY</span>
      </div>
    `;
    return;
  }

  grid.innerHTML = list.map(p => `
    <article class="product-card">
      <div>
        <div class="product-media">
          <img src="${escapeHTML(p.img)}" alt="${escapeHTML(p.name)}" />
          <span class="badge-pill">${escapeHTML(p.id)} &bull; ${escapeHTML(p.availability)}</span>
        </div>
        <div class="product-body">
          <span class="eyebrow">${p.category === 'rtw' ? 'READY-TO-WEAR' : 'SIGNATURE PANTS SET'}</span>
          <h3 class="heading-md">${escapeHTML(p.name)}</h3>
          <p class="product-price">₦${Number(p.price).toLocaleString('en-NG')}</p>
          <p class="body-sm">${escapeHTML(p.details)}</p>
        </div>
      </div>
      <div class="product-card-actions">
        <button type="button" class="btn btn-outline" style="padding:0.65rem 0.8rem; font-size:0.62rem;" onclick="toggleProductStock('${escapeHTML(p.id)}')">
          Cycle Status
        </button>
        <button type="button" class="btn btn-terracotta" style="padding:0.65rem 0.9rem; font-size:0.62rem;" onclick="deleteProduct('${escapeHTML(p.id)}')">
          Delete
        </button>
      </div>
    </article>
  `).join('');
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
    container.innerHTML = `
      <div class="arch-card" style="grid-column: 1 / -1; text-align:center; padding:2.5rem;">
        <span class="eyebrow-muted">NO ORDERS OR RECEIPTS IN THIS VIEW</span>
        <p class="body-sm" style="margin-top:0.5rem;">When a customer submits a Bank-Transfer order or Bespoke brief on <code>index.html</code>, it appears here automatically.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(({ entry, idx }) => {
    const isVerified = entry.status === 'Paid & Verified';
    const statusBadge = isVerified
      ? `<span class="filter-pill" style="background:var(--emerald); color:#fff; border-color:var(--emerald); padding:0.25rem 0.7rem; font-size:0.6rem;">&#10003; PAID &amp; VERIFIED</span>`
      : `<span class="filter-pill" style="background:var(--accent-blush); color:var(--accent-terracotta); border-color:var(--accent-terracotta); padding:0.25rem 0.7rem; font-size:0.6rem;">&#9679; ${escapeHTML(entry.status || 'PENDING VERIFICATION')}</span>`;

    return `
      <div class="arch-card" style="background-color:var(--bg-paper);">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
            <span class="eyebrow">${escapeHTML(entry.type)}</span>
            ${statusBadge}
          </div>
          <p class="eyebrow-muted" style="margin-top:0.35rem; font-size:0.62rem;">Logged: ${escapeHTML(entry.timestamp)}</p>
          <h3 class="heading-md" style="margin-top:0.4rem;">${escapeHTML(entry.title)}</h3>
          <p class="body-sm" style="margin-top:0.5rem; white-space:pre-line;">${escapeHTML(entry.summary)}</p>

          ${entry.receiptImg ? `
            <div style="margin-top:1rem; padding:0.85rem; background:var(--bg-ivory); border:1px solid var(--hairline-strong); border-radius:var(--radius-sm); display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:0.85rem;">
                <img
                  src="${escapeHTML(entry.receiptImg)}"
                  alt="Bank Transfer Receipt"
                  style="width:64px; height:84px; object-fit:cover; border-radius:6px; border:1px solid var(--hairline-strong); cursor:pointer;"
                  onclick="openReceiptModal(${idx})"
                />
                <div>
                  <span class="eyebrow" style="color:var(--emerald);">BANK RECEIPT UPLOADED</span>
                  <p class="body-sm" style="font-size:0.78rem;">Click thumbnail or button to inspect full receipt.</p>
                </div>
              </div>
              <button type="button" class="filter-pill" onclick="openReceiptModal(${idx})">
                View Receipt &nearr;
              </button>
            </div>
          ` : ''}

          ${Array.isArray(entry.styleRefs) && entry.styleRefs.length > 0 ? `
            <div style="margin-top:0.85rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
              ${entry.styleRefs.map(src => `<img src="${escapeHTML(src)}" alt="Bespoke Style Reference" style="width:54px; height:72px; object-fit:cover; border-radius:6px; border:1px solid var(--hairline-strong);" />`).join('')}
            </div>
          ` : ''}
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:0.55rem; padding-top:0.85rem; border-top:1px solid var(--hairline);">
          <button
            type="button"
            class="btn ${isVerified ? 'btn-outline' : 'btn-primary'}"
            style="flex:1; padding:0.65rem 0.85rem; font-size:0.62rem;"
            onclick="toggleVerifyOrder(${idx})"
          >
            ${isVerified ? 'Mark as Pending' : '&#10003; Mark Paid & Verified'}
          </button>

          ${entry.customerPhone ? `
            <button
              type="button"
              class="btn"
              style="flex:1; background:var(--emerald); color:#fff; padding:0.65rem 0.85rem; font-size:0.62rem;"
              onclick="sendWhatsAppReceiptConfirmation(${idx})"
            >
              Confirm on WhatsApp &nearr;
            </button>
          ` : ''}

          <button
            type="button"
            class="btn btn-terracotta"
            style="padding:0.65rem 0.85rem; font-size:0.62rem;"
            onclick="deleteSingleOrder(${idx})"
          >
            Delete
          </button>
        </div>
      </div>
    `;
  }).join('');
}

async function toggleVerifyOrder(idx) {
  const item = liveDB.ordersAndLeads[idx];
  if (!item) return;
  item.status = (item.status === 'Paid & Verified') ? 'Pending Verification' : 'Paid & Verified';
  await saveSharedDB(liveDB, `Order ${item.orderRef || idx} status updated`);
  showToast('Order Status Updated', `Marked as "${item.status}".`);
}

function sendWhatsAppReceiptConfirmation(idx) {
  const item = liveDB.ordersAndLeads[idx];
  if (!item || !item.customerPhone) return;

  let cleanPhone = item.customerPhone.replace(/\D/g, '');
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

  window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
}

async function deleteSingleOrder(idx) {
  liveDB.ordersAndLeads.splice(idx, 1);
  await saveSharedDB(liveDB, 'Deleted Order Entry');
  showToast('Entry Removed', 'Order log removed from database.');
}

function openReceiptModal(idx) {
  const item = liveDB.ordersAndLeads[idx];
  if (!item || !item.receiptImg) return;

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
        <img src="${escapeHTML(item.receiptImg)}" alt="Full Bank Receipt" style="max-width:100%; height:auto; margin:0 auto; border-radius:8px;" />
      </div>
    </div>
  `;
  modal.classList.add('open');
}

async function clearAllOrders() {
  liveDB.ordersAndLeads = [];
  await saveSharedDB(liveDB, 'Cleared Order Logs');
  showToast('Logs Cleared', 'All incoming order logs have been cleared.');
}

function refreshAdminUI() {
  document.getElementById('statTotalProducts').textContent = liveDB.catalogProducts.length;
  document.getElementById('navCatalogCount').textContent = liveDB.catalogProducts.length;
  document.getElementById('statTotalGallery').textContent = liveDB.galleryItems.length;
  const navGal = document.getElementById('navGalleryCount');
  if (navGal) navGal.textContent = liveDB.galleryItems.length;
  document.getElementById('statBankAcct').textContent = liveDB.bankDetails.accountNumber;
  document.getElementById('statBankName').textContent = `${liveDB.bankDetails.bankName} (${liveDB.bankDetails.accountName})`;
  document.getElementById('statTotalOrders').textContent = liveDB.ordersAndLeads.length;
  document.getElementById('navOrderCount').textContent = liveDB.ordersAndLeads.length;

  const activeEl = document.activeElement;
  const bankInput = document.getElementById('cmsBankInput');
  const acctInput = document.getElementById('cmsAcctInput');
  const holderInput = document.getElementById('cmsAcctHolderInput');
  if (bankInput && activeEl !== bankInput) bankInput.value = liveDB.bankDetails.bankName;
  if (acctInput && activeEl !== acctInput) acctInput.value = liveDB.bankDetails.accountNumber;
  if (holderInput && activeEl !== holderInput) holderInput.value = liveDB.bankDetails.accountName;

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
  a.click();
  URL.revokeObjectURL(url);
  showToast('Database Exported', 'Downloaded triumphant-umoren-db.json');
}

async function resetDatabaseToDefaults() {
  liveDB = {
    ...liveDB,
    bankDetails: JSON.parse(JSON.stringify(DEFAULT_SEED_DB.bankDetails)),
    catalogProducts: JSON.parse(JSON.stringify(defaultCatalogProducts)),
    galleryItems: JSON.parse(JSON.stringify(defaultGalleryItems))
  };
  await saveSharedDB(liveDB, 'Reset Database to Default index.js Catalog & Gallery');
  showToast('Catalog & Gallery Reset', 'Restored all 7 catalog pieces and 9 gallery items from index.js.');
}

function scrollToAdminSection(id) {
  document.querySelectorAll('.desktop-nav-link[data-sec]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-sec') === id);
  });
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function openAdminMobileMenu() {
  const drawer = document.getElementById('adminMobileDrawer');
  if (drawer) drawer.classList.add('open');
}

function closeAdminMobileMenu() {
  const drawer = document.getElementById('adminMobileDrawer');
  if (drawer) drawer.classList.remove('open');
}

function toggleAdminTheme() {
  const root = document.documentElement;
  if (root.getAttribute('data-theme') === 'dark') {
    root.removeAttribute('data-theme');
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
  } else {
    root.setAttribute('data-theme', 'dark');
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
  }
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

if (syncChannel) {
  syncChannel.onmessage = event => {
    if (event.data && (event.data.type === 'DB_UPDATED' || event.data.type === 'NEW_ORDER_LOGGED')) {
      loadFromCloudDB(false);
    }
  };
}

window.addEventListener('storage', e => {
  if (e.key === DB_STORAGE_KEY && e.newValue) {
    liveDB = normalizeStorefrontMediaSafe(JSON.parse(e.newValue));
    refreshAdminUI();
  }
  if (e.key === THEME_STORAGE_KEY) {
    if (e.newValue === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }
});

window.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(THEME_STORAGE_KEY) === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  loadFromCloudDB(false);
  setInterval(() => loadFromCloudDB(false), 10000);
});