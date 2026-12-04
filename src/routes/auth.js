const { Router } = require('express');
const bcrypt = require('bcrypt');
const config = require('../config');
const { prisma } = config;
const { generateTokens, verifyRefreshToken } = require('../utils/jwt');
const { authenticate } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimiter');
const { validate, registerSchema, loginSchema } = require('../middleware/validate');

const router = Router();

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
};

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

router.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    const { email, name, password } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({
        error: 'Пользователь с таким email уже существует',
      });
    }

    const hashedPassword = await bcrypt.hash(password, config.bcryptRounds);

    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role: 'CUSTOMER',
      },
      select: userSelect,
    });

    const { accessToken, refreshToken } = generateTokens(user);
    res.cookie('refreshToken', refreshToken, getRefreshCookieOptions());

    return res.status(201).json({
      user,
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', loginLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    res.cookie('refreshToken', refreshToken, getRefreshCookieOptions());

    return res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token не предоставлен' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (_err) {
      return res.status(401).json({ error: 'Недействительный или просроченный refresh token' });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: userSelect,
    });

    if (!user) {
      return res.status(401).json({ error: 'Пользователь не найден' });
    }

    const tokens = generateTokens(user);
    res.cookie('refreshToken', tokens.refreshToken, getRefreshCookieOptions());

    return res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  const { maxAge: _maxAge, ...clearOptions } = getRefreshCookieOptions();
  res.clearCookie('refreshToken', clearOptions);
  return res.json({ message: 'Выход выполнен успешно' });
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: userSelect,
    });

    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
