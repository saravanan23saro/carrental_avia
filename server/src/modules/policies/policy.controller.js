const { supabase } = require('../../config/supabase');

const ALLOWED_POLICY_TYPES = ['privacy', 'terms', 'cancellation', 'refund', 'security'];

/**
 * Get all policies from Supabase policies table
 */
const getAllPolicies = async (req, res, next) => {
  try {
    const { data: policies, error } = await supabase
      .from('policies')
      .select('*')
      .order('id', { ascending: true });

    if (error) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch policies from database',
        error: error.message
      });
    }

    return res.status(200).json({
      success: true,
      policies: policies || [],
      data: policies || []
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single policy by policy_type
 */
const getPolicyByType = async (req, res, next) => {
  try {
    const { policyType } = req.params;
    const normalizedType = (policyType || '').toLowerCase().trim();

    if (!ALLOWED_POLICY_TYPES.includes(normalizedType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid policy type: '${policyType}'. Allowed types: ${ALLOWED_POLICY_TYPES.join(', ')}`
      });
    }

    const { data: policy, error } = await supabase
      .from('policies')
      .select('*')
      .eq('policy_type', normalizedType)
      .single();

    if (error || !policy) {
      return res.status(404).json({
        success: false,
        message: `Policy not found for type: ${normalizedType}`
      });
    }

    return res.status(200).json({
      success: true,
      policy: policy,
      data: policy
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing policy by policy_type
 */
const updatePolicy = async (req, res, next) => {
  try {
    const { policyType } = req.params;
    const normalizedType = (policyType || '').toLowerCase().trim();

    if (!ALLOWED_POLICY_TYPES.includes(normalizedType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid policy type: '${policyType}'. Allowed types: ${ALLOWED_POLICY_TYPES.join(', ')}`
      });
    }

    // Support payload as { content: '...' } or { content, is_published, title } or raw string
    let content = req.body?.content;
    let is_published = req.body?.is_published;
    let title = req.body?.title;

    if (typeof req.body === 'string') {
      content = req.body;
    }

    // Content validation
    if (content !== undefined) {
      if (typeof content !== 'string' || content.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Policy content cannot be empty'
        });
      }
    }

    // Build update object
    const updatePayload = {
      updated_at: new Date().toISOString()
    };

    if (content !== undefined) {
      updatePayload.content = content.trim();
    }

    if (is_published !== undefined) {
      updatePayload.is_published = Boolean(is_published);
    }

    if (title !== undefined && typeof title === 'string' && title.trim().length > 0) {
      updatePayload.title = title.trim();
    }

    const { data: updatedPolicy, error } = await supabase
      .from('policies')
      .update(updatePayload)
      .eq('policy_type', normalizedType)
      .select('*')
      .single();

    if (error) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update policy in database',
        error: error.message
      });
    }

    if (!updatedPolicy) {
      return res.status(404).json({
        success: false,
        message: `Policy record not found for type: ${normalizedType}`
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Policy updated successfully',
      policy: updatedPolicy,
      data: updatedPolicy
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllPolicies,
  getPolicyByType,
  updatePolicy,
  ALLOWED_POLICY_TYPES
};
