const Joi = require('joi');

const ROLES = ['CUSTOMER', 'MANAGER', 'ADMIN'];
const PRODUCT_TYPES = ['SUPPLEMENT', 'EQUIPMENT'];
const ORDER_STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'CANCELLED'];

const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Некорректный формат email',
    'any.required': 'Поле email обязательно',
  }),
  name: Joi.string().trim().min(2).max(100).required().messages({
    'string.min': 'Имя должно содержать минимум 2 символа',
    'string.max': 'Имя не должно превышать 100 символов',
    'any.required': 'Поле name обязательно',
  }),
  password: Joi.string().min(6).max(128).required().messages({
    'string.min': 'Пароль должен содержать минимум 6 символов',
    'string.max': 'Пароль не должен превышать 128 символов',
    'any.required': 'Поле password обязательно',
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Некорректный формат email',
    'any.required': 'Поле email обязательно',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Поле password обязательно',
  }),
});

const updateRoleSchema = Joi.object({
  role: Joi.string().valid(...ROLES).required().messages({
    'any.only': `Роль должна быть одной из: ${ROLES.join(', ')}`,
    'any.required': 'Поле role обязательно',
  }),
});

const createCategorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required().messages({
    'string.min': 'Название категории должно содержать минимум 2 символа',
    'string.max': 'Название категории не должно превышать 80 символов',
    'any.required': 'Название категории обязательно',
  }),
  slug: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9-]+$/)
    .min(2)
    .max(80)
    .required()
    .messages({
      'string.pattern.base': 'Slug может содержать только латинские буквы, цифры и дефис',
      'any.required': 'Slug обязателен',
    }),
  type: Joi.string().valid(...PRODUCT_TYPES).required().messages({
    'any.only': `Тип категории должен быть одним из: ${PRODUCT_TYPES.join(', ')}`,
    'any.required': 'Тип категории обязателен',
  }),
  description: Joi.string().trim().max(500).allow('', null).optional(),
});

const updateCategorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(80),
  slug: Joi.string().trim().lowercase().pattern(/^[a-z0-9-]+$/).min(2).max(80),
  type: Joi.string().valid(...PRODUCT_TYPES),
  description: Joi.string().trim().max(500).allow('', null),
}).min(1).messages({
  'object.min': 'Необходимо указать хотя бы одно поле для обновления',
});

const createProductSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required().messages({
    'string.min': 'Название товара должно содержать минимум 2 символа',
    'string.max': 'Название товара не должно превышать 120 символов',
    'any.required': 'Название товара обязательно',
  }),
  description: Joi.string().trim().max(1000).allow('', null).optional(),
  price: Joi.number().positive().required().messages({
    'number.positive': 'Цена должна быть больше 0',
    'any.required': 'Цена обязательна',
  }),
  stock: Joi.number().integer().min(0).default(0).messages({
    'number.integer': 'Количество на складе должно быть целым числом',
    'number.min': 'Количество не может быть отрицательным',
  }),
  brand: Joi.string().trim().min(2).max(80).required().messages({
    'string.min': 'Бренд должен содержать минимум 2 символа',
    'any.required': 'Бренд обязателен',
  }),
  productType: Joi.string().valid(...PRODUCT_TYPES).required().messages({
    'any.only': `Тип товара должен быть одним из: ${PRODUCT_TYPES.join(', ')}`,
    'any.required': 'Тип товара обязателен',
  }),
  categoryId: Joi.number().integer().positive().required().messages({
    'any.required': 'Категория (categoryId) обязательна',
  }),
  weightGrams: Joi.number().integer().positive().allow(null).optional(),
  flavor: Joi.string().trim().max(80).allow('', null).optional(),
  servings: Joi.number().integer().positive().allow(null).optional(),
  size: Joi.string().trim().max(40).allow('', null).optional(),
  material: Joi.string().trim().max(100).allow('', null).optional(),
});

const updateProductSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120),
  description: Joi.string().trim().max(1000).allow('', null),
  price: Joi.number().positive(),
  stock: Joi.number().integer().min(0),
  brand: Joi.string().trim().min(2).max(80),
  productType: Joi.string().valid(...PRODUCT_TYPES),
  categoryId: Joi.number().integer().positive(),
  weightGrams: Joi.number().integer().positive().allow(null),
  flavor: Joi.string().trim().max(80).allow('', null),
  servings: Joi.number().integer().positive().allow(null),
  size: Joi.string().trim().max(40).allow('', null),
  material: Joi.string().trim().max(100).allow('', null),
}).min(1).messages({
  'object.min': 'Необходимо указать хотя бы одно поле для обновления',
});

const createOrderSchema = Joi.object({
  shippingAddress: Joi.string().trim().min(5).max(300).required().messages({
    'string.min': 'Адрес доставки должен содержать минимум 5 символов',
    'any.required': 'Адрес доставки обязателен',
  }),
  comment: Joi.string().trim().max(500).allow('', null).optional(),
  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.number().integer().positive().required(),
        quantity: Joi.number().integer().min(1).max(100).required(),
      })
    )
    .min(1)
    .required()
    .messages({
      'array.min': 'Заказ должен содержать хотя бы один товар',
      'any.required': 'Поле items обязательно',
    }),
});

const updateOrderSchema = Joi.object({
  status: Joi.string().valid(...ORDER_STATUSES),
  shippingAddress: Joi.string().trim().min(5).max(300),
  comment: Joi.string().trim().max(500).allow('', null),
}).min(1).messages({
  'object.min': 'Необходимо указать хотя бы одно поле для обновления',
});

const createReviewSchema = Joi.object({
  productId: Joi.number().integer().positive().required().messages({
    'any.required': 'Поле productId обязательно',
  }),
  rating: Joi.number().integer().min(1).max(5).required().messages({
    'number.min': 'Оценка должна быть от 1 до 5',
    'number.max': 'Оценка должна быть от 1 до 5',
    'any.required': 'Поле rating обязательно',
  }),
  comment: Joi.string().trim().min(3).max(1000).required().messages({
    'string.min': 'Отзыв должен содержать минимум 3 символа',
    'any.required': 'Поле comment обязательно',
  }),
});

const updateReviewSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5),
  comment: Joi.string().trim().min(3).max(1000),
}).min(1).messages({
  'object.min': 'Необходимо указать хотя бы одно поле для обновления',
});

function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message,
      }));

      return res.status(400).json({
        error: 'Validation error',
        details,
      });
    }

    req.body = value;
    return next();
  };
}

module.exports = {
  validate,
  ROLES,
  PRODUCT_TYPES,
  ORDER_STATUSES,
  registerSchema,
  loginSchema,
  updateRoleSchema,
  createCategorySchema,
  updateCategorySchema,
  createProductSchema,
  updateProductSchema,
  createOrderSchema,
  updateOrderSchema,
  createReviewSchema,
  updateReviewSchema,
};
