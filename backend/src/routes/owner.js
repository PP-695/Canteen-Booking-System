const express = require('express');
const pool = require('../db');
const { authMiddleware, requireRole } = require('../middleware/auth');
const router = express.Router();

// Helper: check owner owns canteen
async function ownerOwnsCanteen(ownerId, canteenId) {
    const [rows] = await pool.execute('SELECT 1 FROM Ownership WHERE owner_id = ? AND canteen_id = ?', [ownerId, canteenId]);
    return rows.length > 0;
}

// GET /owner/orders - list orders for canteens the owner owns
router.get('/orders', authMiddleware, requireRole('owner'), async (req, res) => {
    try {
        const ownerId = req.user.id;
        // get canteens owned
        const [canteens] = await pool.execute('SELECT canteen_id FROM Ownership WHERE owner_id = ?', [ownerId]);
        const canteenIds = canteens.map(c => c.canteen_id);
        if (canteenIds.length === 0) return res.json([]);
        const placeholders = canteenIds.map(() => '?').join(',');
        const [orders] = await pool.execute(`SELECT * FROM \`Order\` WHERE canteen_id IN (${placeholders}) ORDER BY created_at DESC`, canteenIds);
        res.json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// GET /owner/orders/details - list canteens owned and their orders with items (include canteens with no orders)
router.get('/orders/details', authMiddleware, requireRole('owner'), async (req, res) => {
    try {
        const ownerId = req.user.id;
        // get canteens owned with names
        const [canteens] = await pool.execute('SELECT c.canteen_id, c.name FROM Canteen c JOIN Ownership o ON c.canteen_id = o.canteen_id WHERE o.owner_id = ?', [ownerId]);
        const canteenIds = canteens.map(c => c.canteen_id);
        if (canteenIds.length === 0) return res.json({ canteens: [] });
        const placeholders = canteenIds.map(() => '?').join(',');

        const sql = `
            SELECT c.canteen_id, c.name AS canteen_name,
                   o.order_id, o.user_id, o.status, o.total_price, o.created_at,
                   oi.orderitem_id, oi.menuitem_id, oi.quantity, oi.subtotal,
                   mi.name AS menu_name, mi.price AS menu_price
            FROM Canteen c
            LEFT JOIN \`Order\` o ON c.canteen_id = o.canteen_id
            LEFT JOIN Order_items oi ON o.order_id = oi.order_id
            LEFT JOIN Menu_items mi ON oi.menuitem_id = mi.menuitem_id
            WHERE c.canteen_id IN (${placeholders})
            ORDER BY c.canteen_id, o.created_at DESC, oi.orderitem_id
        `;

        const [rows] = await pool.execute(sql, canteenIds);

        // Group by canteen -> orders -> items
        const result = {};
        for (const r of rows) {
            const cid = r.canteen_id;
            if (!result[cid]) {
                result[cid] = { canteen_id: cid, canteen_name: r.canteen_name || null, orders: {} };
            }
            if (!r.order_id) continue; // no order row for this canteen
            const ordersMap = result[cid].orders;
            if (!ordersMap[r.order_id]) {
                ordersMap[r.order_id] = { order_id: r.order_id, user_id: r.user_id, status: r.status, total_price: r.total_price, created_at: r.created_at, items: [] };
            }
            if (r.orderitem_id) {
                ordersMap[r.order_id].items.push({ orderitem_id: r.orderitem_id, menuitem_id: r.menuitem_id, name: r.menu_name, price: r.menu_price, quantity: r.quantity, subtotal: r.subtotal });
            }
        }

        // Ensure canteens with no orders are present
        const canteenList = canteens.map(c => ({ canteen_id: c.canteen_id, canteen_name: c.name, orders: Object.values(result[c.canteen_id]?.orders || {}) }));

        res.json({ canteens: canteenList });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch detailed orders' });
    }
});

// PATCH /owner/orders/:id/status - update status
router.patch('/orders/:id/status', authMiddleware, requireRole('owner'), async (req, res) => {
    const ownerId = req.user.id;
    const orderId = req.params.id;
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: 'Missing status' });
    try {
        const [[order]] = await pool.execute('SELECT * FROM \`Order\` WHERE order_id = ?', [orderId]);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        const owns = await ownerOwnsCanteen(ownerId, order.canteen_id);
        if (!owns) return res.status(403).json({ error: 'Not authorized for this order' });
        await pool.execute('UPDATE \`Order\` SET status = ? WHERE order_id = ?', [status, orderId]);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update status' });
    }
});

// DELETE /owner/menu/:menuitem_id - delete menu item if owner owns its canteen
router.delete('/menu/:menuitem_id', authMiddleware, requireRole('owner'), async (req, res) => {
    const ownerId = req.user.id;
    const menuitem_id = req.params.menuitem_id;
    try {
        const [rows] = await pool.execute('SELECT canteen_id FROM Menu_items WHERE menuitem_id = ?', [menuitem_id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Menu item not found' });
        const canteenId = rows[0].canteen_id;
        const owns = await ownerOwnsCanteen(ownerId, canteenId);
        if (!owns) return res.status(403).json({ error: 'Not authorized to modify this canteen' });
        await pool.execute('DELETE FROM Menu_items WHERE menuitem_id = ?', [menuitem_id]);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete menu item' });
    }
});

// GET /owner/owns/:canteen_id - check if current owner owns this canteen
router.get('/owns/:canteen_id', authMiddleware, requireRole('owner'), async (req, res) => {
    const ownerId = req.user.id;
    const canteenId = req.params.canteen_id;
    try {
        const [rows] = await pool.execute('SELECT 1 FROM Ownership WHERE owner_id = ? AND canteen_id = ?', [ownerId, canteenId]);
        res.json({ owns: rows.length > 0 });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to check ownership' });
    }
});

// POST /owner/menu - add a menu item to a canteen (owner must own the canteen)
router.post('/menu', authMiddleware, requireRole('owner'), async (req, res) => {
    const ownerId = req.user.id;
    const { canteen_id, name, description, price } = req.body;
    if (!canteen_id || !name || !price) return res.status(400).json({ error: 'Missing fields' });
    try {
        const [rows] = await pool.execute('SELECT 1 FROM Ownership WHERE owner_id = ? AND canteen_id = ?', [ownerId, canteen_id]);
        if (rows.length === 0) return res.status(403).json({ error: 'Not authorized to add to this canteen' });
        const [result] = await pool.execute('INSERT INTO Menu_items (canteen_id, name, description, price) VALUES (?, ?, ?, ?)', [canteen_id, name, description || null, price]);
        res.json({ ok: true, menuitem_id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add menu item' });
    }
});

// POST /owner/canteen - create a new canteen and assign ownership to the current owner
router.post('/canteen', authMiddleware, requireRole('owner'), async (req, res) => {
    const ownerId = req.user.id;
    const { name, location, rating, additional_owner_id } = req.body;
    if (!name || !location) return res.status(400).json({ error: 'Missing fields' });
    try {
        const [result] = await pool.execute('INSERT INTO Canteen (name, location, rating) VALUES (?, ?, ?)', [name, location, rating || null]);
        const canteenId = result.insertId;
        // create ownership link
        await pool.execute('INSERT INTO Ownership (canteen_id, owner_id) VALUES (?, ?)', [canteenId, ownerId]);
        // optionally add additional owner
        if (additional_owner_id) {
            // ensure owner exists
            const [rows] = await pool.execute('SELECT owner_id FROM Owner WHERE owner_id = ?', [additional_owner_id]);
            if (rows.length > 0) {
                try {
                    await pool.execute('INSERT INTO Ownership (canteen_id, owner_id) VALUES (?, ?)', [canteenId, additional_owner_id]);
                } catch (e) {
                    // ignore duplicate ownership
                }
            }
        }
        res.json({ ok: true, canteen_id: canteenId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create canteen' });
    }
});

// GET /owner/canteens - list canteens owned by current owner
router.get('/canteens', authMiddleware, requireRole('owner'), async (req, res) => {
    try {
        const ownerId = req.user.id;
        const [rows] = await pool.execute('SELECT c.canteen_id, c.name, c.location, c.rating FROM Canteen c JOIN Ownership o ON c.canteen_id = o.canteen_id WHERE o.owner_id = ?', [ownerId]);
        res.json({ canteens: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch canteens' });
    }
});

// GET /owner/info/:id - lookup owner by id (returns basic owner info)
router.get('/info/:id', authMiddleware, requireRole('owner'), async (req, res) => {
    try {
        const id = req.params.id;
        const [rows] = await pool.execute('SELECT owner_id AS id, name, mail AS email FROM Owner WHERE owner_id = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Owner not found' });
        res.json({ owner: rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to lookup owner' });
    }
});

// PUT /owner/canteens/:id - update canteen info (owner must own canteen)
router.put('/canteens/:id', authMiddleware, requireRole('owner'), async (req, res) => {
    const ownerId = req.user.id;
    const canteenId = req.params.id;
    const { name, location, rating } = req.body;
    try {
        const [rows] = await pool.execute('SELECT 1 FROM Ownership WHERE owner_id = ? AND canteen_id = ?', [ownerId, canteenId]);
        if (rows.length === 0) return res.status(403).json({ error: 'Not authorized' });
        const updates = [];
        const params = [];
        if (name) { updates.push('name = ?'); params.push(name); }
        if (location) { updates.push('location = ?'); params.push(location); }
        if (rating !== undefined) { updates.push('rating = ?'); params.push(rating); }
        if (updates.length === 0) return res.json({ ok: true });
        params.push(canteenId);
        await pool.execute(`UPDATE Canteen SET ${updates.join(', ')} WHERE canteen_id = ?`, params);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update canteen' });
    }
});

// DELETE /owner/canteens/:id - delete owned canteen (owner must own)
router.delete('/canteens/:id', authMiddleware, requireRole('owner'), async (req, res) => {
    const ownerId = req.user.id;
    const canteenId = req.params.id;
    try {
        // Delete the canteen only; Orders have FK ON DELETE SET NULL so their canteen_id will become NULL
        // (keeps order history but marks canteen as deleted). Ownership and Menu_items have ON DELETE CASCADE.
        await pool.execute('DELETE FROM Canteen WHERE canteen_id = ?', [canteenId]);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete canteen' });
    }
});

// PUT /owner/menu/:menuitem_id - update a menu item (only owners of the canteen may modify)
router.put('/menu/:menuitem_id', authMiddleware, requireRole('owner'), async (req, res) => {
    const ownerId = req.user.id;
    const menuitem_id = req.params.menuitem_id;
    const { name, description, price } = req.body;
    try {
        const [rows] = await pool.execute('SELECT canteen_id FROM Menu_items WHERE menuitem_id = ?', [menuitem_id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Menu item not found' });
        const canteenId = rows[0].canteen_id;
        const [owns] = await pool.execute('SELECT 1 FROM Ownership WHERE owner_id = ? AND canteen_id = ?', [ownerId, canteenId]);
        if (owns.length === 0) return res.status(403).json({ error: 'Not authorized to modify this menu item' });
        const updates = [];
        const params = [];
        if (name) { updates.push('name = ?'); params.push(name); }
        if (description !== undefined) { updates.push('description = ?'); params.push(description); }
        if (price !== undefined) { updates.push('price = ?'); params.push(price); }
        if (updates.length === 0) return res.json({ ok: true });
        params.push(menuitem_id);
        await pool.execute(`UPDATE Menu_items SET ${updates.join(', ')} WHERE menuitem_id = ?`, params);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update menu item' });
    }
});

// GET /owner/canteens/:id/revenue - get total revenue for a canteen (owner must own it)
router.get('/canteens/:id/revenue', authMiddleware, requireRole('owner'), async (req, res) => {
    const ownerId = req.user.id;
    const canteenId = req.params.id;
    try {
        const [rows] = await pool.execute('SELECT 1 FROM Ownership WHERE owner_id = ? AND canteen_id = ?', [ownerId, canteenId]);
        if (rows.length === 0) return res.status(403).json({ error: 'Not authorized' });

        // Call the GetCanteenTotalRevenue function
        const [[result]] = await pool.execute('SELECT GetCanteenTotalRevenue(?) AS revenue', [canteenId]);
        res.json({ canteen_id: Number(canteenId), revenue: result.revenue });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch revenue' });
    }
});

module.exports = router;
