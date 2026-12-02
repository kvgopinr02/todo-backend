const express = require('express');
const { getUser, updateUser } = require('../controllers/userController');
const { validateCodeParam } = require('../middleware/validateCode');
const taskRoutes = require('./tasks');
const recordRoutes = require('./records');

const router = express.Router();

// Explicitly block listing all users
router.get('/', (req, res) => {
  res.status(403).json({
    success: false,
    error: 'User listing is disabled for privacy.',
  });
});

router.get('/:code', validateCodeParam, getUser);
router.put('/:code', validateCodeParam, updateUser);

router.use('/:code/tasks', validateCodeParam, taskRoutes);
router.use('/:code', validateCodeParam, recordRoutes);

module.exports = router;
