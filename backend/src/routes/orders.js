const express = require('express');
const pool = require('../db');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();

// POST /orders - place an order (user only expected via frontend)
router.post('/', authMiddleware, async (req, res) => {
    const user = req.user;
    if (!user || user.role !== 'user') return res.status(403).json({ error: 'Only users can place orders' });

    const { canteen_id, items } = req.body; // items: [{menuitem_id, quantity}]
    if (!canteen_id || !Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Invalid order data' });

    try {
        const itemsJson = JSON.stringify(items);
        // Call stored procedure to create order and items
        await pool.query('CALL PlaceNewOrder(?, ?, ?)', [user.id, canteen_id, itemsJson]);

        // Fetch the most recent order for this user and canteen
        const [[latest]] = await pool.execute('SELECT order_id FROM `Order` WHERE user_id = ? AND canteen_id = ? ORDER BY created_at DESC LIMIT 1', [user.id, canteen_id]);
        const orderId = latest ? latest.order_id : null;
        res.json({ ok: true, order_id: orderId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to place order' });
    }
});

// GET /orders - list orders for current user, grouped into active and completed
router.get('/', authMiddleware, async (req, res) => {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const sql = `
            SELECT o.order_id, o.canteen_id, c.name AS canteen_name, o.status, o.total_price, o.created_at,
                         oi.orderitem_id, oi.menuitem_id, oi.quantity, oi.subtotal, mi.name AS menu_name, mi.price AS menu_price
            FROM \`Order\` o
            LEFT JOIN Order_items oi ON o.order_id = oi.order_id
            LEFT JOIN Menu_items mi ON oi.menuitem_id = mi.menuitem_id
            LEFT JOIN Canteen c ON o.canteen_id = c.canteen_id
            WHERE o.user_id = ?
            ORDER BY o.created_at DESC, oi.orderitem_id
        `;
        const [rows] = await pool.execute(sql, [user.id]);

        const ordersMap = {};
        for (const r of rows) {
            if (!ordersMap[r.order_id]) {
                ordersMap[r.order_id] = { order_id: r.order_id, canteen_id: r.canteen_id, canteen_name: r.canteen_name, status: r.status, total_price: r.total_price, created_at: r.created_at, items: [] };
            }
            if (r.orderitem_id) {
                ordersMap[r.order_id].items.push({ orderitem_id: r.orderitem_id, menuitem_id: r.menuitem_id, name: r.menu_name, price: r.menu_price, quantity: r.quantity, subtotal: r.subtotal });
            }
        }
        const orders = Object.values(ordersMap);
        const active = orders.filter(o => o.status !== 'Completed');
        const completed = orders.filter(o => o.status === 'Completed');
        res.json({ active, completed });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// GET /orders/:id - get a single order for current user
router.get('/:id', authMiddleware, async (req, res) => {
    const user = req.user;
    const orderId = req.params.id;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const sql = `
            SELECT o.order_id, o.canteen_id, c.name AS canteen_name, o.status, o.total_price, o.created_at,
                         oi.orderitem_id, oi.menuitem_id, oi.quantity, oi.subtotal, mi.name AS menu_name, mi.price AS menu_price
            FROM \`Order\` o
            LEFT JOIN Order_items oi ON o.order_id = oi.order_id
            LEFT JOIN Menu_items mi ON oi.menuitem_id = mi.menuitem_id
            LEFT JOIN Canteen c ON o.canteen_id = c.canteen_id
            WHERE o.order_id = ? AND o.user_id = ?
            ORDER BY oi.orderitem_id
        `;
        const [rows] = await pool.execute(sql, [orderId, user.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
        const base = { order_id: rows[0].order_id, canteen_id: rows[0].canteen_id, canteen_name: rows[0].canteen_name, status: rows[0].status, total_price: rows[0].total_price, created_at: rows[0].created_at, items: [] };
        for (const r of rows) {
            if (r.orderitem_id) base.items.push({ orderitem_id: r.orderitem_id, menuitem_id: r.menuitem_id, name: r.menu_name, price: r.menu_price, quantity: r.quantity, subtotal: r.subtotal });
        }
        res.json(base);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch order' });
    }
});

// POST /orders/:id/cancel - cancel an order if it belongs to the user and is cancellable
router.post('/:id/cancel', authMiddleware, async (req, res) => {
    const user = req.user;
    const orderId = req.params.id;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const [[row]] = await pool.execute('SELECT status FROM `Order` WHERE order_id = ? AND user_id = ?', [orderId, user.id]);
        if (!row) return res.status(404).json({ error: 'Order not found' });
        const status = row.status;
        if (status === 'Completed' || status === 'Cancelled') return res.status(400).json({ error: 'Order cannot be cancelled' });

        await pool.execute('UPDATE `Order` SET status = ? WHERE order_id = ? AND user_id = ?', ['Cancelled', orderId, user.id]);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to cancel order' });
    }
});

module.exports = router;
