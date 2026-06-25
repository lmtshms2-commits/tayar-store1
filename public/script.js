let products = [];
let cart = [];
let currentCategory = 'all';

// ======================
// جلب المنتجات من الخادم
// ======================
async function fetchProducts() {
    try {
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error('فشل تحميل المنتجات');
        products = await response.json();
        renderProducts(products);
    } catch (error) {
        document.getElementById('products-grid').innerHTML = `
            <p style="color:red; grid-column: 1/-1; text-align:center; padding:40px;">
                ⚠️ ${error.message}
            </p>
        `;
    }
}

// ======================
// عرض المنتجات في المتجر
// ======================
function renderProducts(productList) {
    const grid = document.getElementById('products-grid');
    if (productList.length === 0) {
        grid.innerHTML = `<p style="grid-column:1/-1; text-align:center; padding:40px;">لا توجد منتجات</p>`;
        return;
    }
    grid.innerHTML = productList.map(p => {
        const mainImage = p.images && p.images.length > 0 ? p.images[0] : '/images/default.jpg';
        return `
        <div class="product-card" onclick="openProductDetail('${p.id}')">
            <img src="${mainImage}" alt="${p.name}" onerror="this.src='/images/default.jpg'"/>
            <div class="info">
                <h3>${p.name}</h3>
                <div class="category">${p.category}</div>
                <div class="price">
                    <div>
                        <div class="usd">${p.currency} ${p.price}</div>
                        ${p.priceYER ? `<div class="yer">${p.priceYER} ريال</div>` : ''}
                    </div>
                    <button class="add-btn" onclick="event.stopPropagation(); addToCart('${p.id}')">➕</button>
                </div>
            </div>
        </div>
    `}).join('');
}

// ======================
// تصفية المنتجات حسب القسم
// ======================
function filterProducts(category) {
    currentCategory = category;
    document.querySelectorAll('.categories button').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.categories button').forEach(btn => {
        if (btn.textContent.trim() === (category === 'all' ? 'الكل' : category)) {
            btn.classList.add('active');
        }
    });
    const filtered = category === 'all' 
        ? products 
        : products.filter(p => p.category === category);
    renderProducts(filtered);
    
    // إفراغ حقل البحث عند التصفية
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.value = '';
    }
}

// ======================
// البحث عن المنتجات
// ======================
function searchProducts() {
    const input = document.getElementById('search-input');
    const query = input.value.trim().toLowerCase();
    
    if (query === '') {
        document.querySelectorAll('.categories button').forEach(btn => btn.classList.remove('active'));
        document.querySelector('.categories button:first-child').classList.add('active');
        renderProducts(products);
        return;
    }
    
    const filtered = products.filter(p => 
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        (p.description && p.description.toLowerCase().includes(query))
    );
    
    renderProducts(filtered);
    
    if (filtered.length === 0) {
        document.getElementById('products-grid').innerHTML = `
            <p style="grid-column:1/-1; text-align:center; padding:40px; color:#888;">
                🔍 لا توجد نتائج للبحث عن "${query}"
            </p>
        `;
    }
}

// ======================
// البحث عند الضغط على Enter
// ======================
document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchProducts();
            }
        });
    }
});

// ======================
// إضافة إلى السلة
// ======================
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    updateCartUI();
    showNotification('✅ تمت إضافة ' + product.name + ' إلى السلة');
}

// ======================
// حذف من السلة
// ======================
function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartUI();
}

// ======================
// تحديث واجهة السلة
// ======================
function updateCartUI() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cart-count').textContent = count;
    
    const cartItems = document.getElementById('cart-items');
    if (cart.length === 0) {
        cartItems.innerHTML = '<p style="color:#888; text-align:center; padding:20px;">السلة فارغة</p>';
        document.getElementById('cart-total').textContent = '0 ريال';
        return;
    }
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <span class="item-name">${item.name} × ${item.quantity}</span>
            <span class="item-price">${item.priceYER ? (item.priceYER * item.quantity) : (item.price * 250 * item.quantity)} ${item.priceYER ? 'ريال' : 'USD'}</span>
            <button onclick="removeFromCart('${item.id}')">✕</button>
        </div>
    `).join('');
    
    const total = cart.reduce((sum, item) => sum + ((item.priceYER || item.price * 250) * item.quantity), 0);
    document.getElementById('cart-total').textContent = total.toLocaleString() + ' ريال';
}

// ======================
// فتح/إغلاق السلة
// ======================
function toggleCart() {
    document.getElementById('cart-sidebar').classList.toggle('open');
}

// ======================
// إتمام الطلب
// ======================
function checkout() {
    if (cart.length === 0) {
        showNotification('⚠️ السلة فارغة!');
        return;
    }
    document.getElementById('checkout-modal').classList.add('open');
}

function closeCheckout() {
    document.getElementById('checkout-modal').classList.remove('open');
}

// ======================
// إرسال الطلب
// ======================
document.getElementById('order-form').addEventListener('submit', function(e) {
    e.preventDefault();
    showNotification('✅ تم استلام طلبك، سنتواصل معك قريباً');
    cart = [];
    updateCartUI();
    closeCheckout();
    toggleCart();
});

// ======================
// عرض الإشعارات
// ======================
function showNotification(msg) {
    const div = document.createElement('div');
    div.textContent = msg;
    div.className = 'notification';
    document.body.appendChild(div);
    setTimeout(() => {
        div.style.opacity = '0';
        setTimeout(() => div.remove(), 500);
    }, 2500);
}

// ======================
// فتح صفحة تفاصيل المنتج
// ======================
async function openProductDetail(productId) {
    try {
        const response = await fetch(`/api/products/${productId}`);
        if (!response.ok) throw new Error('فشل تحميل بيانات المنتج');
        const product = await response.json();
        
        const modal = document.createElement('div');
        modal.className = 'product-detail-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            z-index: 5000;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
            overflow-y: auto;
        `;
        
        const imagesHtml = product.images && product.images.length > 0 
            ? product.images.map(img => `
                <img src="${img}" style="max-width:200px;max-height:200px;border-radius:12px;border:2px solid #EED82A;margin:4px;" onerror="this.src='/images/default.jpg'" />
            `).join('')
            : '<span style="color:#888;">لا توجد صور</span>';
        
        const specsHtml = product.specs && Object.keys(product.specs).length > 0
            ? Object.entries(product.specs).map(([key, value]) => `
                <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #2a2a2a;">
                    <span style="color:#888;">${key}</span>
                    <span style="color:#ffffff;">${value}</span>
                </div>
            `).join('')
            : '<span style="color:#888;">لا توجد مواصفات</span>';
        
        modal.innerHTML = `
            <div style="background:#111111;border-radius:16px;max-width:700px;width:100%;padding:30px;border-top:6px solid #EED82A;max-height:90vh;overflow-y:auto;position:relative;">
                <button onclick="this.closest('.product-detail-modal').remove()" style="position:sticky;top:0;float:left;background:#e74c3c;color:white;border:none;border-radius:50%;width:36px;height:36px;font-size:20px;cursor:pointer;z-index:10;">✕</button>
                
                <h2 style="color:#EED82A;margin-bottom:12px;">${product.name}</h2>
                
                <div style="color:#ffffff;margin-bottom:16px;">
                    <span style="background:#2a2a2a;padding:4px 12px;border-radius:20px;font-size:14px;">${product.category}</span>
                </div>
                
                <div style="display:flex;flex-wrap:wrap;gap:16px;margin-bottom:16px;">
                    <div style="color:#EED82A;font-size:22px;font-weight:bold;">${product.currency} ${product.price}</div>
                    ${product.priceYER ? `<div style="color:#888;font-size:18px;">${product.priceYER} ريال</div>` : ''}
                </div>
                
                <div style="margin-bottom:16px;">
                    <h3 style="color:#EED82A;font-size:16px;margin-bottom:8px;">📝 الوصف</h3>
                    <p style="color:#cccccc;line-height:1.6;">${product.description || 'لا يوجد وصف'}</p>
                </div>
                
                ${product.whatsInBox ? `
                <div style="margin-bottom:16px;">
                    <h3 style="color:#EED82A;font-size:16px;margin-bottom:8px;">📦 محتويات الصندوق</h3>
                    <p style="color:#cccccc;">${product.whatsInBox}</p>
                </div>
                ` : ''}
                
                <div style="margin-bottom:16px;">
                    <h3 style="color:#EED82A;font-size:16px;margin-bottom:8px;">🖼️ صور المنتج</h3>
                    <div style="display:flex;flex-wrap:wrap;gap:8px;">${imagesHtml}</div>
                </div>
                
                ${Object.keys(product.specs || {}).length > 0 ? `
                <div style="margin-bottom:16px;">
                    <h3 style="color:#EED82A;font-size:16px;margin-bottom:8px;">⚙️ المواصفات التقنية</h3>
                    <div style="background:#0a0a0a;border-radius:8px;padding:8px 16px;border:1px solid #2a2a2a;">
                        ${specsHtml}
                    </div>
                </div>
                ` : ''}
                
                <button onclick="addToCart('${product.id}'); this.closest('.product-detail-modal').remove();" style="width:100%;background:#EED82A;color:#000000;border:none;padding:14px;border-radius:30px;font-size:18px;font-weight:bold;cursor:pointer;margin-top:8px;">
                    🛒 أضف إلى السلة
                </button>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.remove();
            }
        });
        
    } catch (error) {
        showNotification('❌ ' + error.message);
    }
}

// ======================
// PWA - تثبيت التطبيق
// ======================

let deferredPrompt = null;

// الاستماع لحدث التثبيت
window.addEventListener('beforeinstallprompt', (e) => {
    // منع ظهور النافذة المنبثقة التلقائية
    e.preventDefault();
    // حفظ الحدث لاستخدامه لاحقاً
    deferredPrompt = e;
    // إظهار البانر المخصص
    const banner = document.getElementById('install-banner');
    if (banner) {
        banner.style.display = 'flex';
    }
});

// دالة التثبيت
function installApp() {
    if (deferredPrompt) {
        // إظهار نافذة التثبيت
        deferredPrompt.prompt();
        // انتظار اختيار المستخدم
        deferredPrompt.userChoice.then((choiceResult) => {
            if (choiceResult.outcome === 'accepted') {
                showNotification('✅ تم تثبيت التطبيق بنجاح!');
            } else {
                showNotification('❌ تم إلغاء التثبيت');
            }
            // إخفاء البانر
            const banner = document.getElementById('install-banner');
            if (banner) {
                banner.style.display = 'none';
            }
            deferredPrompt = null;
        });
    } else {
        showNotification('⚠️ التثبيت غير متاح حالياً، استخدم القائمة يدوياً');
    }
}

// دالة إخفاء البانر
function dismissInstallBanner() {
    const banner = document.getElementById('install-banner');
    if (banner) {
        banner.style.display = 'none';
    }
}

// التحقق مما إذا كان التطبيق مثبتاً بالفعل
window.addEventListener('appinstalled', () => {
    const banner = document.getElementById('install-banner');
    if (banner) {
        banner.style.display = 'none';
    }
    showNotification('🎉 شكراً لتثبيت تطبيق الطيار!');
});

// ======================
// تشغيل التطبيق
// ======================
fetchProducts();