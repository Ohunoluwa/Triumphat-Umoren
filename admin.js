/* ==========================================================================
   TRIUMPHANT UMOREN LTD — LIVE CLOUD ADMIN ENGINE (admin.js)
   Connected to Supabase PostgreSQL + Receipt Inspection + WhatsApp Confirmation
   ========================================================================== */

// 1. SUPABASE CLOUD CREDENTIALS

const SUPABASE_URL = 'https://dvdjxyampgfkbbbryhdb.supabase.co'; 
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2ZGp4eWFtcGdma2JiYnJ5aGRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NDgwMjIsImV4cCI6MjExMDIyNDAyMn0.aXio7ZJRvkJqPX6Gm8iwxEY_-foiZG4EGU11RpuCgu0'; 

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
  if (SUPABASE_ANON_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  return headers;
}

// Default Seed Data
const DEFAULT_SEED_DB = {
  bankDetails: {
    bankName: 'Zenith Bank PLC',
    accountName: 'Triumphant Umoren Ltd',
    accountNumber: '1029384756'
  },
  catalogProducts: [
    {
      id: 'TU-PS-01',
      name: 'The Sovereign Wide-Leg Pants Set',
      category: 'pants-sets',
      price: 95000,
      availability: 'In Stock — Ready to Ship',
      colors: ['Ivory Bone', 'Terracotta Rust', 'Obsidian Noir', 'Emerald'],
      sizes: ['UK 6', 'UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'UK 18', 'UK 20', 'Custom Fit'],
      img: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85',
      slot: '[PANTS-SET PLACEHOLDER 01]',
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
      img: 'https://images.unsplash.com/photo-1589156280159-27698a70f29e?auto=format&fit=crop&w=900&q=85',
      slot: '[PANTS-SET PLACEHOLDER 02]',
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
      img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85',
      slot: '[PANTS-SET PLACEHOLDER 03]',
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
      img: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85',
      slot: '[PANTS-SET PLACEHOLDER 04]',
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
      img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=900&q=85',
      slot: '[PANTS-SET PLACEHOLDER 05]',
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
      img: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=85',
      slot: '[PANTS-SET PLACEHOLDER 06]',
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
      img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85',
      slot: '[FUTURE RTW SLOT 01]',
      details: 'Pre-built Ready-to-Wear expansion card demonstrating how future seasonal dresses and separates slot in.'
    }
  ],
  galleryItems: [
    { id: 'GAL-01', category: 'Pants Sets', title: 'Sovereign Wide-Leg Lookbook', slot: '[GALLERY: PANTS SETS]', img: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=700&q=80' },
    { id: 'GAL-02', category: 'Corporate Wear', title: 'Executive Boardroom Pants Suit', slot: '[GALLERY: CORPORATE]', img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=700&q=80' },
    { id: 'GAL-03', category: 'Bespoke', title: 'Custom Reception & Gala Couture', slot: '[GALLERY: BESPOKE]', img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80' },
    { id: 'GAL-04', category: 'Behind the Scenes', title: 'Atelier Pattern Drafting & Cutting', slot: '[GALLERY: BTS]', img: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=700&q=80' },
    { id: 'GAL-05', category: 'Fashion Academy/Training', title: 'Practical Trouser Drafting Cohort', slot: '[GALLERY: ACADEMY]', img: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80' },
    { id: 'GAL-06', category: 'Events', title: 'Private Client Showcase & Trunk Show', slot: '[GALLERY: EVENTS]', img: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=700&q=80' },
    { id: 'GAL-07', category: 'Brand/Team', title: 'Triumphant Umoren Atelier Leadership', slot: '[GALLERY: BRAND/TEAM]', img: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=700&q=80' },
    { id: 'GAL-08', category: 'Pants Sets', title: 'Architect Belted Palazzo Co-ord', slot: '[GALLERY: PANTS SETS 02]', img: 'https://images.unsplash.com/photo-1589156280159-27698a70f29e?auto=format&fit=crop&w=700&q=80' }
  ],
  ordersAndLeads: []
};

let liveDB = JSON.parse(JSON.stringify(DEFAULT_SEED_DB));
let pendingProductDataUrl = '';
let pendingGalleryDataUrl = '';
let currentAdminFilter = 'all';

// 2. FETCH FROM LIVE CLOUD DATABASE
async function loadFromCloudDB() {
  const statusEl = document.getElementById('dbSyncIndicator');

  if (!isCloudConfigured()) {
    if (statusEl) {
      statusEl.style.color = 'var(--accent-terracotta)';
      statusEl.innerHTML = '&#9679; LOCAL STORAGE MODE (PASTE SUPABASE KEY IN admin.js)';
    }
    const localRaw = localStorage.getItem(DB_STORAGE_KEY);
    if (localRaw) {
      liveDB = JSON.parse(localRaw);
    } else {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(liveDB));
    }
    refreshAdminUI();
    return;
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/tu_store_state?id=eq.1&select=payload`, {
      headers: getSupabaseHeaders()
    });

    if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
    const rows = await res.json();

    if (rows.length > 0 && rows[0].payload) {
      liveDB = {
        bankDetails: rows[0].payload.bankDetails || DEFAULT_SEED_DB.bankDetails,
        catalogProducts: Array.isArray(rows[0].payload.catalogProducts) ? rows[0].payload.catalogProducts : DEFAULT_SEED_DB.catalogProducts,
        galleryItems: Array.isArray(rows[0].payload.galleryItems) ? rows[0].payload.galleryItems : DEFAULT_SEED_DB.galleryItems,
        ordersAndLeads: Array.isArray(rows[0].payload.ordersAndLeads) ? rows[0].payload.ordersAndLeads : []
      };
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(liveDB));
    } else {
      await saveSharedDB(liveDB, 'Initial Cloud Seed');
    }

    if (statusEl) {
      statusEl.style.color = 'var(--emerald)';
      statusEl.innerHTML = '&#9679; LIVE CLOUD DATABASE CONNECTED (SUPABASE POSTGRESQL)';
    }
    refreshAdminUI();
  } catch (err) {
    console.error('Cloud DB fetch error:', err);
    if (statusEl) {
      statusEl.style.color = 'var(--accent-terracotta)';
      statusEl.innerHTML = '&#9679; CLOUD CONNECTION ERROR — USING LOCAL CACHE';
    }
    const cached = localStorage.getItem(DB_STORAGE_KEY);
    if (cached) liveDB = JSON.parse(cached);
    refreshAdminUI();
  }
}

// 3. SAVE TO LIVE CLOUD DATABASE + LOCAL CACHE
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
      console.error('Failed to push to Supabase:', err);
      showToast('Cloud Sync Warning', 'Saved locally, but could not reach Supabase.');
    }
  }

  refreshAdminUI();
}

// 4. IMAGE COMPRESSION FOR DEVICE PHOTO UPLOADS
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
  if (url && url.trim().startsWith('http')) {
    img.src = url.trim();
    wrap.style.display = 'flex';
  } else if (!pendingProductDataUrl) {
    wrap.style.display = 'none';
  }
}

async function previewGalleryImage(input) {
  if (input.files && input.files[0]) {
    pendingGalleryDataUrl = await compressImageFile(input.files[0]);
    showToast('Gallery Photo Ready', 'Device photo compressed for cloud upload.');
  }
}

// 5. PUBLISH NEW PRODUCT TO LIVE DATABASE
async function handleAddCMSProduct(e) {
  e.preventDefault();
  const name = document.getElementById('cmsName').value.trim();
  const price = Number(document.getElementById('cmsPrice').value);
  const category = document.getElementById('cmsCat').value;
  const availability = document.getElementById('cmsAvail').value;
  const colorsRaw = document.getElementById('cmsColors').value;
  const sizesRaw = document.getElementById('cmsSizes').value;
  const urlInput = document.getElementById('cmsImageUrl').value.trim();
  const details = document.getElementById('cmsDetails').value.trim();

  const colors = colorsRaw ? colorsRaw.split(',').map(c => c.trim()).filter(Boolean) : ['Ivory Bone', 'Obsidian Noir'];
  const sizes = sizesRaw ? sizesRaw.split(',').map(s => s.trim()).filter(Boolean) : ['UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16', 'Custom Fit'];
  const img = pendingProductDataUrl || urlInput || 'https://images.unsplash.com/photo-1589156280159-27698a70f29e?auto=format&fit=crop&w=900&q=85';

  const newProduct = {
    id: 'TU-' + (category === 'rtw' ? 'RTW' : 'PS') + '-' + Math.floor(100 + Math.random() * 900),
    name,
    category,
    price,
    availability,
    colors,
    sizes,
    img,
    slot: category === 'rtw' ? '[LIVE RTW DROP]' : '[LIVE PANTS-SET]',
    details
  };

  liveDB.catalogProducts.unshift(newProduct);
  await saveSharedDB(liveDB, `Published ${name}`);

  e.target.reset();
  pendingProductDataUrl = '';
  document.getElementById('cmsImagePreviewWrap').style.display = 'none';
  showToast('Published to Live Database', `${name} is now live across all devices!`);
}

// 6. UPDATE CORPORATE BANK TRANSFER ACCOUNT
async function handleUpdateBank(e) {
  e.preventDefault();
  liveDB.bankDetails = {
    bankName: document.getElementById('cmsBankInput').value.trim(),
    accountNumber: document.getElementById('cmsAcctInput').value.trim(),
    accountName: document.getElementById('cmsAcctHolderInput').value.trim()
  };
  await saveSharedDB(liveDB, 'Updated Bank Account');
  showToast('Bank Details Saved Live', 'Storefront checkout bank details updated in cloud DB.');
}

// 7. UPLOAD NEW GALLERY PHOTO
async function handleAddGalleryItem(e) {
  e.preventDefault();
  const title = document.getElementById('galTitle').value.trim();
  const category = document.getElementById('galCategory').value;
  const urlInput = document.getElementById('galImageUrl').value.trim();
  const img = pendingGalleryDataUrl || urlInput || 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=700&q=80';

  liveDB.galleryItems.unshift({
    id: 'GAL-' + Date.now(),
    category,
    title,
    slot: `[GALLERY: ${category.toUpperCase()}]`,
    img
  });

  await saveSharedDB(liveDB, `Added Gallery Photo: ${title}`);
  e.target.reset();
  pendingGalleryDataUrl = '';
  showToast('Gallery Updated Live', `${title} added to ${category}.`);
}

// 8. CYCLE STOCK STATUS OR DELETE PRODUCT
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
  showToast('Status Updated Live', `${item.name} is now "${item.availability}".`);
}

async function deleteProduct(id) {
  const target = liveDB.catalogProducts.find(p => p.id === id);
  liveDB.catalogProducts = liveDB.catalogProducts.filter(p => p.id !== id);
  await saveSharedDB(liveDB, 'Deleted Product');
  showToast('Deleted from Cloud DB', `${target ? target.name : id} removed.`);
}

// 9. RENDER ADMIN CATALOG & RECEIPT-ENABLED ORDERS
function renderAdminCatalog(filter = currentAdminFilter) {
  currentAdminFilter = filter;
  document.querySelectorAll('[data-admin-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-admin-filter') === filter);
  });

  const list = filter === 'all'
    ? liveDB.catalogProducts
    : liveDB.catalogProducts.filter(p => p.category === filter);

  const grid = document.getElementById('adminCatalogGrid');
  grid.innerHTML = list.map(p => `
    <article class="product-card">
      <div>
        <div class="product-media">
          <img src="${p.img}" alt="${p.name}" />
          <span class="slot-tag">${p.id} &bull; ${p.availability}</span>
        </div>
        <div class="product-body">
          <span class="eyebrow">${p.category === 'rtw' ? 'READY-TO-WEAR' : 'SIGNATURE PANTS SET'}</span>
          <h3 class="heading-md">${p.name}</h3>
          <p style="font-family:var(--font-mono); font-weight:700; color:var(--accent-terracotta);">₦${Number(p.price).toLocaleString('en-NG')}</p>
          <p class="body-sm">${p.details}</p>
        </div>
      </div>
      <div style="padding:0 1.4rem 1.4rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
        <button type="button" class="btn btn-outline" style="flex:1; padding:0.65rem 0.8rem; font-size:0.62rem;" onclick="toggleProductStock('${p.id}')">
          Cycle Status
        </button>
        <button type="button" class="btn btn-terracotta" style="padding:0.65rem 0.9rem; font-size:0.62rem;" onclick="deleteProduct('${p.id}')">
          Delete
        </button>
      </div>
    </article>
  `).join('');
}

function renderAdminOrders() {
  const container = document.getElementById('adminOrdersList');
  if (!liveDB.ordersAndLeads || liveDB.ordersAndLeads.length === 0) {
    container.innerHTML = `
      <div class="arch-card" style="grid-column: 1 / -1; text-align:center; padding:2.5rem;">
        <span class="eyebrow-muted">NO ORDERS OR RECEIPTS LOGGED YET</span>
        <p class="body-sm" style="margin-top:0.5rem;">When a customer submits a Bank-Transfer order + receipt on <code>index.html</code>, it appears here automatically.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = liveDB.ordersAndLeads.map((entry, idx) => {
    const isVerified = entry.status === 'Paid & Verified';
    const statusBadge = isVerified
      ? `<span class="filter-pill" style="background:var(--emerald); color:#fff; border-color:var(--emerald); padding:0.25rem 0.7rem; font-size:0.6rem;">&#10003; PAID &amp; VERIFIED</span>`
      : `<span class="filter-pill" style="background:var(--accent-blush); color:var(--accent-terracotta); border-color:var(--accent-terracotta); padding:0.25rem 0.7rem; font-size:0.6rem;">&#9679; ${entry.status || 'PENDING VERIFICATION'}</span>`;

    return `
      <div class="arch-card" style="background-color:var(--bg-paper);">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
            <span class="eyebrow">${entry.type}</span>
            ${statusBadge}
          </div>
          <p class="eyebrow-muted" style="margin-top:0.35rem; font-size:0.62rem;">Logged: ${entry.timestamp}</p>
          <h3 class="heading-md" style="margin-top:0.4rem;">${entry.title}</h3>
          <p class="body-sm" style="margin-top:0.5rem; white-space:pre-line;">${entry.summary}</p>

          ${entry.receiptImg ? `
            <div style="margin-top:1rem; padding:0.85rem; background:var(--bg-ivory); border:1px solid var(--hairline-strong); border-radius:var(--radius-sm); display:flex; align-items:center; justify-content:space-between; gap:1rem;">
              <div style="display:flex; align-items:center; gap:0.85rem;">
                <img
                  src="${entry.receiptImg}"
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
              Confirm to Customer on WhatsApp &nearr;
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
    modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('open'); };
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal-card" style="max-width:540px; padding:1.5rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:1rem; border-bottom:1px solid var(--hairline);">
        <div>
          <span class="eyebrow">UPLOADED PAYMENT RECEIPT</span>
          <h3 class="heading-md">${item.title}</h3>
        </div>
        <button type="button" class="filter-pill" onclick="document.getElementById('adminReceiptLightbox').classList.remove('open')">Close &times;</button>
      </div>
      <div style="margin-top:1rem; max-height:70vh; overflow-y:auto; text-align:center; background:var(--bg-surface); padding:0.75rem; border-radius:var(--radius-sm);">
        <img src="${item.receiptImg}" alt="Full Bank Receipt" style="max-width:100%; height:auto; margin:0 auto; border-radius:8px;" />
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
  document.getElementById('statBankAcct').textContent = liveDB.bankDetails.accountNumber;
  document.getElementById('statBankName').textContent = `${liveDB.bankDetails.bankName} (${liveDB.bankDetails.accountName})`;
  document.getElementById('statTotalOrders').textContent = liveDB.ordersAndLeads.length;
  document.getElementById('navOrderCount').textContent = liveDB.ordersAndLeads.length;

  document.getElementById('cmsBankInput').value = liveDB.bankDetails.bankName;
  document.getElementById('cmsAcctInput').value = liveDB.bankDetails.accountNumber;
  document.getElementById('cmsAcctHolderInput').value = liveDB.bankDetails.accountName;

  renderAdminCatalog(currentAdminFilter);
  renderAdminOrders();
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
  liveDB = JSON.parse(JSON.stringify(DEFAULT_SEED_DB));
  await saveSharedDB(liveDB, 'Reset Database to Defaults');
  showToast('Database Reset', 'Restored default 7 catalog pieces and 8 gallery items.');
}

function scrollToAdminSection(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function toggleAdminTheme() {
  const root = document.documentElement;
  if (root.getAttribute('data-theme') === 'dark') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', 'dark');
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

window.addEventListener('DOMContentLoaded', () => {
  loadFromCloudDB();
  setInterval(loadFromCloudDB, 10000);
});