const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');
const { generateToken } = require('../middleware/auth');

const router = express.Router();

// Register endpoint: role must be 'user' or 'owner'
router.post('/register', async (req, res) => {
    const { role, name, email, phone, password } = req.body;
    if (!role || !['user', 'owner'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
    if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
    try {
        const hashed = await bcrypt.hash(password, 10);
        if (role === 'user') {
            const [result] = await pool.execute('INSERT INTO Customer (name, email, phone, password) VALUES (?, ?, ?, ?)', [name, email, phone, hashed]);
            const id = result.insertId;
            const token = generateToken({ id, role: 'user' });
            res.cookie('token', token, { httpOnly: true });
            return res.json({ id, role: 'user', name });
        } else {
            const [result] = await pool.execute('INSERT INTO Owner (name, mail, phone, password) VALUES (?, ?, ?, ?)', [name, email, phone, hashed]);
            const id = result.insertId;
            const token = generateToken({ id, role: 'owner' });
            res.cookie('token', token, { httpOnly: true });
            return res.json({ id, role: 'owner', name });
        }
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'Registration failed' });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { role, email, password } = req.body;
    if (!role || !['user', 'owner'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
    try {
        if (role === 'user') {
            const [rows] = await pool.execute('SELECT * FROM Customer WHERE email = ?', [email]);
            const user = rows[0];
            if (!user) return res.status(400).json({ error: 'Invalid credentials' });
            const ok = await bcrypt.compare(password, user.password);
            if (!ok) return res.status(400).json({ error: 'Invalid credentials' });
            const token = generateToken({ id: user.user_id, role: 'user' });
            res.cookie('token', token, { httpOnly: true });
            return res.json({ id: user.user_id, role: 'user', name: user.name });
        } else {
            const [rows] = await pool.execute('SELECT * FROM Owner WHERE mail = ?', [email]);
            const owner = rows[0];
            if (!owner) return res.status(400).json({ error: 'Invalid credentials' });
            const ok = await bcrypt.compare(password, owner.password);
            if (!ok) return res.status(400).json({ error: 'Invalid credentials' });
            const token = generateToken({ id: owner.owner_id, role: 'owner' });
            res.cookie('token', token, { httpOnly: true });
            return res.json({ id: owner.owner_id, role: 'owner', name: owner.name });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Logout
router.post('/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ ok: true });
});

// GET /logout-redirect - clear cookie and redirect to frontend login page
router.get('/logout-redirect', (req, res) => {
    res.clearCookie('token');
    const frontend = process.env.FRONTEND_URL || 'http://localhost:5173'
    return res.redirect(frontend + '/login')
});

// Get current user
router.get('/me', async (req, res) => {
    const token = req.cookies && req.cookies.token;
    if (!token) return res.json({ user: null });
    try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
        if (decoded.role === 'user') {
            const [rows] = await pool.execute('SELECT user_id AS id, name, email, phone FROM Customer WHERE user_id = ?', [decoded.id]);
            return res.json({ user: rows[0] || null, role: 'user' });
        } else {
            const [rows] = await pool.execute('SELECT owner_id AS id, name, mail as email, phone FROM Owner WHERE owner_id = ?', [decoded.id]);
            return res.json({ user: rows[0] || null, role: 'owner' });
        }
    } catch (err) {
        return res.json({ user: null });
    }
});

// Update current user's profile
router.put('/me', async (req, res) => {
    const token = req.cookies && req.cookies.token;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
        const { name, phone, email, password } = req.body;
        const bcrypt = require('bcrypt');
        if (decoded.role === 'user') {
            // build update
            const updates = [];
            const params = [];
            if (name) { updates.push('name = ?'); params.push(name); }
            if (email) { updates.push('email = ?'); params.push(email); }
            if (phone) { updates.push('phone = ?'); params.push(phone); }
            if (password) { const hashed = await bcrypt.hash(password, 10); updates.push('password = ?'); params.push(hashed); }
            if (updates.length === 0) return res.json({ ok: true });
            params.push(decoded.id);
            await pool.execute(`UPDATE Customer SET ${updates.join(', ')} WHERE user_id = ?`, params);
            return res.json({ ok: true });
        } else {
            const updates = [];
            const params = [];
            if (name) { updates.push('name = ?'); params.push(name); }
            if (email) { updates.push('mail = ?'); params.push(email); }
            if (phone) { updates.push('phone = ?'); params.push(phone); }
            if (password) { const hashed = await bcrypt.hash(password, 10); updates.push('password = ?'); params.push(hashed); }
            if (updates.length === 0) return res.json({ ok: true });
            params.push(decoded.id);
            await pool.execute(`UPDATE Owner SET ${updates.join(', ')} WHERE owner_id = ?`, params);
            return res.json({ ok: true });
        }
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to update profile' });
    }
});

module.exports = router;
