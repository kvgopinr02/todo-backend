const { isValidCode, normalizeCode } = require('../utils/fileStorage');

function validateCodeParam(req, res, next) {
  const normalized = normalizeCode(req.params.code);
  if (!isValidCode(normalized)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid access code format. Expected format: CG-XXXXXX',
    });
  }
  req.userCode = normalized;
  return next();
}

function validateCodeBody(req, res, next) {
  const raw = req.body && req.body.code;
  const normalized = normalizeCode(raw);
  if (!isValidCode(normalized)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid access code format. Expected format: CG-XXXXXX',
    });
  }
  req.userCode = normalized;
  return next();
}

module.exports = {
  validateCodeParam,
  validateCodeBody,
};
