const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
const serviceAccount = require('./serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // This serves your static HTML/CSS/JS files

// API ROUTES

// Get all products
app.get('/api/products', async (req, res) => {
    try {
        const productsRef = db.collection('products');
        const snapshot = await productsRef.get();
        const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.status(200).json(products);
    } catch (error) {
        console.error("Error fetching products: ", error);
        res.status(500).json({ error: "Failed to fetch products" });
    }
});

// Get low-stock products (stock < 10)
app.get('/api/products/low-stock', async (req, res) => {
    try {
        const lowStockThreshold = 10;
        const productsRef = db.collection('products');
        const snapshot = await productsRef.where('stock', '<', lowStockThreshold).get();
        const lowStockProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.status(200).json(lowStockProducts);
    } catch (error) {
        console.error("Error fetching low stock products: ", error);
        res.status(500).json({ error: "Failed to fetch low stock products" });
    }
});

// Add a new product or update an existing one
app.post('/api/products', async (req, res) => {
    try {
        const { id, name, description, buy_price, price, stock } = req.body;
        if (id) {
            // Update existing product
            const productRef = db.collection('products').doc(id);
            await productRef.update({ name, description, buy_price: parseFloat(buy_price), price: parseFloat(price), stock: parseInt(stock) });
            res.status(200).json({ message: 'Product updated successfully' });
        } else {
            // Add new product
            const newProductRef = db.collection('products').doc();
            await newProductRef.set({ name, description, buy_price: parseFloat(buy_price), price: parseFloat(price), stock: parseInt(stock), created_at: admin.firestore.FieldValue.serverTimestamp() });
            res.status(201).json({ message: 'Product added successfully' });
        }
    } catch (error) {
        console.error("Error saving product: ", error);
        res.status(500).json({ error: "Failed to save product" });
    }
});

// Delete a product
app.delete('/api/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.collection('products').doc(id).delete();
        res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) {
        console.error("Error deleting product: ", error);
        res.status(500).json({ error: "Failed to delete product" });
    }
});

// Add a new sale
app.post('/api/sales', async (req, res) => {
    try {
        const saleData = req.body;
        const newSaleRef = db.collection('sales').doc();
        await newSaleRef.set({
            ...saleData,
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
        res.status(201).json({ message: 'Sale recorded successfully' });
    } catch (error) {
        console.error("Error recording sale: ", error);
        res.status(500).json({ error: "Failed to record sale" });
    }
});

// Get all sales
app.get('/api/sales', async (req, res) => {
    try {
        const salesRef = db.collection('sales').orderBy('timestamp', 'desc');
        const snapshot = await salesRef.get();
        const sales = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.status(200).json(sales);
    } catch (error) {
        console.error("Error fetching sales: ", error);
        res.status(500).json({ error: "Failed to fetch sales" });
    }
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});