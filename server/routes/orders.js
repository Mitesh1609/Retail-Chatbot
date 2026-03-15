import express from 'express';
import { getDatabase } from '../database/db.js';
import { parseOrder } from '../groq.js';
import { sendPushNotification } from '../push.js';

const router = express.Router();

// Chat endpoint — parses message and returns response
router.post('/chat', async (req, res) => {
  try {
    const { message, customerName, customerPhone, customerLanguage } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'Message required' });
    }

    const db = getDatabase();
    const products = db.prepare('SELECT * FROM products ORDER BY name').all();

    if (products.length === 0) {
      return res.json({
        success: true,
        type: 'chat',
        reply: 'Sorry, our product catalog is currently unavailable. Please try again later!'
      });
    }

    // Parse message with Groq
    const parsed = await parseOrder(message, products, customerLanguage || 'English');

    if (parsed.type === 'catalog') {
      return res.json({ success: true, type: 'catalog', products });
    }

    if (parsed.type === 'chat') {
      return res.json({ success: true, type: 'chat', reply: parsed.reply });
    }

    if (parsed.type === 'order') {
      if (parsed.items.length === 0) {
        return res.json({
          success: true,
          type: 'chat',
          reply: parsed.notFound?.length > 0
            ? `Sorry, I couldn't find: ${parsed.notFound.join(', ')}. Please check our catalog!`
            : 'I could not understand your order. Please try again!'
        });
      }

      // Calculate total
      const total = parsed.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

      return res.json({
        success: true,
        type: 'order',
        items: parsed.items,
        notFound: parsed.notFound || [],
        total,
      });
    }

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Confirm order
router.post('/confirm', async (req, res) => {
  try {
    const { customerName, customerPhone, items, totalAmount } = req.body;

    if (!customerName || !customerPhone || !items || !totalAmount) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const db = getDatabase();

    // Generate order number
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const orderNumber = `${yy}-${mm}-${dd}/${hh}:${min}`;

    // Save order
    db.prepare(`
      INSERT INTO orders (order_number, customer_name, customer_phone, items, total_amount)
      VALUES (?, ?, ?, ?, ?)
    `).run(orderNumber, customerName, customerPhone, JSON.stringify(items), totalAmount);

    // Send push notification to mobile app
    const tokens = db.prepare('SELECT token FROM push_tokens').all();
    for (const { token } of tokens) {
      await sendPushNotification(
        token,
        '🛒 New Online Order!',
        `${customerName} ordered ₹${totalAmount.toFixed(2)}`,
        { orderNumber, screen: 'Orders' }
      );
    }

    res.json({ success: true, orderNumber });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all orders (for mobile app)
router.get('/', (req, res) => {
  try {
    const db = getDatabase();
    const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    const parsed = orders.map(o => ({ ...o, items: JSON.parse(o.items) }));
    res.json({ success: true, orders: parsed });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update order status
router.patch('/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    const db = getDatabase();
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;