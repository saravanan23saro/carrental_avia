/**
 * authMiddleware.js
 *
 * Protects admin routes by checking for a valid API key
 * in the `x-api-key` request header.
 *
 * Usage: add `requireApiKey` as middleware before any admin route handler.
 *
 * Example header:
 *   x-api-key: your-strong-random-admin-api-key-here
 */

const requireApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Missing x-api-key header.',
    });
  }

  if (apiKey !== process.env.ADMIN_API_KEY) {
    return res.status(403).json({
      success: false,
      error: 'Forbidden',
      message: 'Invalid API key.',
    });
  }

  // API key is valid — proceed to the route handler
  next();
};

module.exports = { requireApiKey };
