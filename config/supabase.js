const { createClient } = require('@supabase/supabase-js');

// ─── Validation ────────────────────────────────────────────────────────────────
const requiredEnvVars = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
];
for (const key of requiredEnvVars) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

/**
 * Public (anon) client — used for READ operations on published policies.
 * This client respects Supabase Row Level Security (RLS).
 * Safe to use in contexts that serve the Flutter app.
 */
const supabasePublic = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

/**
 * Admin (service_role) client — used for WRITE operations (create, update, delete).
 * This key BYPASSES Row Level Security — keep it server-side only.
 * NEVER expose this key to Flutter or any client application.
 */
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

module.exports = { supabasePublic, supabaseAdmin };
