const { Router } = require('express');
const { prisma } = require('../config');
const { authenticate, checkOwnershipOrRole } = require('../middleware/auth');
const {
  validate,
  createReviewSchema,
  updateReviewSchema,
} = require('../middleware/validate');
const { getPagination, buildMeta } = require('../utils/pagination');

const router = Router();

const reviewInclude = {
  user: { select: { id: true, name: true, role: true } },
  product: { select: { id: true, name: true, brand: true, productType: true } },
};

router.get('/', async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { productId, userId, minRating } = req.query;
    const where = {};

    if (productId !== undefined) {
      const parsed = parseInt(productId, 10);
      if (!Number.isNaN(parsed)) where.productId = parsed;
    }

    if (userId !== undefined) {
      const parsed = parseInt(userId, 10);
      if (!Number.isNaN(parsed)) where.userId = parsed;
    }

    if (minRating !== undefined) {
      const parsed = parseInt(minRating, 10);
      if (!Number.isNaN(parsed)) where.rating = { gte: parsed };
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: reviewInclude,
      }),
      prisma.review.count({ where }),
    ]);

    return res.json({
      data: reviews,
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
      return res.status(400).json({ error: 'Некорректный ID отзыва' });
    }

    const review = await prisma.review.findUnique({
      where: { id },
      include: reviewInclude,
    });

    if (!review) {
      return res.status(404).json({ error: 'Отзыв не найден' });
    }

    return res.json(review);
  } catch (err) {
    return next(err);
  }
});

router.post('/', authenticate, validate(createReviewSchema), async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.body.productId },
    });

    if (!product) {
      return res.status(404).json({ error: 'Товар не найден' });
    }

    const review = await prisma.review.create({
      data: {
        productId: req.body.productId,
        rating: req.body.rating,
        comment: req.body.comment,
        userId: req.user.id,
      },
      include: reviewInclude,
    });

    return res.status(201).json(review);
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/:id',
  authenticate,
  checkOwnershipOrRole('review', 'userId', 'Отзыв', 'ADMIN'),
  validate(updateReviewSchema),
  async (req, res, next) => {
    try {
      const updated = await prisma.review.update({
        where: { id: req.resource.id },
        data: req.body,
        include: reviewInclude,
      });

      return res.json(updated);
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/:id',
  authenticate,
  checkOwnershipOrRole('review', 'userId', 'Отзыв', 'MANAGER', 'ADMIN'),
  async (req, res, next) => {
    try {
      const deleted = await prisma.review.delete({
        where: { id: req.resource.id },
        include: reviewInclude,
      });

      return res.json(deleted);
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
