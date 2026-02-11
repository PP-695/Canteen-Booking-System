const express = require('express');
const pool = require('../db');
const router = express.Router();

// GET /canteens - list all canteens
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM Canteen');
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch canteens' });
    }
});

// GET /canteens/:id/menu - list menu items for canteen
router.get('/:id/menu', async (req, res) => {
    const id = req.params.id;
    try {
        const [rows] = await pool.execute('SELECT menuitem_id AS id, name, description, price FROM Menu_items WHERE canteen_id = ?', [id]);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch menu' });
    }
});

module.exports = router;
