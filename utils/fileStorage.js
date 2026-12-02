const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const CODE_REGEX = /^CG-[A-Z0-9]{6}$/;
const CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Per-code promise queue to serialize writes and prevent race conditions
const writeQueues = new Map();

function getDataDir() {
  const configured = process.env.DATA_DIR;
  if (configured && configured.trim() !== '') {
    return path.resolve(configured.trim());
  }
  return path.resolve(__dirname, '..', 'data', 'users');
}

async function ensureDataDir() {
  const dir = getDataDir();
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

function normalizeCode(rawCode) {
  if (typeof rawCode !== 'string') return '';
  return rawCode.trim().toUpperCase();
}

function isValidCode(code) {
  return CODE_REGEX.test(normalizeCode(code));
}

function getUserFilePath(rawCode) {
  const code = normalizeCode(rawCode);
  if (!isValidCode(code)) {
    const err = new Error('Invalid access code format. Expected format: CG-XXXXXX');
    err.statusCode = 400;
    throw err;
  }

  const dataDir = getDataDir();
  const safeFileName = path.basename(`${code}.json`);
  const resolvedPath = path.resolve(dataDir, safeFileName);

  // Path traversal protection
  const relative = path.relative(dataDir, resolvedPath);
  if (relative.startsWith('..') || path.isAbsolute(relative) || relative !== `${code}.json`) {
    const err = new Error('Forbidden file path');
    err.statusCode = 403;
    throw err;
  }

  return resolvedPath;
}

function generateRandomCode() {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_CHARSET[bytes[i] % CODE_CHARSET.length];
  }
  return `CG-${suffix}`;
}

async function userExists(code) {
  const filePath = getUserFilePath(code);
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function generateUniqueCode() {
  await ensureDataDir();
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const candidate = generateRandomCode();
    // eslint-disable-next-line no-await-in-loop
    const exists = await userExists(candidate);
    if (!exists) {
      return candidate;
    }
  }
  const err = new Error('Unable to generate a unique access code');
  err.statusCode = 500;
  throw err;
}

function createInitialUserData(code) {
  return {
    code,
    createdAt: new Date().toISOString(),
    profile: {},
    tasks: [],
    dailyRecords: [],
    sleepRecords: [],
    moodRecords: [],
    settings: {
      theme: 'dark',
    },
  };
}

function enqueueForCode(code, fn) {
  const normalized = normalizeCode(code);
  const previous = writeQueues.get(normalized) || Promise.resolve();
  const next = previous.then(fn, fn);
  writeQueues.set(normalized, next);
  next.finally(() => {
    if (writeQueues.get(normalized) === next) {
      writeQueues.delete(normalized);
    }
  });
  return next;
}

async function readUserFile(rawCode) {
  const code = normalizeCode(rawCode);
  const filePath = getUserFilePath(code);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const data = JSON.parse(raw);
    return data;
  } catch (error) {
    if (error.code === 'ENOENT') {
      const notFound = new Error('User not found');
      notFound.statusCode = 404;
      throw notFound;
    }
    throw error;
  }
}

async function writeUserFileAtomic(rawCode, data) {
  const code = normalizeCode(rawCode);
  const filePath = getUserFilePath(code);
  await ensureDataDir();

  const tempPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  const payload = JSON.stringify(data, null, 2);

  await fs.writeFile(tempPath, payload, 'utf8');
  await fs.rename(tempPath, filePath);
  return data;
}

async function createUserFile(code, initialData) {
  return enqueueForCode(code, async () => {
    const exists = await userExists(code);
    if (exists) {
      const err = new Error('User code already exists');
      err.statusCode = 409;
      throw err;
    }
    return writeUserFileAtomic(code, initialData);
  });
}

async function updateUserFile(rawCode, mutator) {
  const code = normalizeCode(rawCode);
  return enqueueForCode(code, async () => {
    const current = await readUserFile(code);
    const updated = await mutator(current);
    return writeUserFileAtomic(code, updated);
  });
}

module.exports = {
  CODE_REGEX,
  getDataDir,
  ensureDataDir,
  normalizeCode,
  isValidCode,
  generateUniqueCode,
  createInitialUserData,
  readUserFile,
  createUserFile,
  updateUserFile,
};
