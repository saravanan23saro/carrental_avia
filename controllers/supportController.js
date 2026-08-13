/**
 * supportController.js
 *
 * Handles all operations for the Support Contact info:
 *
 * PUBLIC:
 *   - getSupportContact    GET /api/support
 *
 * ADMIN:
 *   - updateSupportContact PUT /api/support/:id
 *   - getAllSupportAdmin    GET /api/admin/support
 */

const { supabasePublic, supabaseAdmin } = require('../config/supabase');

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC HANDLER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/support
 * Returns the active support contact details (email + phone).
 * Used by Flutter to display the Support page.
 *
 * Response:
 *   {
 *     "success": true,
 *     "support": {
 *       "id": 1,
 *       "label": "Customer Support",
 *       "email": "support@yourapp.com",
 *       "phone": "+91-XXXXXXXXXX",
 *       "whatsapp": "+91-XXXXXXXXXX",
 *       "updated_at": "2026-08-13T..."
 *     }
 *   }
 */
const getSupportContact = async (req, res) => {
  try {
    const { data, error } = await supabasePublic
      .from('support_contact')
      .select('id, label, email, phone, whatsapp, updated_at')
      .eq('is_active', true)
      .order('id', { ascending: true })
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'No active support contact configured yet.',
        });
      }
      throw error;
    }

    return res.status(200).json({
      success: true,
      support: data,
    });
  } catch (err) {
    console.error('[getSupportContact] Error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN HANDLERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/admin/support
 * Returns all support contact records (active + inactive).
 * Requires API key.
 */
const getAllSupportAdmin = async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('support_contact')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      count: data.length,
      support_contacts: data,
    });
  } catch (err) {
    console.error('[getAllSupportAdmin] Error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

/**
 * PUT /api/support/:id
 * Updates the support contact details by ID.
 * Supports partial update — only provide fields you want to change.
 *
 * Request body (all optional, at least one required):
 *   {
 *     "label":     "Customer Support",
 *     "email":     "support@yourapp.com",
 *     "phone":     "+91-XXXXXXXXXX",
 *     "whatsapp":  "+91-XXXXXXXXXX",
 *     "is_active": true
 *   }
 */
const updateSupportContact = async (req, res) => {
  const { id } = req.params;
  const { label, email, phone, whatsapp, is_active } = req.body;

  // ── Validate ID ───────────────────────────────────────────────────────────
  const numericId = parseInt(id, 10);
  if (isNaN(numericId) || numericId <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Support contact ID must be a positive integer.',
    });
  }

  // ── Validate at least one field provided ──────────────────────────────────
  if (
    label === undefined &&
    email === undefined &&
    phone === undefined &&
    whatsapp === undefined &&
    is_active === undefined
  ) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message:
        'Provide at least one field to update: "label", "email", "phone", "whatsapp", or "is_active".',
    });
  }

  // ── Validate email format if provided ─────────────────────────────────────
  if (email !== undefined) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: 'Invalid email format.',
      });
    }
  }

  // ── Build partial update object ───────────────────────────────────────────
  const updates = {};
  if (label     !== undefined) updates.label     = label;
  if (email     !== undefined) updates.email     = email;
  if (phone     !== undefined) updates.phone     = phone;
  if (whatsapp  !== undefined) updates.whatsapp  = whatsapp;
  if (is_active !== undefined) updates.is_active = is_active;

  try {
    const { data, error } = await supabaseAdmin
      .from('support_contact')
      .update(updates)
      .eq('id', numericId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `No support contact found with ID ${numericId}.`,
        });
      }
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: `Support contact ID ${numericId} updated successfully.`,
      support: data,
    });
  } catch (err) {
    console.error(`[updateSupportContact] Error for ID ${numericId}:`, err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

/**
 * POST /api/support
 * Creates a new support contact record.
 * (Normally you'd only ever have one, but this allows adding more channels)
 *
 * Request body:
 *   {
 *     "label":    "Customer Support",
 *     "email":    "support@yourapp.com",
 *     "phone":    "+91-XXXXXXXXXX",
 *     "whatsapp": "+91-XXXXXXXXXX"   (optional)
 *   }
 */
const createSupportContact = async (req, res) => {
  const { label, email, phone, whatsapp } = req.body;

  // ── Validate required fields ──────────────────────────────────────────────
  if (!label || !email || !phone) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Fields "label", "email", and "phone" are required.',
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Invalid email format.',
    });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('support_contact')
      .insert([{ label, email, phone, whatsapp: whatsapp || null }])
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      message: 'Support contact created successfully.',
      support: data,
    });
  } catch (err) {
    console.error('[createSupportContact] Error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message,
    });
  }
};

module.exports = {
  getSupportContact,
  getAllSupportAdmin,
  updateSupportContact,
  createSupportContact,
};
