import { auth, db } from "./firebase-config.js";
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    orderBy,
    limit,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

// ===== ELEMENTS =====
const loginScreen   = document.getElementById('loginScreen');
const dashboard     = document.getElementById('dashboard');
const loginForm     = document.getElementById('loginForm');
const loginError    = document.getElementById('loginError');
const adminUser     = document.getElementById('adminUser');
const logoutBtn     = document.getElementById('logoutBtn');
const addBtn        = document.getElementById('addBtn');
const phonesList    = document.getElementById('phonesList');
const emptyState    = document.getElementById('emptyState');
const phoneCount    = document.getElementById('phoneCount');
const phoneModal    = document.getElementById('phoneModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelBtn     = document.getElementById('cancelBtn');
const phoneForm     = document.getElementById('phoneForm');
const modalTitle    = document.getElementById('modalTitle');
const saveBtn       = document.getElementById('saveBtn');
const toast         = document.getElementById('toast');

// New tab elements
const salesList     = document.getElementById('salesList');
const salesEmpty    = document.getElementById('salesEmpty');
const salesCount    = document.getElementById('salesCount');
const leadsList     = document.getElementById('leadsList');
const leadsEmpty    = document.getElementById('leadsEmpty');
const leadsCount    = document.getElementById('leadsCount');
const visitsList    = document.getElementById('visitsList');
const visitsEmpty   = document.getElementById('visitsEmpty');
const visitsCount   = document.getElementById('visitsCount');
const visitsSummary = document.getElementById('visitsSummary');

// Stats
const statVisitsToday = document.getElementById('statVisitsToday');
const statVisitsTotal = document.getElementById('statVisitsTotal');
const statLeadsNew    = document.getElementById('statLeadsNew');
const statLeadsTotal  = document.getElementById('statLeadsTotal');
const statSalesToday  = document.getElementById('statSalesToday');
const statSalesTotal  = document.getElementById('statSalesTotal');
const statPhonesCount = document.getElementById('statPhonesCount');
const statPhonesActive= document.getElementById('statPhonesActive');
const tabSalesBadge   = document.getElementById('tabSalesBadge');
const tabLeadsBadge   = document.getElementById('tabLeadsBadge');

const phonesRef = collection(db, 'phones');
const salesRef  = collection(db, 'sales');
const leadsRef  = collection(db, 'leads');
const visitsRef = collection(db, 'visits');

let editingId = null;
let currentPhones = [];
let currentSales = [];
let currentLeads = [];
let currentVisits = [];

// ===== AUTH =====
onAuthStateChanged(auth, (user) => {
    if (user) {
        loginScreen.style.display = 'none';
        dashboard.style.display = 'flex';
        adminUser.textContent = user.email;
        startListeners();
    } else {
        loginScreen.style.display = 'flex';
        dashboard.style.display = 'none';
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
        loginError.textContent = traduzirErro(err.code);
    }
});

logoutBtn.addEventListener('click', () => signOut(auth));

function traduzirErro(code) {
    const map = {
        'auth/invalid-email': 'E-mail inválido.',
        'auth/user-not-found': 'Usuário não encontrado.',
        'auth/wrong-password': 'Senha incorreta.',
        'auth/invalid-credential': 'E-mail ou senha incorretos.',
        'auth/too-many-requests': 'Muitas tentativas. Tente novamente em alguns minutos.',
        'auth/network-request-failed': 'Sem conexão com a internet.'
    };
    return map[code] || 'Erro ao fazer login. Verifique suas credenciais.';
}

// ===== TABS =====
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-panel').forEach(p => {
            p.classList.toggle('active', p.dataset.panel === target);
        });
    });
});

// ===== LISTENERS =====
function startListeners() {
    listenPhones();
    listenSales();
    listenLeads();
    listenVisits();
}

// ===== PHONES =====
function listenPhones() {
    const q = query(phonesRef, orderBy('createdAt', 'desc'));
    onSnapshot(q, (snap) => {
        currentPhones = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderPhones();
        updateStats();
    }, (err) => {
        showToast('Erro ao carregar celulares: ' + err.message, 'error');
    });
}

function renderPhones() {
    phonesList.querySelectorAll('.phone-card').forEach(el => el.remove());

    if (currentPhones.length === 0) {
        emptyState.style.display = 'block';
        phoneCount.textContent = 'Nenhum celular cadastrado';
        return;
    }

    emptyState.style.display = 'none';
    phoneCount.textContent = `${currentPhones.length} celular${currentPhones.length > 1 ? 'es' : ''} cadastrado${currentPhones.length > 1 ? 's' : ''}`;

    currentPhones.forEach(p => {
        const card = document.createElement('div');
        card.className = 'phone-card' + (p.active === false ? ' inactive' : '');
        card.innerHTML = `
            <div class="phone-card-head">
                <div class="phone-card-info">
                    ${p.badge ? `<span class="phone-card-badge">${escapeHtml(p.badge)}</span>` : ''}
                    <div class="phone-card-brand">${escapeHtml(p.brand || '')}</div>
                    <h3 class="phone-card-name">${escapeHtml(p.name || '')}</h3>
                </div>
                <div class="phone-card-icon"><svg class="icon"><use href="#i-phone"/></svg></div>
            </div>
            <div class="phone-card-price">
                ${p.oldPrice ? `<span class="phone-card-old">${formatPrice(p.oldPrice)}</span>` : ''}
                <span class="phone-card-current">${formatPrice(p.price)}</span>
            </div>
            ${p.checkoutLink ? `
                <div class="phone-card-link">
                    <strong>Link de checkout</strong>
                    ${escapeHtml(p.checkoutLink)}
                </div>
            ` : ''}
            <div class="phone-card-actions">
                <button class="btn btn-ghost" data-action="edit" data-id="${p.id}">
                    <svg class="icon icon-sm"><use href="#i-edit"/></svg> Editar
                </button>
                <button class="btn btn-ghost" data-action="toggle" data-id="${p.id}">
                    <svg class="icon icon-sm"><use href="#${p.active === false ? 'i-eye' : 'i-eye-off'}"/></svg>
                    ${p.active === false ? 'Ativar' : 'Ocultar'}
                </button>
                <button class="btn btn-danger" data-action="delete" data-id="${p.id}">
                    <svg class="icon icon-sm"><use href="#i-trash"/></svg> Excluir
                </button>
            </div>
        `;
        phonesList.appendChild(card);
    });
}

phonesList.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    const phone = currentPhones.find(p => p.id === id);
    if (!phone) return;

    if (action === 'edit') {
        openModal(phone);
    } else if (action === 'toggle') {
        try {
            await updateDoc(doc(db, 'phones', id), { active: phone.active === false });
            showToast('Status atualizado!', 'success');
        } catch (err) {
            showToast('Erro ao atualizar: ' + err.message, 'error');
        }
    } else if (action === 'delete') {
        if (!confirm(`Tem certeza que deseja excluir "${phone.name}"?`)) return;
        try {
            await deleteDoc(doc(db, 'phones', id));
            showToast('Celular excluído!', 'success');
        } catch (err) {
            showToast('Erro ao excluir: ' + err.message, 'error');
        }
    }
});

// ===== MODAL =====
addBtn.addEventListener('click', () => openModal());
closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);
phoneModal.addEventListener('click', (e) => { if (e.target === phoneModal) closeModal(); });

function openModal(phone = null) {
    editingId = phone?.id || null;
    modalTitle.textContent = phone ? 'Editar Celular' : 'Cadastrar Celular';
    saveBtn.textContent = phone ? 'Salvar Alterações' : 'Salvar Celular';

    phoneForm.reset();
    if (phone) {
        document.getElementById('phoneId').value     = phone.id;
        document.getElementById('fBrand').value      = phone.brand || '';
        document.getElementById('fName').value       = phone.name || '';
        document.getElementById('fPrice').value      = phone.price || '';
        document.getElementById('fOldPrice').value   = phone.oldPrice || '';
        document.getElementById('fBadge').value      = phone.badge || '';
        document.getElementById('fStorage').value    = phone.storage || '';
        document.getElementById('fRam').value        = phone.ram || '';
        document.getElementById('fScreen').value     = phone.screen || '';
        document.getElementById('fCamera').value     = phone.camera || '';
        document.getElementById('fBattery').value    = phone.battery || '';
        document.getElementById('fChip').value       = phone.chip || '';
        document.getElementById('fColor').value      = phone.color || '';
        document.getElementById('fDesc').value       = phone.desc || '';
        document.getElementById('fCheckout').value   = phone.checkoutLink || '';
        document.getElementById('fActive').checked   = phone.active !== false;
    } else {
        document.getElementById('fActive').checked = true;
    }

    phoneModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    phoneModal.classList.remove('active');
    document.body.style.overflow = '';
    editingId = null;
}

// ===== SALVAR =====
phoneForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveBtn.disabled = true;

    const data = {
        brand:        document.getElementById('fBrand').value.trim(),
        name:         document.getElementById('fName').value.trim(),
        price:        parseFloat(document.getElementById('fPrice').value) || 0,
        oldPrice:     parseFloat(document.getElementById('fOldPrice').value) || 0,
        badge:        document.getElementById('fBadge').value.trim(),
        storage:      document.getElementById('fStorage').value.trim(),
        ram:          document.getElementById('fRam').value.trim(),
        screen:       document.getElementById('fScreen').value.trim(),
        camera:       document.getElementById('fCamera').value.trim(),
        battery:      document.getElementById('fBattery').value.trim(),
        chip:         document.getElementById('fChip').value.trim(),
        color:        document.getElementById('fColor').value.trim(),
        desc:         document.getElementById('fDesc').value.trim(),
        checkoutLink: document.getElementById('fCheckout').value.trim(),
        active:       document.getElementById('fActive').checked
    };

    try {
        if (editingId) {
            await updateDoc(doc(db, 'phones', editingId), data);
            showToast('Celular atualizado!', 'success');
        } else {
            await addDoc(phonesRef, { ...data, createdAt: serverTimestamp() });
            showToast('Celular cadastrado!', 'success');
        }
        closeModal();
    } catch (err) {
        showToast('Erro ao salvar: ' + err.message, 'error');
    } finally {
        saveBtn.disabled = false;
    }
});

// ===== SALES =====
function listenSales() {
    const q = query(salesRef, orderBy('createdAt', 'desc'), limit(200));
    onSnapshot(q, (snap) => {
        const before = currentSales.length;
        currentSales = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderSales();
        updateStats();
        // Toca um som leve quando chegar nova venda
        if (before > 0 && currentSales.length > before) {
            const newSale = currentSales[0];
            showToast(`💰 Nova venda: ${newSale.productName || 'pedido'}`, 'success');
        }
    }, (err) => console.warn('Sales:', err.message));
}

function renderSales() {
    salesList.querySelectorAll('.data-card').forEach(el => el.remove());

    if (currentSales.length === 0) {
        salesEmpty.style.display = 'flex';
        salesCount.textContent = 'Nenhuma venda registrada';
        tabSalesBadge.textContent = '';
        tabSalesBadge.style.display = 'none';
        return;
    }

    const pending = currentSales.filter(s => s.status === 'pending').length;
    salesEmpty.style.display = 'none';
    salesCount.textContent = `${currentSales.length} venda${currentSales.length > 1 ? 's' : ''} • ${pending} aguardando`;

    if (pending > 0) {
        tabSalesBadge.textContent = pending;
        tabSalesBadge.style.display = 'inline-flex';
    } else {
        tabSalesBadge.style.display = 'none';
    }

    currentSales.forEach(s => {
        const card = document.createElement('div');
        card.className = 'data-card sale-card status-' + (s.status || 'pending');

        const isFullCheckout = s.type === 'checkout_form';
        const customer = s.customer || {};
        const addr = customer.address || {};

        card.innerHTML = `
            <div class="data-card-head">
                <div class="data-card-meta">
                    <span class="data-card-badge ${isFullCheckout ? 'badge-full' : 'badge-link'}">
                        ${isFullCheckout ? 'Pedido WhatsApp' : 'Checkout Externo'}
                    </span>
                    <span class="data-card-time">${formatDate(s.createdAt)}</span>
                </div>
                <span class="data-card-status status-${s.status || 'pending'}">
                    ${statusLabel(s.status)}
                </span>
            </div>

            <div class="sale-product">
                <div class="sale-product-icon"><svg class="icon"><use href="#i-phone"/></svg></div>
                <div class="sale-product-info">
                    <strong>${escapeHtml(s.productName || '—')}</strong>
                    <span>${escapeHtml(s.productBrand || '')} ${s.productSpecs ? '· ' + escapeHtml(s.productSpecs) : ''}</span>
                </div>
                <span class="sale-product-price">${s.total || formatPrice(s.productPrice)}</span>
            </div>

            ${isFullCheckout ? `
                <div class="sale-customer">
                    <div class="sale-row">
                        <span class="sale-label">Cliente</span>
                        <span class="sale-value">${escapeHtml(customer.name || '—')}</span>
                    </div>
                    <div class="sale-row">
                        <span class="sale-label">CPF</span>
                        <span class="sale-value">${escapeHtml(customer.cpf || '—')}</span>
                    </div>
                    <div class="sale-row">
                        <span class="sale-label">Telefone</span>
                        <span class="sale-value">
                            ${escapeHtml(customer.phone || '—')}
                            ${customer.phone ? `<a href="https://wa.me/55${onlyDigits(customer.phone)}" target="_blank" class="sale-wpp">Abrir WhatsApp</a>` : ''}
                        </span>
                    </div>
                    ${customer.email ? `
                    <div class="sale-row">
                        <span class="sale-label">E-mail</span>
                        <span class="sale-value">${escapeHtml(customer.email)}</span>
                    </div>` : ''}
                    <div class="sale-row">
                        <span class="sale-label">Endereço</span>
                        <span class="sale-value">${escapeHtml(addr.street || '—')}<br>${escapeHtml(addr.city || '')} · CEP ${escapeHtml(addr.cep || '—')}</span>
                    </div>
                    <div class="sale-row">
                        <span class="sale-label">Pagamento</span>
                        <span class="sale-value">${escapeHtml(s.payment || '—')}</span>
                    </div>
                </div>
            ` : `
                <div class="sale-customer-mini">
                    <span class="sale-label">Link clicado</span>
                    <a href="${escapeHtml(s.checkoutLink || '#')}" target="_blank" class="sale-link-text">${escapeHtml(s.checkoutLink || '—')}</a>
                </div>
            `}

            <div class="data-card-actions">
                <button class="btn btn-ghost" data-sale-action="confirm" data-id="${s.id}">Marcar como Confirmada</button>
                <button class="btn btn-ghost" data-sale-action="cancel" data-id="${s.id}">Cancelar</button>
                <button class="btn btn-danger" data-sale-action="delete" data-id="${s.id}">Excluir</button>
            </div>
        `;
        salesList.appendChild(card);
    });
}

salesList.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-sale-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.saleAction;
    try {
        if (action === 'confirm') {
            await updateDoc(doc(db, 'sales', id), { status: 'confirmed' });
            showToast('Venda confirmada!', 'success');
        } else if (action === 'cancel') {
            await updateDoc(doc(db, 'sales', id), { status: 'cancelled' });
            showToast('Venda cancelada', 'success');
        } else if (action === 'delete') {
            if (!confirm('Excluir esta venda?')) return;
            await deleteDoc(doc(db, 'sales', id));
            showToast('Venda excluída', 'success');
        }
    } catch (err) {
        showToast('Erro: ' + err.message, 'error');
    }
});

// ===== LEADS =====
function listenLeads() {
    const q = query(leadsRef, orderBy('createdAt', 'desc'), limit(200));
    onSnapshot(q, (snap) => {
        const before = currentLeads.length;
        currentLeads = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderLeads();
        updateStats();
        if (before > 0 && currentLeads.length > before) {
            showToast('📩 Novo lead recebido!', 'success');
        }
    }, (err) => console.warn('Leads:', err.message));
}

function renderLeads() {
    leadsList.querySelectorAll('.data-card').forEach(el => el.remove());

    if (currentLeads.length === 0) {
        leadsEmpty.style.display = 'flex';
        leadsCount.textContent = 'Nenhuma mensagem recebida';
        tabLeadsBadge.textContent = '';
        tabLeadsBadge.style.display = 'none';
        return;
    }

    const newLeads = currentLeads.filter(l => l.status === 'new').length;
    leadsEmpty.style.display = 'none';
    leadsCount.textContent = `${currentLeads.length} mensagem${currentLeads.length > 1 ? 'ns' : ''} • ${newLeads} não lida${newLeads !== 1 ? 's' : ''}`;

    if (newLeads > 0) {
        tabLeadsBadge.textContent = newLeads;
        tabLeadsBadge.style.display = 'inline-flex';
    } else {
        tabLeadsBadge.style.display = 'none';
    }

    currentLeads.forEach(l => {
        const card = document.createElement('div');
        card.className = 'data-card lead-card status-' + (l.status || 'new');
        card.innerHTML = `
            <div class="data-card-head">
                <div class="data-card-meta">
                    <strong class="lead-name">${escapeHtml(l.name || '—')}</strong>
                    <span class="data-card-time">${formatDate(l.createdAt)}</span>
                </div>
                <span class="data-card-status status-${l.status || 'new'}">
                    ${l.status === 'new' ? 'Nova' : 'Lida'}
                </span>
            </div>
            <div class="lead-info">
                <div class="lead-row">
                    <svg class="icon icon-sm"><use href="#i-tel"/></svg>
                    <span>${escapeHtml(l.phone || '—')}</span>
                    ${l.phone ? `<a href="https://wa.me/55${onlyDigits(l.phone)}" target="_blank" class="sale-wpp">WhatsApp</a>` : ''}
                </div>
                ${l.message ? `
                <div class="lead-message">
                    <svg class="icon icon-sm"><use href="#i-mail"/></svg>
                    <p>${escapeHtml(l.message)}</p>
                </div>` : ''}
            </div>
            <div class="data-card-actions">
                ${l.status === 'new' ? `<button class="btn btn-ghost" data-lead-action="read" data-id="${l.id}">Marcar como lida</button>` : ''}
                <button class="btn btn-danger" data-lead-action="delete" data-id="${l.id}">Excluir</button>
            </div>
        `;
        leadsList.appendChild(card);
    });
}

leadsList.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-lead-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.leadAction;
    try {
        if (action === 'read') {
            await updateDoc(doc(db, 'leads', id), { status: 'read' });
        } else if (action === 'delete') {
            if (!confirm('Excluir este lead?')) return;
            await deleteDoc(doc(db, 'leads', id));
        }
    } catch (err) {
        showToast('Erro: ' + err.message, 'error');
    }
});

// ===== VISITS =====
function listenVisits() {
    const q = query(visitsRef, orderBy('createdAt', 'desc'), limit(100));
    onSnapshot(q, (snap) => {
        currentVisits = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderVisits();
        updateStats();
    }, (err) => console.warn('Visits:', err.message));
}

function renderVisits() {
    visitsList.querySelectorAll('.data-card').forEach(el => el.remove());

    if (currentVisits.length === 0) {
        visitsEmpty.style.display = 'flex';
        visitsCount.textContent = 'Nenhuma visita registrada';
        visitsSummary.innerHTML = '';
        return;
    }

    visitsEmpty.style.display = 'none';
    visitsCount.textContent = `Últimas ${currentVisits.length} atividades`;

    // Resumo: por dispositivo + produtos mais vistos
    const byDevice = currentVisits.reduce((acc, v) => {
        acc[v.device || 'unknown'] = (acc[v.device || 'unknown'] || 0) + 1;
        return acc;
    }, {});
    const topProducts = currentVisits
        .filter(v => v.type === 'product_view' && v.productName)
        .reduce((acc, v) => {
            acc[v.productName] = (acc[v.productName] || 0) + 1;
            return acc;
        }, {});
    const topProductsList = Object.entries(topProducts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    visitsSummary.innerHTML = `
        <div class="summary-card">
            <h4>Por Dispositivo</h4>
            <div class="summary-rows">
                <div class="summary-row">
                    <svg class="icon icon-sm"><use href="#i-mobile"/></svg>
                    <span>Mobile</span>
                    <strong>${byDevice.mobile || 0}</strong>
                </div>
                <div class="summary-row">
                    <svg class="icon icon-sm"><use href="#i-monitor"/></svg>
                    <span>Desktop</span>
                    <strong>${byDevice.desktop || 0}</strong>
                </div>
                <div class="summary-row">
                    <svg class="icon icon-sm"><use href="#i-monitor"/></svg>
                    <span>Tablet</span>
                    <strong>${byDevice.tablet || 0}</strong>
                </div>
            </div>
        </div>
        ${topProductsList.length > 0 ? `
        <div class="summary-card">
            <h4>Produtos Mais Vistos</h4>
            <div class="summary-rows">
                ${topProductsList.map(([name, count]) => `
                    <div class="summary-row">
                        <svg class="icon icon-sm"><use href="#i-phone"/></svg>
                        <span>${escapeHtml(name)}</span>
                        <strong>${count}</strong>
                    </div>
                `).join('')}
            </div>
        </div>` : ''}
    `;

    // Lista de visitas
    currentVisits.slice(0, 50).forEach(v => {
        const card = document.createElement('div');
        card.className = 'data-card visit-card';
        const iconId = v.type === 'product_view' ? 'i-phone' : 'i-eye';
        const label = v.type === 'product_view'
            ? `Visualizou: <strong>${escapeHtml(v.productName || '—')}</strong>`
            : `Acessou o site`;
        card.innerHTML = `
            <div class="visit-row">
                <div class="visit-icon"><svg class="icon icon-sm"><use href="#${iconId}"/></svg></div>
                <div class="visit-info">
                    <span class="visit-label">${label}</span>
                    <span class="visit-meta">
                        <svg class="icon icon-sm"><use href="#i-${v.device === 'mobile' ? 'mobile' : 'monitor'}"/></svg>
                        ${escapeHtml(v.device || 'desktop')} ·
                        ${escapeHtml(v.referrer && v.referrer !== 'direct' ? new URL(v.referrer).hostname : 'direto')}
                    </span>
                </div>
                <span class="visit-time">${formatDate(v.createdAt)}</span>
            </div>
        `;
        visitsList.appendChild(card);
    });
}

// ===== STATS =====
function updateStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const isToday = (ts) => {
        if (!ts || !ts.toDate) return false;
        return ts.toDate() >= today;
    };
    const isLast24h = (ts) => {
        if (!ts || !ts.toDate) return false;
        return (Date.now() - ts.toDate().getTime()) < 24 * 60 * 60 * 1000;
    };

    const visitsToday = currentVisits.filter(v => isToday(v.createdAt) && v.type !== 'product_view').length;
    const visitsTotal = currentVisits.filter(v => v.type !== 'product_view').length;
    statVisitsToday.textContent = visitsToday;
    statVisitsTotal.textContent = `total: ${visitsTotal}`;

    const leadsNew = currentLeads.filter(l => l.status === 'new').length;
    statLeadsNew.textContent = leadsNew;
    statLeadsTotal.textContent = `total: ${currentLeads.length}`;

    const salesToday = currentSales.filter(s => isLast24h(s.createdAt)).length;
    statSalesToday.textContent = salesToday;
    statSalesTotal.textContent = `total: ${currentSales.length}`;

    const phonesActive = currentPhones.filter(p => p.active !== false).length;
    statPhonesCount.textContent = currentPhones.length;
    statPhonesActive.textContent = `ativos: ${phonesActive}`;
}

// ===== HELPERS =====
function formatPrice(value) {
    if (!value) return 'R$ 0';
    return 'R$ ' + Number(value).toLocaleString('pt-BR', {
        minimumFractionDigits: value % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2
    });
}

function escapeHtml(str) {
    if (str == null) return '';
    return String(str).replace(/[&<>"']/g, c => ({
        '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[c]);
}

function onlyDigits(s) { return String(s).replace(/\D/g, ''); }

function formatDate(ts) {
    if (!ts || !ts.toDate) return '—';
    const d = ts.toDate();
    const now = new Date();
    const diff = now - d;
    const min = Math.floor(diff / 60000);
    const hr  = Math.floor(diff / 3600000);
    const day = Math.floor(diff / 86400000);
    if (min < 1) return 'agora';
    if (min < 60) return `${min} min atrás`;
    if (hr < 24) return `${hr}h atrás`;
    if (day < 7) return `${day}d atrás`;
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function statusLabel(status) {
    const map = {
        'pending': 'Aguardando',
        'redirected': 'Redirecionado',
        'confirmed': 'Confirmada',
        'cancelled': 'Cancelada'
    };
    return map[status] || status || '—';
}

let toastTimer;
function showToast(message, type = '') {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.className = 'toast show ' + type;
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

// Close on ESC
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && phoneModal.classList.contains('active')) {
        closeModal();
    }
});
