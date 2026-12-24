// Only a signed-in admin may change anything. Same check as routes/news.js, staff.js and media.js.
module.exports = function requireAdmin(req, res, next) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader || !cookieHeader.includes('admin_token=authenticated')) {
    return res.status(401).json({ error: 'Unauthorized: Admin access required.' });
  }
  next();
};
