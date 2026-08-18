import mongoose from 'mongoose';

/**
 * Middleware to sanitize input against NoSQL Injection Attacks.
 * Recursively strips keys starting with '$' or containing '.' from body, query, and params.
 */
export const sanitizeNoSQL = (req, res, next) => {
  const sanitizeInPlace = (obj) => {
    if (!obj || typeof obj !== 'object') return;

    for (const key of Object.keys(obj)) {
      if (key.startsWith('$') || key.includes('.')) {
        console.warn(`[NoSQL Injection Attempt Blocked]: Key '${key}' stripped from request`);
        delete obj[key];
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitizeInPlace(obj[key]);
      }
    }
  };

  if (req.body) sanitizeInPlace(req.body);
  if (req.query) sanitizeInPlace(req.query);
  if (req.params) sanitizeInPlace(req.params);

  next();
};

/**
 * Middleware to validate Mongoose ObjectId parameter formats.
 * Prevents Mongoose CastError 500 crashes when malformed IDs are passed in routes.
 */
export const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const idValue = req.params[paramName];
    if (!idValue) return next();

    // Valid 24-character hexadecimal MongoDB ObjectId
    const isValidMongoId = mongoose.Types.ObjectId.isValid(idValue) && /^[0-9a-fA-F]{24}$/.test(idValue);
    // Custom formatted code (e.g. COMP-001, HND-2026-0001, CERT-2026-0001)
    const isValidCustomCode = /^(COMP|LAP|PRI|PROJ|UPS|BAT|MON|SRV|NET|MOB|PCB|AST|COL|HND|CERT|REC)-\d+$/i.test(idValue);

    if (!isValidMongoId && !isValidCustomCode) {
      return res.status(400).json({
        success: false,
        message: `Invalid resource identifier format '${idValue}'`,
      });
    }
    next();
  };
};
