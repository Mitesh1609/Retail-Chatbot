import express from 'express';
import { getDatabase } from '../database/db.js';

const router = express.Router();

// Get all products (for chatbot)
router.get('/', (req, res) => {
  try {
    const db = getDatabase();
    const products = db.prepare('SELECT * FROM products ORDER BY name').all();
    res.json({ success: true, products });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Sync products from mobile app
router.post('/sync', (req, res) => {
  try {
    const { products, token } = req.body;

    if (!products || !Array.isArray(products)) {
      return res.status(400).json({ success: false, error: 'Invalid products data' });
    }

    const db = getDatabase();

    // Save push token if provided
    if (token) {
      db.prepare('INSERT OR REPLACE INTO push_tokens (token) VALUES (?)').run(token);
    }

    // Replace all products
    db.prepare('DELETE FROM products').run();
    const insert = db.prepare(
      'INSERT INTO products (id, name, price, category, unit) VALUES (?, ?, ?, ?, ?)'
    );

    const insertMany = db.transaction((products) => {
      for (const p of products) {
        insert.run(p.id, p.name, p.price, p.category || 'General', p.unit || 'pcs');
      }
    });

    insertMany(products);

    res.json({ success: true, count: products.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;