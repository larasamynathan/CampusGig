// server/middleware/sanitize.js
function sanitizeValue(val) {
  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }
  if (val && typeof val === "object" && !(val instanceof Date) && !Buffer.isBuffer(val)) {
    const clean = {};
    for (const [key, v] of Object.entries(val)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      clean[key] = sanitizeValue(v);
    }
    return clean;
  }
  return val;
}

function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }
  if (req.params && typeof req.params === "object") {
    req.params = sanitizeValue(req.params);
  }
  if (req.query && typeof req.query === "object") {
    const cleaned = sanitizeValue(req.query);
    try {
      req.query = cleaned;
    } catch {
      // Express 5 req.query getter fallback: mutate keys in place
      for (const key of Object.keys(req.query)) {
        if (key.startsWith("$") || key.includes(".")) {
          delete req.query[key];
        }
      }
    }
  }
  next();
}

module.exports = { sanitizeRequest, sanitizeValue };
