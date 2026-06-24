const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const port = process.env.PORT || 3000; // ✅ يدعم بيئات الاستضافة

// إعدادات CORS
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// خدمة الملفات العامة
app.use(express.static('public'));

// التأكد من وجود مجلد الصور
const imagesDir = path.join(__dirname, 'public', 'images');
if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
}

// إعداد رفع الصور المتعددة
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/images/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 } // حد 5 ميجابايت لكل صورة
});

// مسار ملف المنتجات
const productsPath = path.join(__dirname, 'products.json');

// دالة لقراءة المنتجات
const readProducts = () => {
    try {
        const data = fs.readFileSync(productsPath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
};

// دالة لكتابة المنتجات
const writeProducts = (products) => {
    fs.writeFileSync(productsPath, JSON.stringify(products, null, 2), 'utf8');
};

// ========== API المنتجات ==========
app.get('/api/products', (req, res) => {
    try {
        const products = readProducts();
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: 'خطأ في قراءة المنتجات' });
    }
});

app.get('/api/products/:id', (req, res) => {
    try {
        const products = readProducts();
        const product = products.find(p => p.id === req.params.id);
        if (product) {
            res.json(product);
        } else {
            res.status(404).json({ message: 'المنتج غير موجود' });
        }
    } catch (error) {
        res.status(500).json({ message: 'خطأ في قراءة المنتج' });
    }
});

// ✅ إضافة منتج جديد مع صور متعددة
app.post('/api/products', upload.array('images', 10), (req, res) => {
    try {
        const products = readProducts();
        
        const images = req.files ? req.files.map(file => '/images/' + file.filename) : ['/images/default.jpg'];
        
        const newProduct = {
            id: Date.now().toString(),
            name: req.body.name,
            price: parseFloat(req.body.price) || 0,
            currency: req.body.currency || 'USD',
            priceYER: req.body.priceYER ? parseFloat(req.body.priceYER) : 0,
            category: req.body.category || 'أجهزة ستارلينك',
            description: req.body.description || '',
            images: images,
            specs: {},
            whatsInBox: req.body.whatsInBox || ''
        };
        products.push(newProduct);
        writeProducts(products);
        res.status(201).json({ success: true, product: newProduct });
    } catch (error) {
        res.status(500).json({ success: false, message: 'خطأ في إضافة المنتج: ' + error.message });
    }
});

// ✅ تعديل منتج
app.put('/api/products/:id', upload.array('images', 10), (req, res) => {
    try {
        const products = readProducts();
        const index = products.findIndex(p => p.id === req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'المنتج غير موجود' });
        }
        
        // حذف الصور القديمة إذا تم رفع صور جديدة
        if (req.files && req.files.length > 0) {
            const oldImages = products[index].images || [];
            oldImages.forEach(img => {
                if (img && img !== '/images/default.jpg') {
                    const oldPath = path.join(__dirname, 'public', img);
                    if (fs.existsSync(oldPath)) {
                        try { fs.unlinkSync(oldPath); } catch(e) {}
                    }
                }
            });
        }
        
        const newImages = req.files && req.files.length > 0 
            ? req.files.map(file => '/images/' + file.filename)
            : products[index].images;
        
        const updatedProduct = {
            id: products[index].id,
            name: req.body.name || products[index].name,
            price: parseFloat(req.body.price) || products[index].price,
            currency: req.body.currency || products[index].currency,
            priceYER: req.body.priceYER ? parseFloat(req.body.priceYER) : products[index].priceYER,
            category: req.body.category || products[index].category,
            description: req.body.description || products[index].description,
            images: newImages,
            specs: products[index].specs || {},
            whatsInBox: req.body.whatsInBox || products[index].whatsInBox
        };
        
        products[index] = updatedProduct;
        writeProducts(products);
        res.json({ success: true, product: updatedProduct });
    } catch (error) {
        res.status(500).json({ success: false, message: 'خطأ في تعديل المنتج: ' + error.message });
    }
});

// ✅ حذف منتج
app.delete('/api/products/:id', (req, res) => {
    try {
        const products = readProducts();
        const index = products.findIndex(p => p.id === req.params.id);
        if (index === -1) {
            return res.status(404).json({ success: false, message: 'المنتج غير موجود' });
        }
        
        const images = products[index].images || [];
        images.forEach(img => {
            if (img && img !== '/images/default.jpg') {
                const imagePath = path.join(__dirname, 'public', img);
                if (fs.existsSync(imagePath)) {
                    try { fs.unlinkSync(imagePath); } catch(e) {}
                }
            }
        });
        
        products.splice(index, 1);
        writeProducts(products);
        res.json({ success: true, message: 'تم حذف المنتج بنجاح' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'خطأ في حذف المنتج' });
    }
});

// ========== تشغيل الخادم ==========
app.listen(port, () => {
    console.log(`🚀 متجر الطيار يعمل على: http://localhost:${port}`);
    console.log(`📦 المنتجات متاحة على: http://localhost:${port}/api/products`);
    console.log(`🔐 لوحة التحكم: http://localhost:${port}/admin.html`);
});