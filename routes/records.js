const express = require('express');
const {
  getDailyRecords,
  upsertDailyRecord,
  getSleepRecords,
  addSleepRecord,
  getMoodRecords,
  addMoodRecord,
} = require('../controllers/recordController');

const router = express.Router({ mergeParams: true });

router.get('/daily-records', getDailyRecords);
router.post('/daily-records', upsertDailyRecord);
router.put('/daily-records', upsertDailyRecord);

router.get('/sleep', getSleepRecords);
router.post('/sleep', addSleepRecord);

router.get('/mood', getMoodRecords);
router.post('/mood', addMoodRecord);

module.exports = router;
