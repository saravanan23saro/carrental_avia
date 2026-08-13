/**
 * policyController.js
 *
 * Contains all business logic for policy operations:
 *
 * PUBLIC  (uses supabasePublic — anon key, respects RLS):
 *   - getAllPublishedPolicies   GET /api/policies
 *   - getPublishedPolicyByType GET /api/policies/:type
 *
 * ADMIN   (uses supabaseAdmin — service_role key, bypasses RLS):
 *   - createPolicy             POST   /api/policies
 *   - updatePolicy             PUT    /api/policies/:id
 *   - deletePolicy             DELETE /api/policies/:id
 *
 * DB Schema (actual columns):
 *   id, policy_type, title, content, is_published (boolean), created_at, updated_at
 */

const { supabasePublic, supabaseAdmin } = require('../config/supabase');

// Valid policy_type values matching the DB CHECK constraint
const VALID_TYPES = ['privacy', 'security', 'terms', 'cancellation', 'refund'];

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC HANDLERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/policies
 * Returns all policies with status = 'published'.
 * Used by Flutter to load all policy types at once.
 */
const getAllPublishedPolicies = async (req, res) => {
  try {
    const { data, error } = await supabasePublic
      .from('policies')
      .select('id, policy_type, title, content, is_published, updated_at')
      .eq('is_published', true)
      .order('policy_type', { ascending: true });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      count: data.length,
      policies: data,
    });
  } catch (err) {
    console.error('[getAllPublishedPolicies] Error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

/**
 * GET /api/policies/:type
 * Returns a single published policy by its policy_type.
 * :type must be one of: privacy | security | terms | cancellation | refund
 *
 * Flutter usage:
 *   GET /api/policies/privacy  →  { policy_type, title, content, is_published, updated_at }
 */
const getPublishedPolicyByType = async (req, res) => {
  const { type } = req.params;

  // Validate type against allowed values
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: `Invalid policy type "${type}". Must be one of: ${VALID_TYPES.join(', ')}.`,
    });
  }

  try {
    const { data, error } = await supabasePublic
      .from('policies')
      .select('id, policy_type, title, content, is_published, updated_at')
      .eq('policy_type', type)
      .eq('is_published', true)
      .single();

    if (error) {
      // PGRST116 = no rows returned (policy not found or not published)
      if (error.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `No published policy found for type "${type}".`,
        });
      }
      throw error;
    }

    return res.status(200).json({
      success: true,
      policy: data,
    });
  } catch (err) {
    console.error(`[getPublishedPolicyByType] Error for type "${type}":`, err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN HANDLERS  (require x-api-key header via authMiddleware)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/policies
 * Creates a new policy record.
 *
 * Request body:
 *   {
 *     "policy_type": "privacy",
 *     "title":       "Privacy Policy",
 *     "content":     "Full policy text...",
 *     "is_published": true | false   (optional, defaults to false)
 *   }
 */
const createPolicy = async (req, res) => {
  const { policy_type, title, content, is_published = false } = req.body;

  // ── Validate required fields ──────────────────────────────────────────────
  if (!policy_type || !title || !content) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Fields "policy_type", "title", and "content" are required.',
    });
  }

  if (!VALID_TYPES.includes(policy_type)) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: `Invalid policy_type "${policy_type}". Must be one of: ${VALID_TYPES.join(', ')}.`,
    });
  }

  if (typeof is_published !== 'boolean') {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Field "is_published" must be a boolean (true or false).',
    });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('policies')
      .insert([{ policy_type, title, content, is_published }])
      .select()
      .single();

    if (error) {
      // Unique constraint violation: policy_type already exists
      if (error.code === '23505') {
        return res.status(409).json({
          success: false,
          error: 'Conflict',
          message: `A policy with policy_type "${policy_type}" already exists. Use PUT /api/policies/:id to update it.`,
        });
      }
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: `Policy "${policy_type}" created successfully.`,
      policy: data,
    });
  } catch (err) {
    console.error('[createPolicy] Error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

/**
 * PUT /api/policies/:id
 * Updates an existing policy by its numeric ID.
 * Supports partial updates — only provide fields you want to change.
 *
 * Request body (all optional, at least one required):
 *   {
 *     "title":        "Updated Title",
 *     "content":      "Updated content...",
 *     "is_published": true | false
 *   }
 */
const updatePolicy = async (req, res) => {
  const { id } = req.params;
  const { title, content, is_published } = req.body;

  // ── Validate ID ───────────────────────────────────────────────────────────
  const numericId = parseInt(id, 10);
  if (isNaN(numericId) || numericId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Policy ID must be a positive integer.',
    });
  }

  // ── Validate at least one field is provided ───────────────────────────────
  if (!title && !content && is_published === undefined) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Provide at least one field to update: "title", "content", or "is_published".',
    });
  }

  if (is_published !== undefined && typeof is_published !== 'boolean') {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Field "is_published" must be a boolean (true or false).',
    });
  }

  // ── Build update object with only provided fields ─────────────────────────
  const updates = {};
  if (title)                    updates.title        = title;
  if (content)                  updates.content      = content;
  if (is_published !== undefined) updates.is_published = is_published;

  try {
    const { data, error } = await supabaseAdmin
      .from('policies')
      .update(updates)
      .eq('id', numericId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `No policy found with ID ${numericId}.`,
        });
      }
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: `Policy ID ${numericId} updated successfully.`,
      policy: data,
    });
  } catch (err) {
    console.error(`[updatePolicy] Error for ID ${numericId}:`, err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

/**
 * DELETE /api/policies/:id
 * Permanently deletes a policy by its numeric ID.
 * Use with caution — prefer setting is_published=false to unpublish.
 */
const deletePolicy = async (req, res) => {
  const { id } = req.params;

  const numericId = parseInt(id, 10);
  if (isNaN(numericId) || numericId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Policy ID must be a positive integer.',
    });
  }

  try {
    // First check if the record exists
    const { data: existing, error: findError } = await supabaseAdmin
      .from('policies')
      .select('id, policy_type')
      .eq('id', numericId)
      .single();

    if (findError && findError.code === 'PGRST116') {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: `No policy found with ID ${numericId}.`,
      });
    }
    if (findError) throw findError;

    // Perform the deletion
    const { error: deleteError } = await supabaseAdmin
      .from('policies')
      .delete()
      .eq('id', numericId);

    if (deleteError) throw deleteError;

    return res.status(200).json({
      success: true,
      message: `Policy "${existing.policy_type}" (ID: ${numericId}) deleted successfully.`,
    });
  } catch (err) {
    console.error(`[deletePolicy] Error for ID ${numericId}:`, err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: GET ALL (including drafts) — useful for admin dashboards/Postman
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/admin/policies
 * Returns all policies regardless of is_published (unpublished + published).
 * Requires API key. Used for admin tooling or Postman testing.
 */
const getAllPoliciesAdmin = async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('policies')
      .select('*')
      .order('policy_type', { ascending: true });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      count: data.length,
      policies: data,
    });
  } catch (err) {
    console.error('[getAllPoliciesAdmin] Error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

module.exports = {
  getAllPublishedPolicies,
  getPublishedPolicyByType,
  createPolicy,
  updatePolicy,
  deletePolicy,
  getAllPoliciesAdmin,
};
