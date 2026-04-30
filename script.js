import { db } from "./firebase-config.js";
import {
    collection,
    onSnapshot,
    query,
    orderBy,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

// ===== TRACKING =====
function getDevice() {
    const w = window.innerWidth;
    if (w < 768) return 'mobile';
    if (w < 1024) return 'tablet';
    return 'desktop';
}

function getSessionId() {
    let id = sessionStorage.getItem('jr_session');
    if (!id) {
        id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem('jr_session', id);
    }
    return id;
}

async function track(collectionName, data) {
    try {
        await addDoc(collection(db, collectionName), {
            ...data,
            sessionId: getSessionId(),
            device: getDevice(),
            screen: `${window.innerWidth}x${window.innerHeight}`,
            referrer: (document.referrer || 'direct').slice(0, 200),
            userAgent: navigator.userAgent.slice(0, 200),
            createdAt: serverTimestamp()
        });
    } catch (err) {
        console.warn('Tracking falhou:', err.message);
    }
}

// Registra visita no carregamento (com proteção contra duplicar na mesma sessão)
if (!sessionStorage.getItem('jr_visit_logged')) {
    track('visits', { type: 'page_view', path: location.pathname });
    sessionStorage.setItem('jr_visit_logged', '1');
}

// ===== LOADER =====
window.addEventListener('load', () => {
    setTimeout(() => {
        document.getElementById('loader').classList.add('hidden');
    }, 1800);
});

// ===== PARTICLES =====
function createParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle');
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 6 + 's';
        particle.style.animationDuration = (4 + Math.random() * 4) + 's';
        particle.style.width = (2 + Math.random() * 3) + 'px';
        particle.style.height = particle.style.width;
        container.appendChild(particle);
    }
}
createParticles();

// ===== HEADER SCROLL =====
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
    if (window.scrollY > 50) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
});

// ===== MOBILE MENU =====
const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
menuToggle.addEventListener('click', () => {
    menuToggle.classList.toggle('active');
    nav.classList.toggle('open');
});
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        menuToggle.classList.remove('active');
        nav.classList.remove('open');
    });
});

// ===== ACTIVE NAV LINK =====
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
    const scrollY = window.scrollY + 120;
    sections.forEach(section => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        const id = section.getAttribute('id');
        const link = document.querySelector(`.nav-link[href="#${id}"]`);
        if (link) {
            if (scrollY >= top && scrollY < top + height) {
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
            }
        }
    });
});

// ===== SCROLL ANIMATIONS =====
function animateOnScroll() {
    const elements = document.querySelectorAll('[data-animate]');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const delay = entry.target.getAttribute('data-delay') || 0;
                setTimeout(() => entry.target.classList.add('animated'), parseInt(delay));
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    elements.forEach(el => observer.observe(el));
}
animateOnScroll();

// ===== COUNTER ANIMATION =====
function animateCounters() {
    const counters = document.querySelectorAll('[data-count]');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = parseInt(entry.target.getAttribute('data-count'));
                let current = 0;
                const increment = target / 60;
                const timer = setInterval(() => {
                    current += increment;
                    if (current >= target) {
                        current = target;
                        clearInterval(timer);
                    }
                    entry.target.textContent = Math.floor(current);
                }, 25);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    counters.forEach(el => observer.observe(el));
}
animateCounters();

// ===== LOJA (carregando do Firebase) =====
const lojaGrid    = document.getElementById('lojaGrid');
const lojaLoading = document.getElementById('lojaLoading');
const lojaEmpty   = document.getElementById('lojaEmpty');
const lojaEmptyMsg = document.getElementById('lojaEmptyMsg');
const lojaSearch  = document.getElementById('lojaSearch');
const lojaFilters = document.getElementById('lojaFilters');

let allPhones = [];
let currentBrand = 'todos';
let currentSearch = '';

const phonesQuery = query(collection(db, 'phones'), orderBy('createdAt', 'desc'));

onSnapshot(phonesQuery, (snap) => {
    allPhones = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(p => p.active !== false);
    lojaLoading.style.display = 'none';
    renderBrandFilters();
    renderLoja();
}, (err) => {
    console.error('Erro ao carregar celulares:', err);
    lojaLoading.style.display = 'none';
    lojaEmptyMsg.textContent = 'Não foi possível carregar os celulares no momento.';
    lojaEmpty.style.display = 'flex';
});

function renderBrandFilters() {
    const brands = [...new Set(allPhones.map(p => (p.brand || '').trim()).filter(Boolean))].sort();
    lojaFilters.querySelectorAll('button:not([data-filter="todos"])').forEach(b => b.remove());
    brands.forEach(brand => {
        const btn = document.createElement('button');
        btn.className = 'filter-btn';
        btn.dataset.filter = brand.toLowerCase();
        btn.textContent = brand;
        if (brand.toLowerCase() === currentBrand) btn.classList.add('active');
        lojaFilters.appendChild(btn);
    });
    // Re-aplica estado do filtro "todos"
    const todosBtn = lojaFilters.querySelector('[data-filter="todos"]');
    if (todosBtn) todosBtn.classList.toggle('active', currentBrand === 'todos');
}

lojaFilters.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-filter]');
    if (!btn) return;
    setBrandFilter(btn.dataset.filter);
});

function setBrandFilter(filter) {
    currentBrand = filter;
    lojaFilters.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.filter === filter);
    });
    renderLoja();
}

// Categorias → filtra loja por marca ao clicar
document.querySelectorAll('[data-cat-filter]').forEach(card => {
    card.addEventListener('click', (e) => {
        const filter = card.dataset.catFilter;
        setBrandFilter(filter);
        // se a marca não estiver nos botões ainda (Firebase ainda carregando), ela vai aparecer quando carregar
    });
});

let searchTimer;
lojaSearch.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        currentSearch = e.target.value.trim().toLowerCase();
        renderLoja();
    }, 200);
});

function renderLoja() {
    lojaGrid.innerHTML = '';

    let phones = allPhones;
    if (currentBrand !== 'todos') {
        phones = phones.filter(p => (p.brand || '').trim().toLowerCase() === currentBrand);
    }
    if (currentSearch) {
        phones = phones.filter(p =>
            (p.name || '').toLowerCase().includes(currentSearch) ||
            (p.brand || '').toLowerCase().includes(currentSearch)
        );
    }

    if (phones.length === 0) {
        if (allPhones.length === 0) {
            lojaEmptyMsg.textContent = 'Estamos preparando ofertas especiais para você. Volte em breve!';
        } else {
            lojaEmptyMsg.textContent = 'Nenhum celular encontrado com esses filtros. Tente outros termos.';
        }
        lojaEmpty.style.display = 'flex';
        return;
    }
    lojaEmpty.style.display = 'none';

    phones.forEach((p, i) => {
        const card = document.createElement('div');
        card.className = 'shop-card';
        card.dataset.id           = p.id;
        card.dataset.name         = p.name || '';
        card.dataset.brand        = p.brand || '';
        card.dataset.price        = p.price || 0;
        card.dataset.oldPrice     = p.oldPrice || 0;
        card.dataset.storage      = p.storage || '';
        card.dataset.ram          = p.ram || '';
        card.dataset.screen       = p.screen || '';
        card.dataset.camera       = p.camera || '';
        card.dataset.battery      = p.battery || '';
        card.dataset.chip         = p.chip || '';
        card.dataset.color        = p.color || '';
        card.dataset.desc         = p.desc || '';
        card.dataset.checkoutLink = p.checkoutLink || '';

        const specs = [p.storage, p.ram && `${p.ram} RAM`].filter(Boolean).join(' | ');
        const installment = p.price ? formatPrice(p.price / 12) : '';
        const discount = p.oldPrice && p.price && p.oldPrice > p.price
            ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)
            : 0;

        card.innerHTML = `
            ${p.badge ? `<span class="shop-badge">${escapeHtml(p.badge)}</span>` : ''}
            ${discount > 0 ? `<span class="shop-discount">-${discount}%</span>` : ''}
            <div class="shop-image">
                <svg class="phone-illu" viewBox="0 0 100 180"><use href="#i-phone-illu"/></svg>
            </div>
            <div class="shop-info">
                <span class="shop-brand">${escapeHtml(p.brand || '')}</span>
                <h3 class="shop-name">${escapeHtml(p.name || '')}</h3>
                ${specs ? `<p class="shop-specs">${escapeHtml(specs)}</p>` : ''}
                <div class="shop-price">
                    ${p.oldPrice && p.oldPrice > p.price ? `<span class="shop-old">${formatPrice(p.oldPrice)}</span>` : ''}
                    <span class="shop-current">${formatPrice(p.price)}</span>
                    ${installment ? `<span class="shop-installment">12x de ${installment}</span>` : ''}
                </div>
                <button class="btn btn-primary btn-full shop-buy" data-open-product>
                    Comprar
                </button>
            </div>
        `;
        lojaGrid.appendChild(card);

        card.addEventListener('click', (e) => {
            if (e.target.closest('button')) return;
            openProduct(card);
        });
        card.querySelector('[data-open-product]').addEventListener('click', (e) => {
            e.stopPropagation();
            openProduct(card);
        });

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setTimeout(() => entry.target.classList.add('animated'), (i % 8) * 60);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        card.classList.add('shop-animate');
        observer.observe(card);
    });
}

// ===== PRODUCT MODAL =====
let currentProduct = {};

function openProduct(card) {
    currentProduct = {
        id: card.dataset.id,
        name: card.dataset.name,
        brand: card.dataset.brand,
        price: parseFloat(card.dataset.price),
        oldPrice: parseFloat(card.dataset.oldPrice),
        storage: card.dataset.storage,
        ram: card.dataset.ram,
        screen: card.dataset.screen,
        camera: card.dataset.camera,
        battery: card.dataset.battery,
        chip: card.dataset.chip,
        color: card.dataset.color,
        desc: card.dataset.desc,
        checkoutLink: card.dataset.checkoutLink
    };

    document.getElementById('modalBrand').textContent = currentProduct.brand;
    document.getElementById('modalName').textContent = currentProduct.name;
    document.getElementById('modalDesc').textContent = currentProduct.desc || '—';
    document.getElementById('modalStorage').textContent = currentProduct.storage || '—';
    document.getElementById('modalRam').textContent = currentProduct.ram || '—';
    document.getElementById('modalScreen').textContent = currentProduct.screen || '—';
    document.getElementById('modalCamera').textContent = currentProduct.camera || '—';
    document.getElementById('modalBattery').textContent = currentProduct.battery || '—';
    document.getElementById('modalChip').textContent = currentProduct.chip || '—';
    document.getElementById('modalColors').textContent = currentProduct.color || '—';
    document.getElementById('modalOldPrice').textContent = currentProduct.oldPrice ? formatPrice(currentProduct.oldPrice) : '';
    document.getElementById('modalPrice').textContent = formatPrice(currentProduct.price);
    document.getElementById('modalInstallment').textContent = `ou 12x de ${formatPrice(currentProduct.price / 12)}`;

    document.getElementById('productModal').classList.add('active');
    document.body.style.overflow = 'hidden';

    // Tracking: visualização de produto
    track('visits', {
        type: 'product_view',
        productId: currentProduct.id,
        productName: currentProduct.name,
        productBrand: currentProduct.brand
    });
}

function closeProduct() {
    document.getElementById('productModal').classList.remove('active');
    document.body.style.overflow = '';
}

// ===== CHECKOUT =====
// Se o produto tem link de checkout cadastrado pelo admin, vai direto para ele.
// Caso contrário, abre o modal de checkout via WhatsApp.
function openCheckout() {
    if (currentProduct.checkoutLink) {
        // Tracking: cliente clicou em comprar e foi redirecionado para o checkout externo
        track('sales', {
            type: 'checkout_link',
            productId: currentProduct.id,
            productName: currentProduct.name,
            productBrand: currentProduct.brand,
            productPrice: currentProduct.price,
            checkoutLink: currentProduct.checkoutLink,
            status: 'redirected'
        });
        window.open(currentProduct.checkoutLink, '_blank');
        closeProduct();
        return;
    }

    closeProduct();
    setTimeout(() => {
        document.getElementById('checkoutProductName').textContent = currentProduct.name;
        document.getElementById('checkoutProductSpecs').textContent = `${currentProduct.storage || ''} ${currentProduct.ram ? '| ' + currentProduct.ram + ' RAM' : ''}`.trim();
        document.getElementById('checkoutProductPrice').textContent = formatPrice(currentProduct.price);
        document.getElementById('checkSubtotal').textContent = formatPrice(currentProduct.price);
        updateCheckoutTotal();
        document.getElementById('checkoutModal').classList.add('active');
        document.body.style.overflow = 'hidden';
    }, 300);
}

function closeCheckout() {
    document.getElementById('checkoutModal').classList.remove('active');
    document.body.style.overflow = '';
}

document.querySelectorAll('input[name="payment"]').forEach(radio => {
    radio.addEventListener('change', updateCheckoutTotal);
});

function updateCheckoutTotal() {
    const payment = document.querySelector('input[name="payment"]:checked').value;
    const price = currentProduct.price;
    let discount = 0;
    let discountLabel = '';

    if (payment === 'pix') {
        discount = price * 0.05;
        discountLabel = 'Desconto PIX (5%)';
    } else if (payment === 'boleto') {
        discount = price * 0.03;
        discountLabel = 'Desconto Boleto (3%)';
    }

    const discountRow = document.getElementById('discountRow');
    if (discount > 0) {
        discountRow.style.display = 'flex';
        discountRow.querySelector('span:first-child').textContent = discountLabel;
        document.getElementById('checkDiscount').textContent = `- ${formatPrice(discount)}`;
    } else {
        discountRow.style.display = 'none';
    }
    document.getElementById('checkTotal').textContent = formatPrice(price - discount);
}

async function submitCheckout(e) {
    e.preventDefault();
    const name = document.getElementById('checkName').value;
    const cpf = document.getElementById('checkCpf').value;
    const phone = document.getElementById('checkPhone').value;
    const email = document.getElementById('checkEmail').value;
    const cep = document.getElementById('checkCep').value;
    const city = document.getElementById('checkCity').value;
    const address = document.getElementById('checkAddress').value;
    const payment = document.querySelector('input[name="payment"]:checked').value;
    const total = document.getElementById('checkTotal').textContent;
    const paymentNames = { pix: 'PIX', cartao: 'Cartão de Crédito', boleto: 'Boleto' };

    // Salva a venda no Firestore para o admin acompanhar
    await track('sales', {
        type: 'checkout_form',
        productId: currentProduct.id,
        productName: currentProduct.name,
        productBrand: currentProduct.brand,
        productPrice: currentProduct.price,
        productSpecs: `${currentProduct.storage || ''} ${currentProduct.ram ? '| ' + currentProduct.ram + ' RAM' : ''}`.trim(),
        customer: {
            name, cpf, phone, email,
            address: { street: address, city, cep }
        },
        payment: paymentNames[payment],
        paymentMethod: payment,
        total,
        status: 'pending'
    });

    const message = `🛒 *NOVO PEDIDO - JR IMPORTS*\n\n` +
        `📱 *Produto:* ${currentProduct.name}\n` +
        `💾 ${currentProduct.storage || ''} ${currentProduct.ram ? '| ' + currentProduct.ram + ' RAM' : ''}\n` +
        `💰 *Total:* ${total}\n` +
        `💳 *Pagamento:* ${paymentNames[payment]}\n\n` +
        `👤 *Dados do Cliente:*\n` +
        `Nome: ${name}\n` +
        `CPF: ${cpf}\n` +
        `Telefone: ${phone}\n` +
        `${email ? `E-mail: ${email}\n` : ''}` +
        `\n📍 *Endereço:*\n` +
        `${address}\n` +
        `${city} - CEP: ${cep}\n\n` +
        `_Pedido realizado pelo site JR Imports_`;

    window.open(`https://wa.me/5500000000000?text=${encodeURIComponent(message)}`, '_blank');
    closeCheckout();
}

// Expor funções para uso pelo HTML (onclick="...")
window.openProduct = openProduct;
window.closeProduct = closeProduct;
window.openCheckout = openCheckout;
window.closeCheckout = closeCheckout;
window.submitCheckout = submitCheckout;
window.submitContact = submitContact;

// ===== INPUT MASKS =====
document.getElementById('checkCpf').addEventListener('input', function(e) {
    let v = e.target.value.replace(/\D/g, '');
    if (v.length > 11) v = v.slice(0, 11);
    if (v.length > 9) v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
    else if (v.length > 6) v = v.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
    else if (v.length > 3) v = v.replace(/(\d{3})(\d{1,3})/, '$1.$2');
    e.target.value = v;
});

document.getElementById('checkPhone').addEventListener('input', function(e) {
    let v = e.target.value.replace(/\D/g, '');
    if (v.length > 11) v = v.slice(0, 11);
    if (v.length > 6) v = v.replace(/(\d{2})(\d{5})(\d{1,4})/, '($1) $2-$3');
    else if (v.length > 2) v = v.replace(/(\d{2})(\d{1,5})/, '($1) $2');
    e.target.value = v;
});

document.getElementById('checkCep').addEventListener('input', function(e) {
    let v = e.target.value.replace(/\D/g, '');
    if (v.length > 8) v = v.slice(0, 8);
    if (v.length > 5) v = v.replace(/(\d{5})(\d{1,3})/, '$1-$2');
    e.target.value = v;
});

// ===== CLOSE MODALS =====
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(modal => {
            modal.classList.remove('active');
        });
        document.body.style.overflow = '';
    }
});

// ===== CONTACT FORM =====
async function submitContact(e) {
    e.preventDefault();
    const form = e.target;
    const name = form.querySelector('input[type="text"]').value;
    const phone = form.querySelector('input[type="tel"]').value;
    const message = form.querySelector('textarea').value;

    // Salva o lead no Firestore para o admin
    await track('leads', {
        type: 'contact_form',
        name, phone, message,
        status: 'new'
    });

    const whatsappMsg = `Olá! Meu nome é ${name}.\n\n${message}\n\nMeu telefone: ${phone}`;
    window.open(`https://wa.me/5500000000000?text=${encodeURIComponent(whatsappMsg)}`, '_blank');
    form.reset();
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
    return String(str).replace(/[&<>"']/g, c => ({
        '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[c]);
}

// ===== SMOOTH REVEAL =====
document.addEventListener('DOMContentLoaded', () => {
    document.body.style.opacity = '0';
    requestAnimationFrame(() => {
        document.body.style.transition = 'opacity 0.5s ease';
        document.body.style.opacity = '1';
    });
});
