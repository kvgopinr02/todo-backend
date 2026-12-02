const express = require('express');
const { register, login } = require('../controllers/authController');
const { validateCodeBody } = require('../middleware/validateCode');
const { createRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Stricter rate limit for auth endpoints
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Too many authentication attempts. Please wait a few minutes.',
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, validateCodeBody, login);

module.exports = router;
