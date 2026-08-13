/**
 * server.js — Entry point for the Policy Management Backend
 *
 * Start:     node server.js
 * Dev mode:  npm run dev   (uses nodemon for auto-restart)
 */

require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');

// Routes & Controllers
const policyRoutes            = require('./routes/policyRoutes');
const supportRoutes           = require('./routes/supportRoutes');
const { getAllPoliciesAdmin }  = require('./controllers/policyController');
const { getAllSupportAdmin }   = require('./controllers/supportController');
const { requireApiKey }       = require('./middleware/authMiddleware');

// ─── App Setup ────────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(helmet());          // Sets secure HTTP headers
app.use(cors());            // Allow cross-origin requests (Flutter, Postman)
app.use(express.json());    // Parse JSON request bodies
app.use(express.urlencoded({ extended: true }));

// ─── Request Logging ──────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));   // Logs: METHOD URL STATUS RESPONSE_TIME
}

// ─── Rate Limiting ────────────────────────────────────────────────────────────
// Protects against brute force / DoS — 100 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'You have exceeded the rate limit. Please try again later.',
  },
});
app.use('/api', limiter);

// ─────────────────────────────────────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// Public routes — used by Flutter (no auth required)
app.use('/api/policies', policyRoutes);
app.use('/api/support',  supportRoutes);

// Admin-only routes — return ALL records including drafts/inactive
app.get('/api/admin/policies', requireApiKey, getAllPoliciesAdmin);
app.get('/api/admin/support',  requireApiKey, getAllSupportAdmin);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Policy backend is running.',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ─── Root ─────────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Policy & Support Management API',
    version: '1.0.0',
    endpoints: {
      public: {
        'GET /api/policies':        'All published policies',
        'GET /api/policies/:type':  'Single published policy (type: privacy | security | terms | cancellation | refund)',
        'GET /api/support':         'Active support contact (email + phone + whatsapp)',
      },
      admin: {
        note:                           'Requires header: x-api-key: <your-admin-api-key>',
        'GET /api/admin/policies':      'All policies (draft + published)',
        'POST /api/policies':           'Create a new policy',
        'PUT /api/policies/:id':        'Update a policy by ID',
        'DELETE /api/policies/:id':     'Delete a policy by ID',
        'GET /api/admin/support':       'All support contacts (active + inactive)',
        'POST /api/support':            'Create a new support contact',
        'PUT /api/support/:id':         'Update support contact by ID',
      },
    },
  });
});

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err.stack);
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong.' : err.message,
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('─────────────────────────────────────────────');
  console.log(`  🚀  Policy Backend running on port ${PORT}`);
  console.log(`  🌍  Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`  📋  API root:    http://localhost:${PORT}/`);
  console.log(`  ❤️   Health:      http://localhost:${PORT}/health`);
  console.log('─────────────────────────────────────────────');
});

module.exports = app; // exported for future testing
