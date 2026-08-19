/**
 * Enquiries — contact form submissions from the public portfolio site.
 *
 *   POST   /api/enquiries        create (public, called by portfolio/main.js)
 *   GET    /api/enquiries        list, newest first, optional ?status=
 *   PATCH  /api/enquiries/:id    update status as the enquiry is worked
 */
const express = require('express');
const router = express.Router();
const { getDb } = require('../db/connection');

const VALID_STATUSES = ['new', 'contacted', 'quoted', 'closed'];
const VALID_TYPES = ['wardrobe', 'tv_unit', 'kitchen_module', 'multiple', 'other'];

const LIMITS = { name: 120, phone: 40, email: 160, city: 120, message: 2000 };

/** Trim a value to a string, or null when empty. */
function clean(value, max) {
    if (value === undefined || value === null) return null;
    const str = String(value).trim();
    if (!str) return null;
    return str.slice(0, max);
}

// ── POST /api/enquiries — Record an enquiry ──
router.post('/', (req, res) => {
    const db = getDb();
    const { name, phone, email, project_type, city, message } = req.body || {};

    const cleaned = {
        name: clean(name, LIMITS.name),
        phone: clean(phone, LIMITS.phone),
        email: clean(email, LIMITS.email),
        city: clean(city, LIMITS.city),
        message: clean(message, LIMITS.message),
        project_type: clean(project_type, 40),
    };

    if (!cleaned.name) {
        return res.status(400).json({ success: false, error: 'name is required' });
    }
    if (!cleaned.phone) {
        return res.status(400).json({ success: false, error: 'phone is required' });
    }
    if (!cleaned.message) {
        return res.status(400).json({ success: false, error: 'message is required' });
    }
    if (cleaned.project_type && !VALID_TYPES.includes(cleaned.project_type)) {
        cleaned.project_type = 'other';
    }

    const result = db.prepare(`
        INSERT INTO enquiries (name, phone, email, project_type, city, message)
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(cleaned.name, cleaned.phone, cleaned.email, cleaned.project_type, cleaned.city, cleaned.message);

    const enquiry = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: enquiry });
});

// ── GET /api/enquiries — List enquiries ──
router.get('/', (req, res) => {
    const db = getDb();
    const { status } = req.query;

    let sql = 'SELECT * FROM enquiries';
    const params = [];
    if (status) {
        if (!VALID_STATUSES.includes(status)) {
            return res.status(400).json({ success: false, error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
        }
        sql += ' WHERE status = ?';
        params.push(status);
    }
    sql += ' ORDER BY created_at DESC, id DESC';

    res.json({ success: true, data: db.prepare(sql).all(...params) });
});

// ── PATCH /api/enquiries/:id — Update status ──
router.patch('/:id', (req, res) => {
    const db = getDb();
    const { status } = req.body || {};

    if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
    }

    const result = db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(status, req.params.id);
    if (result.changes === 0) {
        return res.status(404).json({ success: false, error: 'Enquiry not found' });
    }

    res.json({ success: true, data: db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id) });
});

module.exports = router;
