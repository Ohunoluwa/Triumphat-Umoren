/* ==========================================================================
   TRIUMPHANT UMOREN LTD — LIVE CLOUD STOREFRONT ENGINE (index.js)
   100% Synced with index.html, index.css & admin.js
   Supabase PostgreSQL + Direct On-Site Bank-Transfer Checkout
   ========================================================================== */

const SUPABASE_URL = 'https://dvdjxyampgfkbbbryhdb.supabase.co';
// Note: Legacy anon JWT keys are being deprecated by Supabase in early 2027.
// Swap this for your sb_publishable_... key from Settings -> API Keys when ready.
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2ZGp4eWFtcGdma2JiYnJ5aGRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NDgwMjIsImV4cCI6MjExMDIyNDAyMn0.aXio7ZJRvkJqPX6Gm8iwxEY_-foiZG4EGU11RpuCgu0';
const COMPANY_WHATSAPP_NUMBER = '2348142282502';
const COMPANY_EMAIL = 'triumphantumoren@gmail.com';
const DB_STORAGE_KEY = 'TU_SHARED_DB_V1';
const STOREFRONT_CACHE_KEY = 'TU_STOREFRONT_CACHE_V1';
const THEME_STORAGE_KEY = 'TU_THEME_PREF';
const syncChannel = ('BroadcastChannel' in window) ? new BroadcastChannel('tu_atelier_sync') : null;

function isCloudConfigured() {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_ANON_KEY.includes('PASTE_YOUR')
  );
}

function getSupabaseHeaders(extra = {}) {
  const headers = { apikey: SUPABASE_ANON_KEY, ...extra };
  // Legacy JWT anon keys still use Authorization: Bearer; sb_publishable_ keys use apikey only.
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

function buildVideoSourceTag(videoSrc) {
  const safeSrc = sanitizeUrl(videoSrc);
  if (!safeSrc) return '';
  const typeAttr = /\.mp4(\?|$)/i.test(safeSrc) ? ' type="video/mp4"' : '';
  return `<source src="${escapeHTML(safeSrc)}"${typeAttr}>`;
}

// UNIFIED BRAND LOGO FALLBACK (Media/Logo.jpg -> Media/Logo.png -> Media/logo.png -> SVG)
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

// AUTOMATED EMAIL DISPATCH (verifies both HTTP status and FormSubmit JSON success flag)
// The confirmation email goes through a free third-party service that can be slow, so it is
// sent in the background and given up on after this many milliseconds.
const EMAIL_TIMEOUT_MS = 12000;

async function sendWebsiteEmailNotification(subject, payloadFields, replyToEmail = '') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);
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
    const res = await fetch(`https://formsubmit.co/ajax/${COMPANY_EMAIL}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(bodyData),
      signal: controller.signal
    });
    if (!res.ok) {
      console.warn('Email notification failed with HTTP status:', res.status);
      return false;
    }
    const data = await res.json().catch(() => null);
    const ok = Boolean(data && (data.success === true || String(data.success).toLowerCase() === 'true'));
    if (!ok) {
      console.warn('FormSubmit rejected notification:', data?.message || data);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Email notification could not be sent:', err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// HERO LOOKBOOK SLIDES
// Tip: Replace Media/*.mp4 with Cloudinary H.264 URLs for universal playback across all browsers.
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
     videoSrc: 'Media/VID-20261130-WA0007.mp4'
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
    img: 'Media/Pattern.jpg',
    videoTitle: 'Atelier & Academy Reel',
     videoSrc: 'Media/VID-20261130-WA0009.mp4'
  }
];
let currentSlideIdx = 0;

// QUICK SEARCH SITE DIRECTORY SHORTCUTS
const quickSearchDirectory = [
  {
    title: 'Corporate Wear, Blazers & Executive Suits',
    tag: 'Services',
    keywords: 'blazers suits corporate trousers skirts shirts pants suit skirt suit bespoke executive tailoring',
    action: "navigateTo('services')"
  },
  {
    title: 'Occasion & Bridal Couture Commissions',
    tag: 'Bespoke',
    keywords: 'wedding bridal dinner gala reception custom order onboarding bespoke measurement',
    action: "openBookingTab('bespoke')"
  },
  {
    title: '1-on-1 Fashion Consultation & Institutional Tutoring',
    tag: 'Consultation',
    keywords: 'consultation wardrobe styling tutoring partner academy tinifa',
    action: "openBookingTab('consultation')"
  },
  {
    title: 'Beginners Course (In-Person — 8 Miles, Calabar)',
    tag: 'Academy',
    keywords: 'beginners course fashion academy syllabus sewing machines measurement fabrics darts dressmaking training',
    action: "navigateTo('academy'); prefillAcademyCourse('Beginners Course (In-Person Cohort — Calabar)')"
  },
  {
    title: 'Intermediate Course (Pattern Drafting & Blazers)',
    tag: 'Academy',
    keywords: 'intermediate course pattern drafting bodice sleeve pant block blazers alterations embellishment',
    action: "navigateTo('academy'); prefillAcademyCourse('Intermediate Course (In-Person Cohort — Calabar)')"
  },
  {
    title: 'Virtual Training (2027) & Advanced Course Waitlist',
    tag: 'Academy',
    keywords: 'virtual online 2027 advanced course waitlist academy',
    action: "navigateTo('academy'); prefillAcademyCourse('2027 Virtual Training Waitlist')"
  },
  {
    title: 'Academy FAQs (Location, Refunds, Materials, Policies)',
    tag: 'FAQs',
    keywords: 'faq faqs questions refund policy sewing machine pregnant weekend part-time batch enrolment 8 miles calabar',
    action: "navigateTo('academy'); setTimeout(() => document.querySelector('.faq-list')?.scrollIntoView({ behavior: 'smooth' }), 80)"
  },
  {
    title: 'Meet the President & Bezaleel Creative Community',
    tag: 'The House',
    keywords: 'president triumphant umoren bezaleel creative community founder unical dentistry tinifa story about',
    action: "navigateTo('president')"
  },
  {
    title: 'House Lookbook, Atelier & Academy Gallery',
    tag: 'Gallery',
    keywords: 'gallery photos videos reels lookbook academy showcase',
    action: "navigateTo('gallery')"
  },
  {
    title: 'Contact & Atelier Desk (Calabar / WhatsApp)',
    tag: 'Contact',
    keywords: 'contact email phone whatsapp address location calabar cross river',
    action: "navigateTo('contact')"
  }
];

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
let liveBankDetails = null;
let pendingReceiptDataUrl = '';
let bespokeStyleRefImages = [];
let hasAppliedInitialCache = false;

let lastHomeFeaturedHTML = '';
let lastCollectionHTML = '';
let lastGalleryHTML = '';
let lastBagHTML = '';

function setBankUnavailableState(message) {
  liveBankDetails = null;
  const resetMap = {
    '#bankNameText': 'Not configured',
    '#bankAcctText': '—',
    '#bankHolderText': 'Not configured'
  };
  Object.entries(resetMap).forEach(([selector, value]) => {
    document.querySelectorAll(selector).forEach(el => {
      if (el.textContent !== value) el.textContent = value;
    });
  });

  const noteEl = document.getElementById('bankStatusNote');
  const copyBtn = document.getElementById('copyBankAcctBtn');
  if (copyBtn) copyBtn.disabled = true;
  if (noteEl) {
    noteEl.textContent = message;
    noteEl.style.display = 'block';
  }
}

function applyBankDetails(bankDetails) {
  const bankName = String(bankDetails?.bankName || '').trim();
  const accountNumber = String(bankDetails?.accountNumber || '').trim();
  const accountName = String(bankDetails?.accountName || '').trim();
  if (!bankName || !accountNumber || !accountName) {
    setBankUnavailableState('Corporate bank details are not configured yet. Please message us on WhatsApp before transferring.');
    return;
  }

  liveBankDetails = { bankName, accountNumber, accountName };
  const fieldMap = {
    '#bankNameText': bankName,
    '#bankAcctText': accountNumber,
    '#bankHolderText': accountName
  };
  Object.entries(fieldMap).forEach(([selector, value]) => {
    document.querySelectorAll(selector).forEach(el => {
      if (el.textContent !== value) el.textContent = value;
    });
  });

  const copyBtn = document.getElementById('copyBankAcctBtn');
  if (copyBtn) copyBtn.disabled = false;
  const noteEl = document.getElementById('bankStatusNote');
  if (noteEl) {
    noteEl.textContent = '';
    noteEl.style.display = 'none';
  }
}

function applyDatabasePayload(db) {
  if (!db) return;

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
      const cat = String(item?.category || '').trim().toLowerCase();
      const title = String(item?.title || '').trim().toLowerCase();
      const imgUrl = String(item?.img || '').trim().toLowerCase();
      return (
        !blockedCategories.includes(cat) &&
        !blockedTitles.includes(title) &&
        !imgUrl.includes('images.unsplash.com')
      );
    });
  }

  if (db.bankDetails !== undefined) {
    applyBankDetails(db.bankDetails);
  }

  renderHomeFeatured();
  const activeColBtn = document.querySelector('[data-col-btn].active');
  renderCollection(activeColBtn ? activeColBtn.getAttribute('data-col-btn') : 'all');
  const activeGalBtn = document.querySelector('[data-gal-btn].active');
  renderGallery(activeGalBtn ? activeGalBtn.getAttribute('data-gal-btn') : 'All');
  renderBag();
}

function saveSlimStorefrontCache(payload) {
  safeSetLocalStorage(STOREFRONT_CACHE_KEY, JSON.stringify({
    bankDetails: payload.bankDetails || null,
    catalogProducts: payload.catalogProducts,
    galleryItems: payload.galleryItems
  }));
}

// Storefront sync: cheap timestamp check first, then download ONLY catalogue, gallery & bank details.
let lastStorefrontStamp = '';
let storefrontPollsSinceFullFetch = 0;
const STOREFRONT_FORCE_REFRESH_EVERY = 8; // polls (~64s) even if timestamp looks unchanged

async function fetchStorefrontPayloadSlim() {
  const base = `${SUPABASE_URL}/rest/v1/tu_store_state?id=eq.1`;

  // 1) Slim request: only the three public sections (no ordersAndLeads / receipts)
  try {
    const slimRes = await fetch(
      `${base}&select=updated_at,bankDetails:payload->bankDetails,catalogProducts:payload->catalogProducts,galleryItems:payload->galleryItems`,
      { headers: getSupabaseHeaders(), cache: 'no-store' }
    );
    if (slimRes.ok) {
      const rows = await slimRes.json();
      const row = rows && rows[0];
      if (row && (Array.isArray(row.catalogProducts) || Array.isArray(row.galleryItems) || row.bankDetails !== undefined)) {
        return {
          stamp: row.updated_at || '',
          payload: {
            bankDetails: row.bankDetails,
            catalogProducts: row.catalogProducts,
            galleryItems: row.galleryItems
          }
        };
      }
    }
  } catch (_) {}

  // 2) Fallback: full-row request if slim projection is unavailable
  const res = await fetch(`${base}&select=payload`, {
    headers: getSupabaseHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) return null;
  const rows = await res.json();
  if (rows.length > 0 && rows[0].payload) {
    return { stamp: '', payload: rows[0].payload };
  }
  return null;
}

async function storefrontDataLooksUnchanged() {
  if (!lastStorefrontStamp) return false;
  if (storefrontPollsSinceFullFetch >= STOREFRONT_FORCE_REFRESH_EVERY) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/tu_store_state?id=eq.1&select=updated_at`, {
      headers: getSupabaseHeaders(),
      cache: 'no-store'
    });
    if (!res.ok) return false;
    const rows = await res.json();
    const stamp = rows && rows[0] && rows[0].updated_at;
    return Boolean(stamp) && stamp === lastStorefrontStamp;
  } catch (_) {
    return false;
  }
}

async function syncFromSharedDatabase(force = false) {
  if (!hasAppliedInitialCache || !isCloudConfigured()) {
    const cachedRaw = localStorage.getItem(STOREFRONT_CACHE_KEY) || localStorage.getItem(DB_STORAGE_KEY);
    if (cachedRaw) {
      try {
        applyDatabasePayload(JSON.parse(cachedRaw));
      } catch (_) {}
    }
    hasAppliedInitialCache = true;
  }

  if (!isCloudConfigured()) {
    if (!liveBankDetails) {
      setBankUnavailableState('Live bank details are unavailable in offline mode. Please confirm via WhatsApp before transferring.');
    }
    return;
  }
  try {
    if (!force && await storefrontDataLooksUnchanged()) {
      storefrontPollsSinceFullFetch += 1;
      return;
    }
    const result = await fetchStorefrontPayloadSlim();
    if (!result) {
      if (!liveBankDetails) {
        setBankUnavailableState('Could not load live bank details right now. Please reopen your bag or confirm via WhatsApp before transferring.');
      }
      return;
    }
    storefrontPollsSinceFullFetch = 0;
    lastStorefrontStamp = result.stamp;
    // Apply to UI BEFORE caching so storage quota errors never block live updates
    applyDatabasePayload(result.payload);
    saveSlimStorefrontCache(result.payload);
    if (!liveBankDetails) {
      setBankUnavailableState('Corporate bank details are not configured yet. Please confirm via WhatsApp before transferring.');
    }
  } catch (err) {
    console.error('Supabase sync error:', err);
    if (!liveBankDetails) {
      setBankUnavailableState('Could not load live bank details right now. Check your connection or confirm via WhatsApp before transferring.');
    }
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
  const wrap = document.getElementById('chkReceiptPreviewWrap');
  const img = document.getElementById('chkReceiptPreviewImg');
  if (!input.files || !input.files[0]) {
    pendingReceiptDataUrl = '';
    if (img) img.removeAttribute('src');
    if (wrap) wrap.style.display = 'none';
    return;
  }
  try {
    pendingReceiptDataUrl = await compressReceiptFile(input.files[0]);
    if (img) img.src = pendingReceiptDataUrl;
    if (wrap) wrap.style.display = 'flex';
  } catch (_) {
    pendingReceiptDataUrl = '';
    if (img) img.removeAttribute('src');
    if (wrap) wrap.style.display = 'none';
    showToast('Invalid Image', 'Could not read that receipt image. Please try a JPG or PNG file.');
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
    try {
      const dataUrl = await compressReceiptFile(file, 700, 0.78);
      bespokeStyleRefImages.push({ name: file.name, dataUrl });
    } catch (_) {
      showToast('Skipped File', `Could not read ${file.name}.`);
    }
  }
  if (bespokeStyleRefImages.length === 0) {
    grid.style.display = 'none';
    grid.innerHTML = '';
    return;
  }
  grid.style.display = 'flex';
  grid.innerHTML = bespokeStyleRefImages
    .map(item => `<img src="${item.dataUrl}" alt="${escapeHTML(item.name)}" title="${escapeHTML(item.name)}" class="style-preview-thumb" />`)
    .join('');
}

async function logOrderOrLeadToSharedDB(type, title, summary, extraData = {}) {
  const safeType = String(type || 'ORDER').trim().slice(0, 80) || 'ORDER';
  const safeTitle = String(title || 'Storefront Submission').trim().slice(0, 300) || 'Storefront Submission';
  const safeStatus = String(extraData.status || 'Pending Verification').trim();
  const safeRefs = Array.isArray(extraData.styleRefs) ? extraData.styleRefs.slice(0, 5) : [];

  const record = {
    id: 'ORD-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900),
    type: safeType,
    title: safeTitle,
    summary: String(summary || ''),
    status: safeStatus === 'Paid & Verified' ? 'Pending Verification' : safeStatus,
    timestamp_label: new Date().toLocaleString(),
    receipt_img: String(extraData.receiptImg || ''),
    style_refs: safeRefs,
    customer_name: String(extraData.customerName || ''),
    customer_email: String(extraData.customerEmail || ''),
    customer_phone: String(extraData.customerPhone || ''),
    order_ref: String(extraData.orderRef || ''),
    total_amount: String(extraData.totalAmount || '')
  };

  try {
    if (isCloudConfigured()) {
      const postRes = await fetch(`${SUPABASE_URL}/rest/v1/tu_orders`, {
        method: 'POST',
        headers: getSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        }),
        body: JSON.stringify(record)
      });
      if (!postRes.ok) throw new Error(`Supabase POST tu_orders ${postRes.status}`);
    } else {
      // Offline local development fallback only
      const raw = localStorage.getItem(DB_STORAGE_KEY);
      const db = raw
        ? JSON.parse(raw)
        : { bankDetails: liveBankDetails, catalogProducts, galleryItems, ordersAndLeads: [] };
      if (!Array.isArray(db.ordersAndLeads)) db.ordersAndLeads = [];
      db.ordersAndLeads.unshift({
        id: record.id,
        type: record.type,
        title: record.title,
        summary: record.summary,
        timestamp: record.timestamp_label,
        status: record.status,
        receiptImg: record.receipt_img,
        styleRefs: record.style_refs,
        customerName: record.customer_name,
        customerEmail: record.customer_email,
        customerPhone: record.customer_phone,
        orderRef: record.order_ref,
        totalAmount: record.total_amount
      });
      safeSetLocalStorage(DB_STORAGE_KEY, JSON.stringify(db));
    }

    if (syncChannel) syncChannel.postMessage({ type: 'NEW_ORDER_LOGGED' });
    return true;
  } catch (err) {
    console.error('Error logging order to cloud DB:', err);
    return false;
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
  const converted = (Number(n) || 0) * cfg.rate;
  if (activeCurrency === 'NGN') {
    return cfg.symbol + Math.round(converted).toLocaleString('en-NG');
  }
  return cfg.symbol + Number(converted.toFixed(2)).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}

function setCurrency(curr) {
  if (!currencyRates[curr]) return;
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

function pauseAllPageVideos() {
  document.querySelectorAll('video').forEach(video => {
    try {
      if (!video.paused) video.pause();
    } catch (_) {}
  });
}

function navigateTo(viewId) {
  pauseAllPageVideos();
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
  if (!overlay) return;
  overlay.classList.toggle('open', open);
  overlay.classList.toggle('is-open', open);
}

window.addEventListener('resize', () => {
  if (window.innerWidth > 1024) {
    const overlay = document.getElementById('mobileMenuOverlay');
    if (overlay) overlay.classList.remove('open', 'is-open');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  closeProductModal();
  toggleBagDrawer(false);
  toggleMobileMenu(false);
  toggleSearchOverlay(false);
});

// Light mode is the default on every visit. Dark mode only switches on when the visitor
// clicks the theme button, and is remembered for this browser tab only (never for future visits).
function saveThemeChoice(mode) {
  try { sessionStorage.setItem(THEME_STORAGE_KEY, mode); } catch (_) {}
}

function toggleSiteTheme() {
  const root = document.documentElement;
  const isDark = root.getAttribute('data-theme') === 'dark';
  if (isDark) {
    root.removeAttribute('data-theme');
    saveThemeChoice('light');
    showToast('Editorial Light Mode', 'Switched to Warm Alabaster & Gold palette.');
  } else {
    root.setAttribute('data-theme', 'dark');
    saveThemeChoice('dark');
    showToast('Editorial Dark Mode', 'Switched to Smoked Espresso & Gold palette.');
  }
}

function toggleNavAccordion(triggerBtn) {
  const group = triggerBtn.closest('.nav-accordion-group');
  if (group) group.classList.toggle('open');
}

function toggleSearchOverlay(forceState) {
  const el = document.getElementById('searchGlassOverlay');
  if (!el) return;
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !el.classList.contains('open');
  el.classList.toggle('open', shouldOpen);
  if (shouldOpen) {
    setTimeout(() => document.getElementById('quickSearchInput')?.focus(), 100);
  }
}

function handleQuickSearch(query) {
  const q = String(query || '').trim().toLowerCase();
  const resultsEl = document.getElementById('quickSearchResults');
  if (!resultsEl) return;
  if (!q) {
    resultsEl.innerHTML = `<span>Try searching: <em>Sovereign Pants Set</em>, <em>Blazers</em>, <em>Beginners Course</em>, or <em>Bezaleel</em>.</span>`;
    return;
  }

  const matchedProducts = catalogProducts.filter(p =>
    String(p?.name || '').toLowerCase().includes(q) ||
    String(p?.details || '').toLowerCase().includes(q) ||
    String(p?.category || '').toLowerCase().includes(q) ||
    (Array.isArray(p?.colors) && p.colors.some(c => String(c).toLowerCase().includes(q)))
  );

  const matchedPages = quickSearchDirectory.filter(item =>
    item.title.toLowerCase().includes(q) ||
    item.tag.toLowerCase().includes(q) ||
    item.keywords.includes(q)
  );

  if (matchedProducts.length === 0 && matchedPages.length === 0) {
    resultsEl.innerHTML = `<span>No exact matches for "${escapeHTML(query)}". <button type="button" class="btn-text" style="color:var(--accent-text); border-color:var(--accent-terracotta); margin-left:0.5rem;" onclick="toggleSearchOverlay(false); openBookingTab('bespoke')">Request Custom Bespoke &rarr;</button></span>`;
    return;
  }

  const productRows = matchedProducts.map(p => `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem; padding:0.45rem 0; border-bottom:1px solid var(--hairline);">
      <span>${escapeHTML(p.name)} &mdash; <strong style="color:var(--accent-text);">${formatNaira(p.price)}</strong></span>
      <button type="button" class="filter-pill" style="padding:0.25rem 0.7rem; font-size:0.65rem;" onclick="toggleSearchOverlay(false); openProductModal('${escapeAttrArg(p.id)}')">View</button>
    </div>
  `);

  const pageRows = matchedPages.map(item => `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem; padding:0.45rem 0; border-bottom:1px solid var(--hairline);">
      <span><strong style="color:var(--accent-text); font-size:0.72rem; text-transform:uppercase; margin-right:0.4rem;">${escapeHTML(item.tag)}</strong>${escapeHTML(item.title)}</span>
      <button type="button" class="filter-pill" style="padding:0.25rem 0.7rem; font-size:0.65rem;" onclick="toggleSearchOverlay(false); ${item.action}">Go &rarr;</button>
    </div>
  `);

  resultsEl.innerHTML = [...productRows, ...pageRows].join('');
}

function handleWishlistClick() {
  if (wishlistIds.length === 0 && catalogProducts.length > 0) {
    wishlistIds.push(catalogProducts[0].id);
    const badge = document.getElementById('wishlistBadge');
    if (badge) {
      badge.style.display = 'inline-flex';
      badge.textContent = wishlistIds.length;
    }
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
  if (!video) return;
  video.pause();
  video.style.display = 'block';
  if (fallback) fallback.style.display = 'none';
  if (autoPlay) {
    const safeSrc = sanitizeUrl(slide.videoSrc);
    if (safeSrc) {
      video.src = safeSrc;
      video.load();
      video.play().catch(() => {});
    } else {
      handleHeroVideoError();
    }
  } else {
    // Release unused src when reel overlay is closed so slides don't prefetch large MP4s
    video.removeAttribute('src');
    video.load();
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
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  const setHtml = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = val;
  };
  setText('heroBgNumeral', s.bgNum);
  setText('heroCounterText', s.counter);
  setText('heroSlideCategoryTag', s.categoryTag);
  setText('heroTopRightTag', s.topRight);
  setHtml('heroTitleLeft', s.titleLeft);
  setHtml('heroTitleRight', s.titleRight);
  setText('heroSlideSubtitle', s.subtitle);
  setText('heroBadgeNum', s.badgeNum);
  setText('heroBadgeLabel', s.badgeLabel);
  const mainImg = document.getElementById('heroMainImg');
  if (mainImg) mainImg.src = sanitizeUrl(s.img);
  const box = document.getElementById('heroVideoBox');
  const isVideoOpen = Boolean(box && box.classList.contains('active'));
  syncHeroSlideVideo(s, isVideoOpen);
}

function toggleHeroVideo() {
  const box = document.getElementById('heroVideoBox');
  const btn = document.getElementById('heroVideoToggleBtn');
  if (!box || !btn) return;
  const isOpening = !box.classList.contains('active');
  box.classList.toggle('active', isOpening);
  btn.innerHTML = isOpening ? '&times; Show Editorial Still' : '&#9654; Watch Lookbook Reel';
  syncHeroSlideVideo(heroSlides[currentSlideIdx], isOpening);
}

function notifyWaitlist(id) {
  const p = catalogProducts.find(item => item.id === id);
  if (p) showToast('Waitlist Alert', `You will be notified when ${p.name} is available.`);
}

function openBespokeForProduct(id) {
  const p = catalogProducts.find(item => item.id === id);
  if (p) openBookingTab('bespoke', p.name);
}

function createProductCardHTML(p) {
  const availability = String(p?.availability || 'In Stock');
  const availLower = availability.toLowerCase();
  const isSoon = availLower.includes('coming soon') || availLower.includes('sold out');
  const safeId = escapeAttrArg(p?.id);
  const colors = Array.isArray(p?.colors) ? p.colors : [];
  const sizes = Array.isArray(p?.sizes) ? p.sizes : [];
  return `
    <article class="product-card">
      <div>
        <div class="product-media" onclick="openProductModal('${safeId}')" style="cursor:pointer;">
          <img src="${escapeHTML(sanitizeUrl(p?.img))}" alt="${escapeHTML(p?.name)}" />
          <span class="badge-pill">${escapeHTML(availability)}</span>
        </div>
        <div class="product-body">
          <div class="product-title-row">
            <h3 class="heading-md" style="cursor:pointer;" onclick="openProductModal('${safeId}')">${escapeHTML(p?.name)}</h3>
            <span class="product-price">${formatNaira(p?.price)}</span>
          </div>
          <p class="body-sm">${escapeHTML(p?.details)}</p>
          <div class="swatch-row">
            ${colors.map(c => `<span class="color-chip">${escapeHTML(c)}</span>`).join('')}
          </div>
          <p class="eyebrow-muted" style="font-size:0.64rem;">Sizes: ${sizes.map(escapeHTML).join(' • ')}</p>
        </div>
      </div>
      <div class="product-card-actions">
        ${isSoon ? `
          <button type="button" class="btn btn-outline" onclick="notifyWaitlist('${safeId}')">
            Notify When Available
          </button>
        ` : `
          <button type="button" class="btn btn-primary" onclick="openProductModal('${safeId}')">
            Select &amp; Order
          </button>
          <button type="button" class="btn btn-outline" onclick="openBespokeForProduct('${safeId}')">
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
  const html = featured.length > 0
    ? featured.map(createProductCardHTML).join('')
    : `<p class="body-sm" style="grid-column:1 / -1; text-align:center; padding:2rem 0;">New pieces are being prepared for this collection.</p>`;
  if (html === lastHomeFeaturedHTML && grid.children.length === (featured.length || 1)) return;
  lastHomeFeaturedHTML = html;
  grid.innerHTML = html;
}

function renderCollection(filter = 'all') {
  const grid = document.getElementById('collectionGrid');
  if (!grid) return;
  const list = filter === 'all' ? catalogProducts : catalogProducts.filter(p => p.category === filter);
  const html = list.length > 0
    ? list.map(createProductCardHTML).join('')
    : `<p class="body-sm" style="grid-column:1 / -1; text-align:center; padding:2.5rem 0;">No pieces in this category yet. Check back soon or request a bespoke order.</p>`;
  if (html === lastCollectionHTML && grid.children.length === (list.length || 1)) return;
  lastCollectionHTML = html;
  grid.innerHTML = html;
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
  const skuLabel = document.getElementById('modalSkuLabel');
  const modalBody = document.getElementById('productModalBody');
  const backdrop = document.getElementById('productModalBackdrop');
  if (!modalBody || !backdrop) return;

  const colors = Array.isArray(p.colors) && p.colors.length ? p.colors : ['Standard'];
  const sizes = Array.isArray(p.sizes) && p.sizes.length ? p.sizes : ['Custom Fit'];
  if (skuLabel) skuLabel.textContent = `${p.id} • ${p.availability || 'In Stock'}`;
  modalBody.innerHTML = `
    <div class="grid-2" style="align-items:center;">
      <div style="border-radius:var(--radius-md); overflow:hidden; aspect-ratio:3/4; border:1px solid var(--hairline);">
        <img src="${escapeHTML(sanitizeUrl(p.img))}" alt="${escapeHTML(p.name)}" style="width:100%; height:100%;" />
      </div>
      <div style="display:flex; flex-direction:column; gap:1.15rem;">
        <span class="eyebrow">READY-TO-WEAR COLLECTION</span>
        <h2 class="heading-lg">${escapeHTML(p.name)}</h2>
        <p class="product-price" style="font-size:1.25rem;">${formatNaira(p.price)}</p>
        <p class="body-sm">${escapeHTML(p.details)}</p>
        <div>
          <label class="eyebrow-muted" for="modalColor" style="display:block; margin-bottom:0.4rem;">Select Colour</label>
          <select id="modalColor" class="input-field">
            ${colors.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="eyebrow-muted" for="modalSize" style="display:block; margin-bottom:0.4rem;">Select Size</label>
          <select id="modalSize" class="input-field">
            ${sizes.map(s => `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-primary" onclick="addModalToBag('${escapeAttrArg(p.id)}')">
          Add to Bag (Direct On-Site Checkout) &rarr;
        </button>
      </div>
    </div>
  `;
  backdrop.classList.add('open');
}

function closeProductModal() {
  document.getElementById('productModalBackdrop')?.classList.remove('open');
}

function addModalToBag(id) {
  const color = document.getElementById('modalColor')?.value || 'Standard';
  const size = document.getElementById('modalSize')?.value || 'Custom Fit';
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
    bag.push({ id: p.id, name: p.name, price: Number(p.price) || 0, color, size, img: sanitizeUrl(p.img), qty: 1 });
  }
  renderBag();
  toggleBagDrawer(true);
  showToast('Added to Bag', `${p.name} (${color}, ${size})`);
}

function renderBag() {
  const count = bag.reduce((sum, i) => sum + i.qty, 0);
  const total = bag.reduce((sum, i) => sum + (Number(i.price) || 0) * i.qty, 0);
  const countBadge = document.getElementById('bagCountBadge');
  const subtotalText = document.getElementById('bagSubtotalText');
  const orderRefEl = document.getElementById('orderRefDisplay');
  const listEl = document.getElementById('bagItemsList');
  const workflowEl = document.getElementById('bankWorkflowSection');
  const confirmedBox = document.getElementById('rtwOrderConfirmedBox');

  if (countBadge) countBadge.textContent = count;
  if (subtotalText) subtotalText.textContent = formatNaira(total);
  if (orderRefEl) orderRefEl.textContent = 'REF: ' + orderReference;
  if (!listEl || !workflowEl) return;

  let bagHTML = '';
  if (bag.length === 0) {
    const isShowingConfirmation = confirmedBox && confirmedBox.style.display !== 'none';
    bagHTML = isShowingConfirmation
      ? ''
      : `<p class="body-sm" style="text-align:center; padding:2.5rem 0;">Your Atelier Bag is currently empty.</p>`;
    workflowEl.style.display = 'none';
  } else {
    workflowEl.style.display = 'block';
    bagHTML = bag.map((item, idx) => `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:0.85rem; background:var(--bg-surface); border:1px solid var(--hairline); border-radius:var(--radius-sm);">
        <img src="${escapeHTML(sanitizeUrl(item.img))}" alt="${escapeHTML(item.name)}" style="width:54px; height:68px; border-radius:6px; object-fit:cover;" />
        <div style="flex:1; min-width:0;">
          <p style="font-family:var(--font-serif); font-size:1.1rem; font-weight:600;">${escapeHTML(item.name)}</p>
          <p class="eyebrow-muted" style="font-size:0.65rem;">${escapeHTML(item.color)} &bull; ${escapeHTML(item.size)}</p>
          <p class="product-price" style="font-size:0.8rem;">${formatNaira(item.price)} &times; ${item.qty}</p>
        </div>
        <button type="button" class="filter-pill" style="padding:0.25rem 0.6rem;" aria-label="Remove item" onclick="removeBagItem(${idx})">&times;</button>
      </div>
    `).join('');
  }

  if (bagHTML !== lastBagHTML) {
    lastBagHTML = bagHTML;
    listEl.innerHTML = bagHTML;
  }
}

function removeBagItem(idx) {
  bag.splice(idx, 1);
  renderBag();
}

function clearBag() {
  bag = [];
  pendingReceiptDataUrl = '';
  const receiptInput = document.getElementById('chkReceiptFile');
  if (receiptInput) receiptInput.value = '';
  const previewImg = document.getElementById('chkReceiptPreviewImg');
  if (previewImg) previewImg.removeAttribute('src');
  const previewWrap = document.getElementById('chkReceiptPreviewWrap');
  if (previewWrap) previewWrap.style.display = 'none';
  const confirmedBox = document.getElementById('rtwOrderConfirmedBox');
  if (confirmedBox) confirmedBox.style.display = 'none';
  renderBag();
}

function toggleBagDrawer(open) {
  if (open) {
    renderBag();
    syncFromSharedDatabase();
  }
  document.getElementById('bagDrawerBackdrop')?.classList.toggle('open', open);
}

function copyBankAccount() {
  const acctEl = document.getElementById('bankAcctText');
  const acct = acctEl ? acctEl.textContent.trim() : '';
  const lower = acct.toLowerCase();
  if (!acct || acct === '—' || lower.includes('loading') || lower.includes('not configured')) {
    showToast('Bank Details Unavailable', 'Please wait for live bank details to load before copying.');
    return;
  }
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(acct)
      .then(() => showToast('Account Number Copied', `Copied ${acct} to clipboard.`))
      .catch(() => showToast('Copy Account Manually', `Account number: ${acct}`));
  } else {
    showToast('Copy Account Manually', `Account number: ${acct}`);
  }
}

function triggerWhatsApp(msg) {
  showToast('Opening WhatsApp Concierge', 'Redirecting you to Triumphant Umoren Ltd on WhatsApp...');
  const encodedMsg = encodeURIComponent(msg);
  window.open(`https://wa.me/${COMPANY_WHATSAPP_NUMBER}?text=${encodedMsg}`, '_blank', 'noopener,noreferrer');
}

async function confirmBankTransferOrder(e) {
  e.preventDefault();
  if (bag.length === 0) {
    showToast('Bag Empty', 'Add an item to your bag before checking out.');
    return;
  }
  if (!pendingReceiptDataUrl) {
    showToast('Receipt Required', 'Please upload a valid JPG or PNG screenshot of your bank transfer receipt.');
    return;
  }
  const submitBtn = document.getElementById('chkSubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing Order...';
  }
  try {
    const name = document.getElementById('chkName').value.trim();
    const email = document.getElementById('chkEmail').value.trim();
    const phone = document.getElementById('chkPhone').value.trim();
    const sender = document.getElementById('chkSender').value.trim();
    const addr = document.getElementById('chkAddress').value.trim();
    const totalNGN = bag.reduce((sum, i) => sum + (Number(i.price) || 0) * i.qty, 0);
    const formattedTotal = formatNaira(totalNGN);
    const loggedTotal = activeCurrency === 'NGN'
      ? formattedTotal
      : `${formattedTotal} (₦${Math.round(totalNGN).toLocaleString('en-NG')})`;
    const itemsListText = bag.map(i => `${i.qty}x ${i.name} (${i.color}, ${i.size})`).join(' | ');
    const itemsHtml = bag.map(i => `<li>${i.qty}x <strong>${escapeHTML(i.name)}</strong> (${escapeHTML(i.color)}, ${escapeHTML(i.size)}) &mdash; ${formatNaira((Number(i.price) || 0) * i.qty)}</li>`).join('');
    const currentRef = orderReference;

    const saved = await logOrderOrLeadToSharedDB(
      'READY-TO-WEAR ORDER',
      `${currentRef} — ${name} (${loggedTotal})`,
      `Items: ${itemsListText}\nEmail: ${email} | Phone: ${phone} | Sender: ${sender}\nDelivery: ${addr}`,
      {
        status: 'Pending Verification (Receipt Uploaded)',
        receiptImg: pendingReceiptDataUrl,
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        orderRef: currentRef,
        totalAmount: loggedTotal
      }
    );

    if (!saved) {
      showToast('Order Not Saved', 'Could not reach the server. Please check your connection and try again.');
      return;
    }

    // Start the email in the background; the customer does not have to wait for it
    const emailPromise = sendWebsiteEmailNotification(
      `New Order ${currentRef} Received — ${name} (${loggedTotal})`,
      {
        Order_Reference: currentRef,
        Order_Status: 'RECEIVED — PAYMENT PENDING VERIFICATION',
        Customer_Name: name,
        Customer_Email: email,
        Customer_Phone: phone,
        Items_Ordered: itemsListText,
        Total_Paid: loggedTotal,
        Transfer_Sender: sender,
        Delivery_Address: addr,
        Transfer_Receipt: 'Uploaded (view it in the admin portal)',
        Message: `Thank you for shopping with Triumphant Umoren Ltd. We have received your Ready-to-Wear order (${currentRef}) and your transfer receipt. Once our team has verified your payment you will receive a second email confirming it.`
      },
      email
    );

    const emailNote = `<span id="rtwEmailNote">Sending an order summary to <strong>${escapeHTML(email)}</strong>...</span>`;

    const confirmedBox = document.getElementById('rtwOrderConfirmedBox');
    if (confirmedBox) {
      confirmedBox.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
          <span class="eyebrow" style="color:var(--emerald);">&#10003; READY-TO-WEAR ORDER RECEIVED</span>
          <span style="font-family:var(--font-mono); font-size:0.72rem; font-weight:700;">${escapeHTML(currentRef)}</span>
        </div>
        <h4 class="heading-md">Thank you, ${escapeHTML(name)}!</h4>
        <p class="body-sm">
          Your payment receipt has been logged and your order has been received. We will email you again once your payment is verified. ${emailNote}
        </p>
        <div style="padding:0.85rem; background:var(--bg-paper); border-radius:var(--radius-sm); border:1px solid var(--hairline); font-size:0.82rem;">
          <p style="font-weight:600; margin-bottom:0.35rem;">Order Summary (${escapeHTML(loggedTotal)}):</p>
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
    showToast(`Order ${currentRef} Received`, 'Your order is saved. We will email you once your payment is verified.');
    emailPromise.then(emailSent => {
      const note = document.getElementById('rtwEmailNote');
      if (!note) return;
      note.innerHTML = emailSent
        ? `An order summary has been sent to <strong>${escapeHTML(email)}</strong>.`
        : `We could not send the order email, so please print or screenshot your reference code below for your records.`;
    });
    bag = [];
    pendingReceiptDataUrl = '';
    const previewImg = document.getElementById('chkReceiptPreviewImg');
    if (previewImg) previewImg.removeAttribute('src');
    const previewWrap = document.getElementById('chkReceiptPreviewWrap');
    if (previewWrap) previewWrap.style.display = 'none';
    orderReference = 'TU-2026-' + Math.floor(1000 + Math.random() * 9000);
    e.target.reset();
    renderBag();
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Place Order &rarr;';
    }
  }
}

function renderGallery(category = 'All') {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;

  const items = category === 'All'
    ? galleryItems
    : galleryItems.filter(g => g.category === category);

  const galleryHTML = items.length > 0
    ? items.map(item => `
      <div class="product-card">
        <div class="product-media">
          ${item.videoSrc && sanitizeUrl(item.videoSrc) ? `
            <video
              controls
              playsinline
              webkit-playsinline
              preload="metadata"
              ${item.img && sanitizeUrl(item.img) ? `poster="${escapeHTML(sanitizeUrl(item.img))}"` : ''}
            >
              ${buildVideoSourceTag(item.videoSrc)}
              Your browser does not support HTML5 video.
            </video>
            <span class="media-type-pill">&#9654; VIDEO</span>
          ` : `
            <img
              src="${escapeHTML(sanitizeUrl(item.img))}"
              alt="${escapeHTML(item.title)}"
            />
          `}
        </div>
        <div class="product-body" style="padding:1.15rem;">
          <span class="eyebrow" style="font-size:0.64rem;">
            ${escapeHTML(item.category)}
          </span>
          <h3 class="heading-md" style="font-size:1.3rem;">
            ${escapeHTML(item.title)}
          </h3>
        </div>
      </div>
    `).join('')
    : `<p class="body-sm" style="grid-column:1 / -1; text-align:center; padding:2.5rem 0;">No gallery items in this category yet.</p>`;

  if (galleryHTML === lastGalleryHTML && grid.children.length === (items.length || 1)) return;
  lastGalleryHTML = galleryHTML;
  grid.innerHTML = galleryHTML;

  grid.querySelectorAll('video').forEach(video => {
    ['error', 'stalled', 'abort'].forEach(evt => {
      video.addEventListener(evt, () => {
        console.warn('Video issue (' + evt + '):', video.currentSrc, video.error);
      });
    });
  });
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
  if (tab === 'bespoke') {
    const confirmCard = document.getElementById('bespokeConfirmationCard');
    const formBespoke = document.getElementById('form-bespoke');
    if (confirmCard) confirmCard.style.display = 'none';
    if (formBespoke) formBespoke.style.display = 'flex';
  }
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
  const submitBtn = e.submitter || e.target.querySelector('button[type="submit"]');
  const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting Brief...';
  }
  try {
    const fullName = document.getElementById('bspFullName').value.trim();
    const phone = document.getElementById('bspPhone').value.trim();
    const email = document.getElementById('bspEmail').value.trim();
    const location = document.getElementById('bspLocation').value.trim();
    const occasion = document.getElementById('bspOccasion').value.trim();
    const deliveryDate = document.getElementById('bspDeliveryDate').value;
    const budget = document.querySelector('input[name="bspBudget"]:checked')?.value || 'Not specified';
    const formattedBudget = /^\d/.test(budget) ? `₦${budget}` : budget;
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
      `Occasion: ${occasion} | Preferred Delivery: ${deliveryDate} | Budget: ${formattedBudget}\n` +
      `Ordered Before: ${orderedBefore} (Last Order: ${lastOrderDate})\n` +
      `Fabric: ${fabricType} | Colour: ${colorPref} | Style Refs Attached: ${bespokeStyleRefImages.length}\n` +
      `Heard About Us: ${referralSource} | Notes: ${additionalNotes}`;

    const saved = await logOrderOrLeadToSharedDB(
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

    if (!saved) {
      showToast('Submission Failed', 'Could not save your bespoke brief. Please check your connection and retry.');
      return;
    }

    const emailPromise = sendWebsiteEmailNotification(
      `New Bespoke Order Onboarding (${bespokeRef}) — ${fullName}`,
      {
        Bespoke_Reference: bespokeRef,
        Section_1_Personal: `${fullName} | ${phone} | ${email} | ${location}`,
        Section_2_Order_Details: `Occasion: ${occasion} | Delivery: ${deliveryDate} | Budget: ${formattedBudget}`,
        Section_3_Measurement_Status: `Ordered Before: ${orderedBefore} | Last Order: ${lastOrderDate}`,
        Section_4_Style_Preferences: `Fabric: ${fabricType} | Colour: ${colorPref} | Inspiration Files: ${bespokeStyleRefImages.length}`,
        Section_5_Additional_Info: `Source: ${referralSource} | Notes: ${additionalNotes}`
      },
      email
    );

    const emailNote = `<span id="bspEmailNote">Sending a confirmation copy to <strong>${escapeHTML(email)}</strong>...</span>`;

    const confirmCard = document.getElementById('bespokeConfirmationCard');
    if (confirmCard) {
      confirmCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <span class="eyebrow" style="color:var(--emerald);">&#10003; BESPOKE ONBOARDING SUBMITTED</span>
          <span style="font-family:var(--font-mono); font-size:0.74rem; font-weight:700;">REF: ${escapeHTML(bespokeRef)}</span>
        </div>
        <h3 class="heading-md">Thank you, ${escapeHTML(fullName)}. Your Bespoke Brief is Recorded.</h3>
        <p class="body-sm">
          Our atelier team now has your complete consultation profile, budget range, preferred delivery date (<strong>${escapeHTML(deliveryDate)}</strong>), and style preferences. ${emailNote}
        </p>
        <div style="padding:0.85rem; background:var(--bg-paper); border-radius:var(--radius-sm); border:1px solid var(--hairline); font-size:0.82rem; display:flex; flex-direction:column; gap:0.3rem;">
          <span><strong>Occasion:</strong> ${escapeHTML(occasion)}</span>
          <span><strong>Budget Range:</strong> ${escapeHTML(formattedBudget)}</span>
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
    emailPromise.then(emailSent => {
      const note = document.getElementById('bspEmailNote');
      if (!note) return;
      note.innerHTML = emailSent
        ? `A confirmation copy has been sent to <strong>${escapeHTML(email)}</strong>.`
        : `Please save your reference code (${escapeHTML(bespokeRef)}) for your records.`;
    });
    e.target.reset();
    const otherInput = document.getElementById('bspReferralOther');
    if (otherInput) {
      otherInput.style.display = 'none';
      otherInput.required = false;
    }
    bespokeStyleRefImages = [];
    const previewGrid = document.getElementById('bspStylePreviewGrid');
    if (previewGrid) {
      previewGrid.style.display = 'none';
      previewGrid.innerHTML = '';
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnHTML;
    }
  }
}

async function submitContactForm(e, label) {
  e.preventDefault();
  const submitBtn = e.submitter || e.target.querySelector('button[type="submit"]');
  const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
  }
  try {
    const inputs = Array.from(e.target.querySelectorAll('input, select, textarea'))
      .map(el => el.value.trim())
      .filter(Boolean);
    const detectedEmail = inputs.find(val => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) || '';
    const saved = await logOrderOrLeadToSharedDB(label.toUpperCase(), `New ${label}`, inputs.join(' | '), {
      status: 'New Enquiry',
      customerEmail: detectedEmail
    });
    if (!saved) {
      showToast('Submission Failed', 'Could not save your request. Please check your connection and try again.');
      return;
    }
    sendWebsiteEmailNotification( // background: do not make the visitor wait
      `New ${label} — Triumphant Umoren Ltd`,
      {
        Enquiry_Type: label,
        Submitted_Details: inputs.join(' | ')
      },
      detectedEmail
    );
    showToast(label + ' Confirmed', 'Your request has been logged on our atelier portal.');
    e.target.reset();
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnHTML;
    }
  }
}

function prefillAcademyCourse(courseTitle) {
  const select = document.getElementById('academyTrackSelect');
  if (select) select.value = courseTitle;
  document.getElementById('academyWaitlistCard')?.scrollIntoView({ behavior: 'smooth' });
}

function toggleFaq(btn) {
  const item = btn.closest('.faq-item');
  if (item) item.classList.toggle('open');
}

async function handleAcademySignup(e) {
  e.preventDefault();
  const submitBtn = e.submitter || e.target.querySelector('button[type="submit"]');
  const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
  }
  try {
    const textInputs = e.target.querySelectorAll('input');
    const fullName = textInputs[0] ? textInputs[0].value.trim() : '';
    const contact = textInputs[1] ? textInputs[1].value.trim() : '';
    const course = document.getElementById('academyTrackSelect')?.value || '';
    const summary = `${fullName} | ${contact} | ${course}`;
    const saved = await logOrderOrLeadToSharedDB('ACADEMY ENROLMENT', 'Academy Enrolment Interest', summary, {
      status: 'Interest Registered',
      customerName: fullName,
      customerEmail: contact.includes('@') ? contact : '',
      customerPhone: contact.includes('@') ? '' : contact
    });
    if (!saved) {
      showToast('Registration Failed', 'Could not save your academy interest. Please try again.');
      return;
    }
    sendWebsiteEmailNotification( // background: do not make the visitor wait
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
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnHTML;
    }
  }
}

async function handleNewsletter(e) {
  e.preventDefault();
  const submitBtn = e.submitter || e.target.querySelector('button[type="submit"]');
  const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Subscribing...';
  }
  try {
    const name = document.getElementById('nlName')?.value.trim() || 'Subscriber';
    const email = document.getElementById('nlEmail')?.value.trim() || '';
    const interest = document.getElementById('nlInterest')?.value || 'General Updates';
    const saved = await logOrderOrLeadToSharedDB(
      'NEWSLETTER SUBSCRIBER',
      `${name} (${interest})`,
      `Name: ${name} | Email: ${email} | Interest: ${interest}`,
      {
        status: 'Subscribed',
        customerName: name,
        customerEmail: email
      }
    );
    if (!saved) {
      showToast('Subscription Failed', 'Could not save your subscription. Please try again.');
      return;
    }
    sendWebsiteEmailNotification( // background: do not make the visitor wait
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
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnHTML;
    }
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

window.addEventListener('storage', (e) => {
  if ((e.key === STOREFRONT_CACHE_KEY || e.key === DB_STORAGE_KEY) && e.newValue) {
    try {
      applyDatabasePayload(JSON.parse(e.newValue));
    } catch (_) {}
  }
});

if (syncChannel) {
  syncChannel.onmessage = (event) => {
    if (event.data && event.data.type === 'DB_UPDATED') {
      lastStorefrontStamp = '';
      syncFromSharedDatabase(true);
    }
  };
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncFromSharedDatabase();
});

window.addEventListener('DOMContentLoaded', () => {
  // Forget any "dark" choice saved by earlier versions of this site, then start in light mode.
  try { localStorage.removeItem(THEME_STORAGE_KEY); } catch (_) {}
  let savedTheme = '';
  try { savedTheme = sessionStorage.getItem(THEME_STORAGE_KEY) || ''; } catch (_) {}
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  renderHomeFeatured();
  renderCollection('all');
  renderGallery('All');
  renderBag();
  syncFromSharedDatabase(true);
  setInterval(() => {
    if (!document.hidden) syncFromSharedDatabase();
  }, 8000);
});