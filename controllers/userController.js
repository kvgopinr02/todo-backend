const { readUserFile, updateUserFile } = require('../utils/fileStorage');

async function getUser(req, res, next) {
  try {
    const user = await readUserFile(req.userCode);
    return res.json({
      success: true,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateUser(req, res, next) {
  try {
    const body = req.body || {};

    const updatedUser = await updateUserFile(req.userCode, (current) => {
      const nextProfile =
        body.profile && typeof body.profile === 'object' && !Array.isArray(body.profile)
          ? { ...(current.profile || {}), ...body.profile }
          : current.profile || {};

      const currentSettings = current.settings || { theme: 'dark' };
      let nextSettings = { ...currentSettings };

      if (body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)) {
        if (body.settings.theme === 'dark' || body.settings.theme === 'light') {
          nextSettings.theme = body.settings.theme;
        }
        if (Array.isArray(body.settings.customSubOptions)) {
          nextSettings.customSubOptions = body.settings.customSubOptions
            .map((item) => (typeof item === 'string' ? item.trim() : ''))
            .filter((item) => item.length > 0 && item.length <= 60)
            .slice(0, 100);
        }
        if (typeof body.settings.dailyGoal === 'number' && Number.isFinite(body.settings.dailyGoal)) {
          nextSettings.dailyGoal = Math.max(1, Math.min(24, body.settings.dailyGoal));
        }
        if (typeof body.settings.sleepGoalHours === 'number' && Number.isFinite(body.settings.sleepGoalHours)) {
          nextSettings.sleepGoalHours = Math.max(1, Math.min(16, body.settings.sleepGoalHours));
        }
      }

      return {
        ...current,
        profile: nextProfile,
        settings: nextSettings,
      };
    });

    return res.json({
      success: true,
      user: updatedUser,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getUser,
  updateUser,
};
