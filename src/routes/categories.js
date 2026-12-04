const { Router } = require('express');
const { prisma } = require('../config');
const { authenticate, authorize } = require('../middleware/auth');
const {
  validate,
  createCategorySchema,
  updateCategorySchema,
} = require('../middleware/validate');
const { getPagination, buildMeta } = require('../utils/pagination');

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { type, search } = req.query;
    const where = {};

    if (type && ['SUPPLEMENT', 'EQUIPMENT'].includes(type)) {
      where.type = type;
    }

    if (search && typeof search === 'string') {
      where.OR = [
        { name: { contains: search } },
        { slug: { contains: search } },
      ];
    }

    const [categories, total] = await Promise.all([
      prisma.category.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'asc' },
        include: {
          _count: { select: { products: true } },
        },
      }),
      prisma.category.count({ where }),
    ]);

    return res.json({
      data: categories,
      meta: buildMeta(total, page, limit),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Некорректный ID категории' });
    }

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        products: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!category) {
      return res.status(404).json({ error: 'Категория не найдена' });
    }

    return res.json(category);
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  authenticate,
  authorize('MANAGER', 'ADMIN'),
  validate(createCategorySchema),
  async (req, res, next) => {
    try {
      const category = await prisma.category.create({
        data: req.body,
      });
      return res.status(201).json(category);
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id',
  authenticate,
  authorize('MANAGER', 'ADMIN'),
  validate(updateCategorySchema),
  async (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Некорректный ID категории' });
      }

      const existing = await prisma.category.findUnique({ where: { id } });
      if (!existing) {
        return res.status(404).json({ error: 'Категория не найдена' });
      }

      const updated = await prisma.category.update({
        where: { id },
        data: req.body,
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
      return res.status(400).json({ error: 'Некорректный ID категории' });
    }

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Категория не найдена' });
    }

    const productCount = await prisma.product.count({ where: { categoryId: id } });
    if (productCount > 0) {
      return res.status(409).json({
        error: 'Нельзя удалить категорию, в которой есть товары',
      });
    }

    const deleted = await prisma.category.delete({ where: { id } });
    return res.json(deleted);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
