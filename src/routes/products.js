const { Router } = require('express');
const { prisma } = require('../config');
const upload = require('../middleware/upload');
const {
  authenticate,
  authorize,
  checkOwnershipOrRole,
} = require('../middleware/auth');
const {
  validate,
  createProductSchema,
  updateProductSchema,
} = require('../middleware/validate');
const { getPagination, buildMeta } = require('../utils/pagination');

const router = Router();

const ownerSelect = {
  id: true,
  name: true,
  role: true,
};

const productInclude = {
  category: true,
  owner: { select: ownerSelect },
  _count: { select: { reviews: true } },
};

router.get('/', async (req, res, next) => {
  try {
    const {
      categoryId,
      productType,
      brand,
      minPrice,
      maxPrice,
      inStock,
      search,
      sortBy,
      order,
    } = req.query;

    const where = {};

    if (categoryId !== undefined) {
      const parsedCategoryId = parseInt(categoryId, 10);
      if (!Number.isNaN(parsedCategoryId)) {
        where.categoryId = parsedCategoryId;
      }
    }

    if (productType && ['SUPPLEMENT', 'EQUIPMENT'].includes(productType)) {
      where.productType = productType;
    }

    if (brand && typeof brand === 'string') {
      where.brand = { contains: brand };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      const parsedMin = parseFloat(minPrice);
      const parsedMax = parseFloat(maxPrice);
      if (!Number.isNaN(parsedMin)) where.price.gte = parsedMin;
      if (!Number.isNaN(parsedMax)) where.price.lte = parsedMax;
      if (Object.keys(where.price).length === 0) delete where.price;
    }

    if (inStock === 'true') {
      where.stock = { gt: 0 };
    } else if (inStock === 'false') {
      where.stock = 0;
    }

    if (search && typeof search === 'string') {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
        { brand: { contains: search } },
      ];
    }

    const allowedSortFields = ['price', 'createdAt', 'name', 'stock'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sortOrder = order === 'asc' ? 'asc' : 'desc';

    const { page, limit, skip } = getPagination(req.query);

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: sortOrder },
        include: productInclude,
      }),
      prisma.product.count({ where }),
    ]);

    return res.json({
      data: products,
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
      return res.status(400).json({ error: 'Некорректный ID товара' });
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        owner: { select: ownerSelect },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({ error: 'Товар не найден' });
    }

    const totalRating = product.reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating =
      product.reviews.length > 0
        ? Number((totalRating / product.reviews.length).toFixed(2))
        : null;

    return res.json({ ...product, averageRating });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  authenticate,
  authorize('MANAGER', 'ADMIN'),
  validate(createProductSchema),
  async (req, res, next) => {
    try {
      const category = await prisma.category.findUnique({
        where: { id: req.body.categoryId },
      });

      if (!category) {
        return res.status(404).json({ error: 'Указанная категория не найдена' });
      }

      const product = await prisma.product.create({
        data: {
          ...req.body,
          ownerId: req.user.id,
        },
        include: productInclude,
      });

      return res.status(201).json(product);
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id',
  authenticate,
  checkOwnershipOrRole('product', 'ownerId', 'Товар', 'ADMIN'),
  validate(updateProductSchema),
  async (req, res, next) => {
    try {
      if (req.body.categoryId !== undefined) {
        const category = await prisma.category.findUnique({
          where: { id: req.body.categoryId },
        });
        if (!category) {
          return res.status(404).json({ error: 'Указанная категория не найдена' });
        }
      }

      const updated = await prisma.product.update({
        where: { id: req.resource.id },
        data: req.body,
        include: productInclude,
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
  checkOwnershipOrRole('product', 'ownerId', 'Товар', 'ADMIN'),
  async (req, res, next) => {
    try {
      const orderItemCount = await prisma.orderItem.count({
        where: { productId: req.resource.id },
      });
      if (orderItemCount > 0) {
        return res.status(409).json({
          error: 'Нельзя удалить товар, который присутствует в заказах',
        });
      }

      const deleted = await prisma.product.delete({
        where: { id: req.resource.id },
        include: productInclude,
      });

      return res.json(deleted);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:id/image',
  authenticate,
  checkOwnershipOrRole('product', 'ownerId', 'Товар', 'ADMIN'),
  (req, res, next) => {
    upload.single('image')(req, res, async (err) => {
      if (err) {
        return next(err);
      }

      if (!req.file) {
        return res.status(400).json({ error: 'Файл изображения не предоставлен' });
      }

      try {
        const updated = await prisma.product.update({
          where: { id: req.resource.id },
          data: { imageUrl: `/uploads/products/${req.file.filename}` },
          include: productInclude,
        });
        return res.json(updated);
      } catch (dbErr) {
        return next(dbErr);
      }
    });
  }
);

module.exports = router;
