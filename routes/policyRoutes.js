/**
 * policyRoutes.js
 *
 * Defines all policy-related routes and wires them to controller handlers.
 *
 * PUBLIC routes   — no authentication required (Flutter app)
 * ADMIN routes    — require x-api-key header (admin operations)
 */

const express = require('express');
const router = express.Router();

const {
  getAllPublishedPolicies,
  getPublishedPolicyByType,
  createPolicy,
  updatePolicy,
  deletePolicy,
  getAllPoliciesAdmin,
} = require('../controllers/policyController');

const { requireApiKey } = require('../middleware/authMiddleware');

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC ROUTES  (used by Flutter — no authentication)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/policies
 * Returns all published policies.
 *
 * Flutter: fetch all policies in one call (e.g., for a settings screen list)
 */
router.get('/', getAllPublishedPolicies);

/**
 * GET /api/policies/:type
 * Returns a single published policy by type.
 *
 * :type — one of: privacy | security | terms | cancellation | refund
 *
 * Flutter examples:
 *   GET /api/policies/privacy
 *   GET /api/policies/terms
 *   GET /api/policies/cancellation
 */
router.get('/:type', getPublishedPolicyByType);

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN ROUTES  (require x-api-key header)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/admin/policies
 * Returns ALL policies (draft + published) — for admin tooling / Postman.
 * Note: This route is mounted separately in server.js at /api/admin/policies
 */

/**
 * POST /api/policies
 * Creates a new policy.
 *
 * Body: { type, title, content, status? }
 */
router.post('/', requireApiKey, createPolicy);

/**
 * PUT /api/policies/:id
 * Updates an existing policy by ID (partial update supported).
 *
 * Body: { title?, content?, status? }  — at least one field required
 */
router.put('/:id', requireApiKey, updatePolicy);

/**
 * DELETE /api/policies/:id
 * Permanently deletes a policy. Prefer setting status=draft to unpublish.
 */
router.delete('/:id', requireApiKey, deletePolicy);

module.exports = router;
