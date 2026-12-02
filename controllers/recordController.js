const { readUserFile, updateUserFile } = require('../utils/fileStorage');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;
const VALID_STATUSES = new Set(['pending', 'completed', 'missed', 'skipped']);
const VALID_MOODS = new Set(['awful', 'bad', 'neutral', 'good', 'great']);

function validateDate(date) {
  return typeof date === 'string' && DATE_REGEX.test(date.trim());
}

async function getDailyRecords(req, res, next) {
  try {
    const user = await readUserFile(req.userCode);
    let records = user.dailyRecords || [];

    const { date, month } = req.query;
    if (date && DATE_REGEX.test(String(date))) {
      records = records.filter((r) => r.date === date);
    } else if (month && MONTH_REGEX.test(String(month))) {
      records = records.filter((r) => typeof r.date === 'string' && r.date.startsWith(month));
    }

    return res.json({
      success: true,
      dailyRecords: records,
    });
  } catch (error) {
    return next(error);
  }
}

async function upsertDailyRecord(req, res, next) {
  try {
    const body = req.body || {};
    const date = typeof body.date === 'string' ? body.date.trim() : '';
    const taskId = typeof body.taskId === 'string' ? body.taskId.trim() : '';
    const subOptionId =
      typeof body.subOptionId === 'string' && body.subOptionId.trim()
        ? body.subOptionId.trim()
        : null;
    const status = typeof body.status === 'string' ? body.status.trim().toLowerCase() : '';

    if (!validateDate(date)) {
      return res.status(400).json({
        success: false,
        error: 'Valid date (YYYY-MM-DD) is required',
      });
    }

    if (!taskId) {
      return res.status(400).json({
        success: false,
        error: 'taskId is required',
      });
    }

    if (!VALID_STATUSES.has(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status. Allowed: pending, completed, missed, skipped',
      });
    }

    const record = {
      date,
      taskId,
      subOptionId,
      status,
      updatedAt: new Date().toISOString(),
    };

    const updatedUser = await updateUserFile(req.userCode, (current) => {
      const existing = current.dailyRecords || [];
      const idx = existing.findIndex(
        (r) =>
          r.date === date &&
          r.taskId === taskId &&
          (r.subOptionId || null) === (subOptionId || null)
      );

      let nextRecords;
      if (idx >= 0) {
        nextRecords = [...existing];
        nextRecords[idx] = record;
      } else {
        nextRecords = [...existing, record];
      }

      return {
        ...current,
        dailyRecords: nextRecords,
      };
    });

    return res.json({
      success: true,
      record,
      dailyRecords: updatedUser.dailyRecords,
    });
  } catch (error) {
    return next(error);
  }
}

async function getSleepRecords(req, res, next) {
  try {
    const user = await readUserFile(req.userCode);
    const records = [...(user.sleepRecords || [])].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    return res.json({
      success: true,
      sleepRecords: records,
    });
  } catch (error) {
    return next(error);
  }
}

async function addSleepRecord(req, res, next) {
  try {
    const body = req.body || {};
    const date = typeof body.date === 'string' ? body.date.trim() : '';

    if (!validateDate(date)) {
      return res.status(400).json({
        success: false,
        error: 'Valid date (YYYY-MM-DD) is required',
      });
    }

    const durationHours = Number(body.durationHours);
    if (!Number.isFinite(durationHours) || durationHours < 0 || durationHours > 24) {
      return res.status(400).json({
        success: false,
        error: 'durationHours must be between 0 and 24',
      });
    }

    const qualityRaw = body.quality !== undefined ? Number(body.quality) : 3;
    const quality = Number.isFinite(qualityRaw) ? Math.max(1, Math.min(5, Math.round(qualityRaw))) : 3;

    const record = {
      date,
      bedTime: typeof body.bedTime === 'string' ? body.bedTime.trim().slice(0, 10) : '',
      wakeTime: typeof body.wakeTime === 'string' ? body.wakeTime.trim().slice(0, 10) : '',
      durationHours: Math.round(durationHours * 100) / 100,
      quality,
      notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 300) : '',
      updatedAt: new Date().toISOString(),
    };

    const updatedUser = await updateUserFile(req.userCode, (current) => {
      const existing = current.sleepRecords || [];
      const idx = existing.findIndex((r) => r.date === date);
      let nextRecords;
      if (idx >= 0) {
        nextRecords = [...existing];
        nextRecords[idx] = record;
      } else {
        nextRecords = [...existing, record];
      }
      nextRecords.sort((a, b) => b.date.localeCompare(a.date));

      return {
        ...current,
        sleepRecords: nextRecords,
      };
    });

    return res.status(201).json({
      success: true,
      record,
      sleepRecords: updatedUser.sleepRecords,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMoodRecords(req, res, next) {
  try {
    const user = await readUserFile(req.userCode);
    const records = [...(user.moodRecords || [])].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    return res.json({
      success: true,
      moodRecords: records,
    });
  } catch (error) {
    return next(error);
  }
}

async function addMoodRecord(req, res, next) {
  try {
    const body = req.body || {};
    const date = typeof body.date === 'string' ? body.date.trim() : '';

    if (!validateDate(date)) {
      return res.status(400).json({
        success: false,
        error: 'Valid date (YYYY-MM-DD) is required',
      });
    }

    const mood = typeof body.mood === 'string' ? body.mood.trim().toLowerCase() : '';
    if (!VALID_MOODS.has(mood)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid mood. Allowed: awful, bad, neutral, good, great',
      });
    }

    const energyRaw = body.energy !== undefined ? Number(body.energy) : 3;
    const energy = Number.isFinite(energyRaw) ? Math.max(1, Math.min(5, Math.round(energyRaw))) : 3;

    const tags = Array.isArray(body.tags)
      ? body.tags
          .map((t) => (typeof t === 'string' ? t.trim() : ''))
          .filter(Boolean)
          .slice(0, 10)
      : [];

    const record = {
      date,
      mood,
      energy,
      tags,
      note: typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '',
      updatedAt: new Date().toISOString(),
    };

    const updatedUser = await updateUserFile(req.userCode, (current) => {
      const existing = current.moodRecords || [];
      const idx = existing.findIndex((r) => r.date === date);
      let nextRecords;
      if (idx >= 0) {
        nextRecords = [...existing];
        nextRecords[idx] = record;
      } else {
        nextRecords = [...existing, record];
      }
      nextRecords.sort((a, b) => b.date.localeCompare(a.date));

      return {
        ...current,
        moodRecords: nextRecords,
      };
    });

    return res.status(201).json({
      success: true,
      record,
      moodRecords: updatedUser.moodRecords,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getDailyRecords,
  upsertDailyRecord,
  getSleepRecords,
  addSleepRecord,
  getMoodRecords,
  addMoodRecord,
};
