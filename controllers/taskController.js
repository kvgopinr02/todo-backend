const crypto = require('crypto');
const { readUserFile, updateUserFile } = require('../utils/fileStorage');

const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);
const VALID_FREQUENCIES = new Set(['daily', 'weekdays', 'weekends', 'custom', 'once']);
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function createId(prefix) {
  return `${prefix}${crypto.randomBytes(4).toString('hex')}`;
}

function sanitizeSubOptions(subOptions) {
  if (!Array.isArray(subOptions)) return [];

  return subOptions
    .filter((sub) => sub && typeof sub === 'object')
    .map((sub) => {
      const name = typeof sub.name === 'string' ? sub.name.trim() : '';
      if (!name) return null;

      const cleaned = {
        id: typeof sub.id === 'string' && sub.id.trim() ? sub.id.trim() : createId('sub_'),
        name: name.slice(0, 80),
      };

      if (typeof sub.startTime === 'string' && TIME_REGEX.test(sub.startTime.trim())) {
        cleaned.startTime = sub.startTime.trim();
      } else if (sub.startTime) {
        cleaned.startTime = '';
      }

      if (typeof sub.endTime === 'string' && TIME_REGEX.test(sub.endTime.trim())) {
        cleaned.endTime = sub.endTime.trim();
      } else if (sub.endTime) {
        cleaned.endTime = '';
      }

      return cleaned;
    })
    .filter(Boolean);
}

async function getTasks(req, res, next) {
  try {
    const user = await readUserFile(req.userCode);
    return res.json({
      success: true,
      tasks: user.tasks || [],
    });
  } catch (error) {
    return next(error);
  }
}

async function addTask(req, res, next) {
  try {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Task name is required',
      });
    }

    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 50)
        : 'General';

    const priority = VALID_PRIORITIES.has(body.priority) ? body.priority : 'medium';
    const frequency = VALID_FREQUENCIES.has(body.frequency) ? body.frequency : 'daily';
    const subOptions = sanitizeSubOptions(body.subOptions);

    const newTask = {
      id: createId('task_'),
      name: name.slice(0, 100),
      category,
      priority,
      frequency,
      subOptions,
      createdAt: new Date().toISOString(),
    };

    if (typeof body.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetDate)) {
      newTask.targetDate = body.targetDate;
    }

    const updatedUser = await updateUserFile(req.userCode, (current) => ({
      ...current,
      tasks: [...(current.tasks || []), newTask],
    }));

    return res.status(201).json({
      success: true,
      task: newTask,
      tasks: updatedUser.tasks,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateTask(req, res, next) {
  try {
    const { taskId } = req.params;
    const body = req.body || {};
    let updatedTask = null;

    const updatedUser = await updateUserFile(req.userCode, (current) => {
      const tasks = current.tasks || [];
      const idx = tasks.findIndex((t) => t.id === taskId);

      if (idx === -1) {
        const err = new Error('Task not found');
        err.statusCode = 404;
        throw err;
      }

      const existing = tasks[idx];
      const nextName =
        typeof body.name === 'string' && body.name.trim()
          ? body.name.trim().slice(0, 100)
          : existing.name;

      const nextCategory =
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim().slice(0, 50)
          : existing.category;

      const nextPriority = VALID_PRIORITIES.has(body.priority) ? body.priority : existing.priority;
      const nextFrequency = VALID_FREQUENCIES.has(body.frequency) ? body.frequency : existing.frequency;
      const nextSubOptions = Array.isArray(body.subOptions)
        ? sanitizeSubOptions(body.subOptions)
        : existing.subOptions || [];

      updatedTask = {
        ...existing,
        name: nextName,
        category: nextCategory,
        priority: nextPriority,
        frequency: nextFrequency,
        subOptions: nextSubOptions,
        updatedAt: new Date().toISOString(),
      };

      const nextTasks = [...tasks];
      nextTasks[idx] = updatedTask;

      return {
        ...current,
        tasks: nextTasks,
      };
    });

    return res.json({
      success: true,
      task: updatedTask,
      tasks: updatedUser.tasks,
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    const { taskId } = req.params;

    const updatedUser = await updateUserFile(req.userCode, (current) => {
      const tasks = current.tasks || [];
      const exists = tasks.some((t) => t.id === taskId);

      if (!exists) {
        const err = new Error('Task not found');
        err.statusCode = 404;
        throw err;
      }

      return {
        ...current,
        tasks: tasks.filter((t) => t.id !== taskId),
      };
    });

    return res.json({
      success: true,
      tasks: updatedUser.tasks,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getTasks,
  addTask,
  updateTask,
  deleteTask,
};
