const { Router } = require('express');
const { prisma } = require('../config');
const { authenticate, checkOwnershipOrRole } = require('../middleware/auth');
const {
  validate,
  createOrderSchema,
  updateOrderSchema,
} = require('../middleware/validate');
const { getPagination, buildMeta } = require('../utils/pagination');

const router = Router();

const orderInclude = {
  user: {
    select: { id: true, email: true, name: true, role: true },
  },
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          brand: true,
          productType: true,
          price: true,
          imageUrl: true,
        },
      },
    },
  },
};

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status, userId } = req.query;
    const where = {};

    if (req.user.role === 'CUSTOMER') {
      where.userId = req.user.id;
    } else if (userId !== undefined) {
      const parsedUserId = parseInt(userId, 10);
      if (!Number.isNaN(parsedUserId)) {
        where.userId = parsedUserId;
      }
    }

    if (status && ['PENDING', 'PAID', 'SHIPPED', 'CANCELLED'].includes(status)) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: orderInclude,
      }),
      prisma.order.count({ where }),
    ]);

    return res.json({
      data: orders,
      meta: buildMeta(total, page, limit),
    });
  } catch (err) {
    return next(err);
  }
});

router.get(
  '/:id',
  authenticate,
  checkOwnershipOrRole('order', 'userId', 'Заказ', 'MANAGER', 'ADMIN'),
  async (req, res, next) => {
    try {
      const order = await prisma.order.findUnique({
        where: { id: req.resource.id },
        include: orderInclude,
      });
      return res.json(order);
    } catch (err) {
      return next(err);
    }
  }
);

router.post('/', authenticate, validate(createOrderSchema), async (req, res, next) => {
  try {
    const { shippingAddress, comment, items } = req.body;

    // Объединяем одинаковые productId, если клиент передал дубликаты
    const aggregatedMap = new Map();
    for (const item of items) {
      aggregatedMap.set(
        item.productId,
        (aggregatedMap.get(item.productId) || 0) + item.quantity
      );
    }

    const order = await prisma.$transaction(async (tx) => {
      let totalPrice = 0;
      const orderItemsData = [];

      for (const [productId, quantity] of aggregatedMap.entries()) {
        const product = await tx.product.findUnique({ where: { id: productId } });
        if (!product) {
          throw createHttpError(404, `Товар с ID ${productId} не найден`);
        }

        if (product.stock < quantity) {
          throw createHttpError(
            400,
            `Недостаточно товара "${product.name}" на складе (доступно: ${product.stock})`
          );
        }

        await tx.product.update({
          where: { id: productId },
          data: { stock: { decrement: quantity } },
        });

        totalPrice += product.price * quantity;
        orderItemsData.push({
          productId,
          quantity,
          priceAtPurchase: product.price,
        });
      }

      return tx.order.create({
        data: {
          userId: req.user.id,
          shippingAddress,
          comment: comment || null,
          totalPrice: Number(totalPrice.toFixed(2)),
          status: 'PENDING',
          items: {
            create: orderItemsData,
          },
        },
        include: orderInclude,
      });
    });

    return res.status(201).json(order);
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/:id',
  authenticate,
  checkOwnershipOrRole('order', 'userId', 'Заказ', 'MANAGER', 'ADMIN'),
  validate(updateOrderSchema),
  async (req, res, next) => {
    try {
      const existing = req.resource;
      const { status, shippingAddress, comment } = req.body;
      const isStaff = ['MANAGER', 'ADMIN'].includes(req.user.role);

      if (!isStaff) {
        if (existing.status !== 'PENDING') {
          return res.status(403).json({
            error: 'Покупатель может изменять или отменять только заказ в статусе PENDING',
          });
        }
        if (status !== undefined && status !== 'CANCELLED') {
          return res.status(403).json({
            error: 'Покупатель может перевести заказ только в статус CANCELLED',
          });
        }
      }

      const updated = await prisma.$transaction(async (tx) => {
        const updateData = {};
        if (shippingAddress !== undefined) updateData.shippingAddress = shippingAddress;
        if (comment !== undefined) updateData.comment = comment;
        if (status !== undefined) updateData.status = status;

        // Если заказ переходит в CANCELLED из активного статуса, возвращаем товары на склад
        if (status === 'CANCELLED' && existing.status !== 'CANCELLED') {
          const orderItems = await tx.orderItem.findMany({
            where: { orderId: existing.id },
          });
          for (const item of orderItems) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }

        return tx.order.update({
          where: { id: existing.id },
          data: updateData,
          include: orderInclude,
        });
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
  checkOwnershipOrRole('order', 'userId', 'Заказ', 'ADMIN'),
  async (req, res, next) => {
    try {
      const existing = req.resource;
      if (req.user.role !== 'ADMIN' && !['PENDING', 'CANCELLED'].includes(existing.status)) {
        return res.status(403).json({
          error: 'Нельзя удалить уже оплаченный или отправленный заказ',
        });
      }

      const deleted = await prisma.$transaction(async (tx) => {
        const fullOrder = await tx.order.findUnique({
          where: { id: existing.id },
          include: orderInclude,
        });

        if (existing.status !== 'CANCELLED') {
          for (const item of fullOrder.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }

        await tx.order.delete({ where: { id: existing.id } });
        return fullOrder;
      });

      return res.json(deleted);
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
