/**
 * supportRoutes.js
 *
 * PUBLIC  routes — used by Flutter (no auth)
 * ADMIN   routes — require x-api-key header
 */

const express = require('express');
const router  = express.Router();

const {
  getSupportContact,
  updateSupportContact,
  createSupportContact,
} = require('../controllers/supportController');

const { requireApiKey } = require('../middleware/authMiddleware');

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC ROUTES  (Flutter — no authentication)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/support
 * Returns the active support contact (email + phone + whatsapp).
 *
 * Flutter usage:
 *   final res = await http.get(Uri.parse('$baseUrl/api/support'));
 *   final support = jsonDecode(res.body)['support'];
 *   // support['email'], support['phone'], support['whatsapp']
 */
router.get('/', getSupportContact);

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN ROUTES  (require x-api-key header)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/support
 * Creates a new support contact record.
 * Body: { label, email, phone, whatsapp? }
 */
router.post('/', requireApiKey, createSupportContact);

/**
 * PUT /api/support/:id
 * Updates an existing support contact by ID.
 * Body: { label?, email?, phone?, whatsapp?, is_active? }
 */
router.put('/:id', requireApiKey, updateSupportContact);

module.exports = router;
