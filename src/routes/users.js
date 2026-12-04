const { Router } = require('express');
const { prisma } = require('../config');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, updateRoleSchema } = require('../middleware/validate');
const { getPagination, buildMeta } = require('../utils/pagination');

const router = Router();

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
};

router.get('/', authenticate, authorize('MANAGER', 'ADMIN'), async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const where = {};

    if (req.query.role) {
      where.role = req.query.role;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: userSelect,
      }),
      prisma.user.count({ where }),
    ]);

    return res.json({
      data: users,
      meta: buildMeta(total, page, limit),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', authenticate, authorize('MANAGER', 'ADMIN'), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Некорректный ID пользователя' });
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        ...userSelect,
        _count: {
          select: { orders: true, reviews: true, products: true },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    return res.json(user);
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/:id/role',
  authenticate,
  authorize('ADMIN'),
  validate(updateRoleSchema),
  async (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Некорректный ID пользователя' });
      }

      const existing = await prisma.user.findUnique({ where: { id } });
      if (!existing) {
        return res.status(404).json({ error: 'Пользователь не найден' });
      }

      const updated = await prisma.user.update({
        where: { id },
        data: { role: req.body.role },
        select: userSelect,
      });

      return res.json(updated);
    } catch (err) {
      return next(err);
    }
  }
);

router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Некорректный ID пользователя' });
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const deleted = await prisma.user.delete({
      where: { id },
      select: userSelect,
    });

    return res.json(deleted);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
