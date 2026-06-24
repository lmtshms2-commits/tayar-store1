// ======================
// جلب المنتجات وعرضها
// ======================
async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error('فشل تحميل المنتجات');
        const products = await response.json();
        renderProducts(products);
    } catch (error) {
        document.getElementById('products-tbody').innerHTML = `
            <tr><td colspan="6" style="color:red;padding:20px;">${error.message}</td></tr>
        `;
    }
}

function renderProducts(products) {
    const tbody = document.getElementById('products-tbody');
    if (products.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="color:#888;padding:20px;">لا توجد منتجات</td></tr>`;
        return;
    }
    tbody.innerHTML = products.map((p, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>
                ${p.images && p.images.length > 0 ? p.images.map(img => `
                    <img src="${img}" alt="${p.name}" class="product-image" onerror="this.src='/images/default.jpg'" />
                `).join('') : '<span style="color:#888;">لا توجد صور</span>'}
            </td>
            <td>${p.name}</td>
            <td>${p.currency} ${p.price}${p.priceYER ? ` / ${p.priceYER} ريال` : ''}</td>
            <td>${p.category}</td>
            <td>
                <button class="btn-edit" onclick="openEditModal('${p.id}')">✏️ تعديل</button>
                <button class="btn-delete" onclick="deleteProduct('${p.id}')">🗑️ حذف</button>
            </td>
        </tr>
    `).join('');
}

// ======================
// إضافة منتج جديد
// ======================
document.getElementById('product-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    const formData = new FormData(this);
    
    // عرض رسالة تحميل
    const messageEl = document.getElementById('form-message');
    messageEl.textContent = '⏳ جاري الإضافة...';
    messageEl.className = '';
    
    try {
        const response = await fetch('/api/products', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (!response.ok || !result.success) {
            throw new Error(result.message || 'فشل إضافة المنتج');
        }
        
        showMessage('form-message', '✅ تم إضافة المنتج بنجاح!', 'success');
        this.reset();
        loadProducts();
    } catch (error) {
        showMessage('form-message', '❌ ' + error.message, 'error');
    }
});

// ======================
// حذف منتج
// ======================
async function deleteProduct(id) {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
    
    try {
        const response = await fetch(`/api/products/${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (!response.ok || !result.success) {
            throw new Error(result.message || 'فشل حذف المنتج');
        }
        
        showMessage('form-message', '✅ تم حذف المنتج بنجاح!', 'success');
        loadProducts();
    } catch (error) {
        showMessage('form-message', '❌ ' + error.message, 'error');
    }
}

// ======================
// فتح نافذة التعديل
// ======================
async function openEditModal(id) {
    try {
        const response = await fetch(`/api/products/${id}`);
        if (!response.ok) throw new Error('فشل تحميل بيانات المنتج');
        const product = await response.json();
        
        document.getElementById('edit-id').value = product.id;
        document.getElementById('edit-name').value = product.name || '';
        document.getElementById('edit-price').value = product.price || '';
        document.getElementById('edit-priceYER').value = product.priceYER || '';
        document.getElementById('edit-category').value = product.category || 'أجهزة ستارلينك';
        document.getElementById('edit-description').value = product.description || '';
        document.getElementById('edit-whatsInBox').value = product.whatsInBox || '';
        
        // عرض الصور الحالية في نافذة التعديل
        const currentImagesDiv = document.getElementById('current-images');
        if (currentImagesDiv) {
            if (product.images && product.images.length > 0) {
                currentImagesDiv.innerHTML = product.images.map(img => `
                    <img src="${img}" style="width:50px;height:50px;object-fit:cover;border-radius:8px;border:1px solid #EED82A;margin:4px;" />
                `).join('');
            } else {
                currentImagesDiv.innerHTML = '<span style="color:#888;">لا توجد صور</span>';
            }
        }
        
        document.getElementById('edit-modal').classList.add('open');
    } catch (error) {
        showMessage('edit-message', '❌ ' + error.message, 'error');
    }
}

function closeEditModal() {
    document.getElementById('edit-modal').classList.remove('open');
}

// ======================
// تعديل منتج
// ======================
document.getElementById('edit-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const formData = new FormData(this);
    
    const messageEl = document.getElementById('edit-message');
    messageEl.textContent = '⏳ جاري التحديث...';
    messageEl.className = '';
    
    try {
        const response = await fetch(`/api/products/${id}`, {
            method: 'PUT',
            body: formData
        });
        
        const result = await response.json();
        
        if (!response.ok || !result.success) {
            throw new Error(result.message || 'فشل تحديث المنتج');
        }
        
        showMessage('edit-message', '✅ تم تحديث المنتج بنجاح!', 'success');
        setTimeout(() => {
            closeEditModal();
            loadProducts();
        }, 1000);
    } catch (error) {
        showMessage('edit-message', '❌ ' + error.message, 'error');
    }
});

// ======================
// عرض الرسائل
// ======================
function showMessage(elementId, message, type) {
    const el = document.getElementById(elementId);
    el.textContent = message;
    el.className = type;
    setTimeout(() => {
        el.textContent = '';
        el.className = '';
    }, 5000);
}

// ======================
// تحميل المنتجات عند فتح الصفحة
// ======================
loadProducts();
