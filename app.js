/* ========================================
   Auntie Anne's Kitchen Tracker — Logic
   ======================================== */

// --- Product Data ---
const PRODUCTS = [
    { id: 'original', name: 'Original Pretzel', emoji: '🥨' },
    { id: 'cinnamon-sugar', name: 'Cinnamon Sugar', emoji: '🍬' },
    { id: 'almond', name: 'Almond Pretzel', emoji: '🌰' },
    { id: 'pepperoni', name: 'Pepperoni Pretzel', emoji: '🍕' },
    { id: 'nuggets', name: 'Pretzel Nuggets', emoji: '🧈' },
    { id: 'mini-dogs', name: 'Mini Dogs', emoji: '🌭' },
    { id: 'pretzel-dog', name: 'Pretzel Dog', emoji: '🌯' },
    { id: 'pretzel-sticks', name: 'Pretzel Sticks', emoji: '🥖' },
];

const STORAGE_KEY = 'auntieAnnesLog';

// --- State ---
let selectedProduct = null;
let quantity = 1;
let logEntries = [];

// --- DOM Refs ---
const productGrid = document.getElementById('product-grid');
const qtyDisplay = document.getElementById('qty-display');
const qtyMinus = document.getElementById('qty-minus');
const qtyPlus = document.getElementById('qty-plus');
const logBtn = document.getElementById('log-btn');
const logBody = document.getElementById('log-body');
const clearBtn = document.getElementById('clear-btn');
const emptyState = document.getElementById('empty-state');
const totalCount = document.getElementById('total-count');
const toast = document.getElementById('toast');
const downloadBtn = document.getElementById('download-csv-btn');
const emailBtn = document.getElementById('email-report-btn');

// --- Init ---
function init() {
    loadLog();
    renderProducts();
    renderLog();
    updateSummary();
    bindEvents();
}

// --- Render Products ---
function renderProducts() {
    productGrid.innerHTML = '';
    PRODUCTS.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.dataset.id = product.id;
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `Select ${product.name}`);
        card.innerHTML = `
            <span class="product-check">✓</span>
            <span class="product-emoji">${product.emoji}</span>
            <span class="product-name">${product.name}</span>
        `;
        card.addEventListener('click', () => selectProduct(product.id));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectProduct(product.id);
            }
        });
        productGrid.appendChild(card);
    });
}

// --- Select Product ---
function selectProduct(id) {
    selectedProduct = id;
    // Update visual selection
    document.querySelectorAll('.product-card').forEach(card => {
        card.classList.toggle('selected', card.dataset.id === id);
    });
    logBtn.disabled = false;
}

// --- Quantity Controls ---
function setQuantity(newQty) {
    quantity = Math.max(1, Math.min(99, newQty));
    qtyDisplay.textContent = quantity;
    // Pulse animation
    qtyDisplay.style.transform = 'scale(1.2)';
    setTimeout(() => { qtyDisplay.style.transform = 'scale(1)'; }, 120);
}

// --- Log Production ---
let justLogged = false;
function logProduction() {
    if (!selectedProduct) return;

    const product = PRODUCTS.find(p => p.id === selectedProduct);
    const entry = {
        id: Date.now(),
        item: product.name,
        emoji: product.emoji,
        quantity: quantity,
        timestamp: new Date().toISOString(),
    };

    logEntries.unshift(entry);
    justLogged = true;
    saveLog();
    renderLog();
    updateSummary();
    showToast(`✅ Logged ${quantity}× ${product.name}`);

    // Reset
    quantity = 1;
    qtyDisplay.textContent = 1;
}

// --- Delete Entry ---
function deleteEntry(id) {
    const idx = logEntries.findIndex(e => e.id === id);
    if (idx === -1) return;
    const entry = logEntries[idx];
    logEntries.splice(idx, 1);
    saveLog();
    renderLog();
    updateSummary();
    showToast(`🗑️ Removed ${entry.item}`);
}

// --- Update Entry Quantity ---
function updateEntryQty(id, delta) {
    const entry = logEntries.find(e => e.id === id);
    if (!entry) return;
    const newQty = entry.quantity + delta;
    if (newQty < 1) {
        deleteEntry(id);
        return;
    }
    entry.quantity = Math.min(99, newQty);
    saveLog();
    renderLog();
    updateSummary();
}

// --- Render Log ---
function renderLog() {
    const todayEntries = getTodayEntries();

    if (todayEntries.length === 0) {
        logBody.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    logBody.innerHTML = '';

    todayEntries.forEach((entry, idx) => {
        const tr = document.createElement('tr');
        if (idx === 0 && justLogged) tr.classList.add('log-row-enter');

        const time = new Date(entry.timestamp);
        const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        tr.innerHTML = `
            <td><span class="log-time">${timeStr}</span></td>
            <td>
                <span class="log-item-cell">
                    <span class="log-item-emoji">${entry.emoji}</span>
                    ${entry.item}
                </span>
            </td>
            <td>
                <span class="row-qty-control">
                    <button class="row-qty-btn" data-id="${entry.id}" data-action="dec" aria-label="Decrease">−</button>
                    <span class="row-qty-value">${entry.quantity}</span>
                    <button class="row-qty-btn" data-id="${entry.id}" data-action="inc" aria-label="Increase">+</button>
                </span>
            </td>
            <td>
                <button class="row-delete-btn" data-id="${entry.id}" aria-label="Delete entry" title="Delete">🗑️</button>
            </td>
        `;
        logBody.appendChild(tr);
    });
    justLogged = false;
}

// --- Today's Entries ---
function getTodayEntries() {
    const today = new Date().toDateString();
    return logEntries.filter(e => new Date(e.timestamp).toDateString() === today);
}

// --- Summary ---
function updateSummary() {
    const todayEntries = getTodayEntries();
    const total = todayEntries.reduce((sum, e) => sum + e.quantity, 0);
    totalCount.textContent = total;
}

// --- Persistence ---
function saveLog() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(logEntries));
    } catch (e) {
        console.warn('Failed to save log:', e);
    }
}

function loadLog() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (data) {
            logEntries = JSON.parse(data);
        }
    } catch (e) {
        console.warn('Failed to load log:', e);
        logEntries = [];
    }
}

// --- Clear Log ---
function clearLog() {
    if (!confirm('Clear all production entries? This cannot be undone.')) return;
    logEntries = [];
    saveLog();
    renderLog();
    updateSummary();
    showToast('🗑️ Log cleared');
}

// --- Toast ---
let toastTimer;
function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2200);
}

// --- Export: Download CSV ---
function downloadCSV() {
    const todayEntries = getTodayEntries();
    if (todayEntries.length === 0) {
        showToast('⚠️ No entries to export');
        return;
    }

    const today = new Date();
    const dateStr = today.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '-');

    let csv = 'Time,Item,Quantity\n';
    todayEntries.forEach(entry => {
        const time = new Date(entry.timestamp);
        const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        csv += `"${timeStr}","${entry.item}",${entry.quantity}\n`;
    });

    // Add summary row
    const totalQty = todayEntries.reduce((sum, e) => sum + e.quantity, 0);
    csv += `\n"TOTAL","",${totalQty}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AuntieAnnes_Production_${dateStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('📥 CSV downloaded');
}

// --- Export: Email Report ---
function emailReport() {
    const todayEntries = getTodayEntries();
    if (todayEntries.length === 0) {
        showToast('⚠️ No entries to email');
        return;
    }

    const today = new Date();
    const dateStr = today.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    // Build item summary (grouped totals)
    const itemTotals = {};
    todayEntries.forEach(entry => {
        itemTotals[entry.item] = (itemTotals[entry.item] || 0) + entry.quantity;
    });

    const totalQty = todayEntries.reduce((sum, e) => sum + e.quantity, 0);

    let body = `Auntie Anne's Kitchen — Production Report\n`;
    body += `Date: ${dateStr}\n`;
    body += `────────────────────────────\n\n`;
    body += `ITEM SUMMARY:\n`;
    Object.entries(itemTotals).forEach(([item, qty]) => {
        body += `  • ${item}: ${qty}\n`;
    });
    body += `\nTOTAL ITEMS PRODUCED: ${totalQty}\n`;
    body += `────────────────────────────\n\n`;
    body += `DETAILED LOG:\n`;
    todayEntries.forEach(entry => {
        const time = new Date(entry.timestamp);
        const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        body += `  ${timeStr}  ${entry.item} ×${entry.quantity}\n`;
    });

    const subject = encodeURIComponent(`Auntie Anne's Production Report — ${dateStr}`);
    const encodedBody = encodeURIComponent(body);
    window.location.href = `mailto:?subject=${subject}&body=${encodedBody}`;
    showToast('📧 Opening email client');
}

// --- Bind Events ---
function bindEvents() {
    qtyMinus.addEventListener('click', () => setQuantity(quantity - 1));
    qtyPlus.addEventListener('click', () => setQuantity(quantity + 1));
    logBtn.addEventListener('click', logProduction);
    clearBtn.addEventListener('click', clearLog);
    downloadBtn.addEventListener('click', downloadCSV);
    emailBtn.addEventListener('click', emailReport);

    // Delegate click events for row-level controls
    logBody.addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.row-delete-btn');
        if (deleteBtn) {
            deleteEntry(Number(deleteBtn.dataset.id));
            return;
        }
        const qtyBtn = e.target.closest('.row-qty-btn');
        if (qtyBtn) {
            const id = Number(qtyBtn.dataset.id);
            const delta = qtyBtn.dataset.action === 'inc' ? 1 : -1;
            updateEntryQty(id, delta);
        }
    });
}

// --- Start ---
document.addEventListener('DOMContentLoaded', init);
