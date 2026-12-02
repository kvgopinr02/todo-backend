const {
  generateUniqueCode,
  createInitialUserData,
  createUserFile,
  readUserFile,
} = require('../utils/fileStorage');

async function register(req, res, next) {
  try {
    const code = await generateUniqueCode();
    const initialUser = createInitialUserData(code);
    await createUserFile(code, initialUser);

    return res.status(201).json({
      success: true,
      code,
      user: initialUser,
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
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

module.exports = {
  register,
  login,
};
