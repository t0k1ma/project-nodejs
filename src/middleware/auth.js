const { prisma } = require('../config');
const { verifyAccessToken } = require('../utils/jwt');

/**
 * Проверяет Bearer access-токен в заголовке Authorization и сохраняет данные пользователя в req.user.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Требуется аутентификация' });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Токен не предоставлен' });
  }

  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };
    return next();
  } catch (_err) {
    return res.status(401).json({ error: 'Недействительный или просроченный токен' });
  }
}

/**
 * Ограничивает доступ к маршруту по ролям пользователя.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Требуется аутентификация' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Недостаточно прав для выполнения действия' });
    }

    return next();
  };
}

/**
 * Проверяет, что пользователь либо является владельцем записи, либо обладает одной из разрешённых ролей.
 */
function checkOwnershipOrRole(modelName, ownerField, resourceLabel, ...allowedRoles) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Требуется аутентификация' });
      }

      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: `Некорректный ID (${resourceLabel})` });
      }

      const record = await prisma[modelName].findUnique({
        where: { id },
      });

      if (!record) {
        return res.status(404).json({ error: `${resourceLabel} не найден` });
      }

      if (allowedRoles.includes(req.user.role) || record[ownerField] === req.user.id) {
        req.resource = record;
        return next();
      }

      return res.status(403).json({ error: 'Доступ запрещён: вы не являетесь владельцем ресурса' });
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  authenticate,
  authorize,
  checkOwnershipOrRole,
};
