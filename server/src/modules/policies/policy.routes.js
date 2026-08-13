const express = require('express');
const router = express.Router();
const policyController = require('./policy.controller');
const { protect } = require('../../shared/middlewares/auth.middleware');

// Public or standard authenticated access to read policies
router.get('/', policyController.getAllPolicies);
router.get('/:policyType', policyController.getPolicyByType);

// Admin-protected endpoint to update policy
router.put('/:policyType', protect, policyController.updatePolicy);

module.exports = router;
