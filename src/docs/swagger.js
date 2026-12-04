const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'SportPit & Gear API',
    version: '1.0.0',
    description:
      'REST API интернет-магазина спортивного питания (протеин, креатин, BCAA) и силовой экипировки (бинты, наколенники, пояса). Поддерживает JWT access/refresh аутентификацию, ролевую модель доступа (CUSTOMER, MANAGER, ADMIN), проверку владельца ресурсов, фильтрацию и пагинацию.',
  },
  servers: [
    {
      url: '/',
      description: 'Текущий сервер',
    },
    {
      url: 'http://localhost:3000',
      description: 'Локальный сервер разработки',
    },
  ],
  tags: [
    { name: 'System', description: 'Проверка состояния сервера' },
    { name: 'Auth', description: 'Регистрация, вход, обновление токенов и профиль' },
    { name: 'Users', description: 'Управление пользователями и ролями (MANAGER / ADMIN)' },
    { name: 'Categories', description: 'Категории добавок и экипировки' },
    { name: 'Products', description: 'Каталог спортпита и экипировки' },
    { name: 'Orders', description: 'Оформление и управление заказами' },
    { name: 'Reviews', description: 'Отзывы покупателей на товары' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Передайте accessToken в заголовке Authorization: Bearer <token>',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'Товар не найден' },
        },
        required: ['error'],
      },
      ValidationErrorDetail: {
        type: 'object',
        properties: {
          field: { type: 'string', example: 'price' },
          message: { type: 'string', example: 'Цена должна быть больше 0' },
        },
      },
      ValidationErrorResponse: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'Validation error' },
          details: {
            type: 'array',
            items: { $ref: '#/components/schemas/ValidationErrorDetail' },
          },
        },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          total: { type: 'integer', example: 12 },
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          pages: { type: 'integer', example: 2 },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          email: { type: 'string', format: 'email', example: 'athlete@sportpit.ru' },
          name: { type: 'string', example: 'Алексей' },
          role: { type: 'string', enum: ['CUSTOMER', 'MANAGER', 'ADMIN'], example: 'CUSTOMER' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      RegisterInput: {
        type: 'object',
        required: ['email', 'name', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'athlete@sportpit.ru' },
          name: { type: 'string', minLength: 2, maxLength: 100, example: 'Алексей' },
          password: { type: 'string', minLength: 6, maxLength: 128, example: 'strongpass123' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'athlete@sportpit.ru' },
          password: { type: 'string', example: 'strongpass123' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          user: { $ref: '#/components/schemas/User' },
          accessToken: { type: 'string' },
          refreshToken: { type: 'string' },
        },
      },
      Category: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Наколенники и бинты' },
          slug: { type: 'string', example: 'wraps-and-sleeves' },
          type: { type: 'string', enum: ['SUPPLEMENT', 'EQUIPMENT'], example: 'EQUIPMENT' },
          description: { type: 'string', nullable: true, example: 'Защита суставов при работе с тяжелыми весами' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      CategoryInput: {
        type: 'object',
        required: ['name', 'slug', 'type'],
        properties: {
          name: { type: 'string', example: 'Протеины' },
          slug: { type: 'string', example: 'proteins' },
          type: { type: 'string', enum: ['SUPPLEMENT', 'EQUIPMENT'], example: 'SUPPLEMENT' },
          description: { type: 'string', nullable: true, example: 'Сывороточные, казеиновые и комплексные белки' },
        },
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: '100% Whey Gold Standard' },
          description: { type: 'string', nullable: true, example: 'Изолят и концентрат сывороточного белка' },
          price: { type: 'number', example: 5490 },
          stock: { type: 'integer', example: 25 },
          brand: { type: 'string', example: 'Optimum Nutrition' },
          productType: { type: 'string', enum: ['SUPPLEMENT', 'EQUIPMENT'], example: 'SUPPLEMENT' },
          weightGrams: { type: 'integer', nullable: true, example: 2270 },
          flavor: { type: 'string', nullable: true, example: 'Двойной шоколад' },
          servings: { type: 'integer', nullable: true, example: 74 },
          size: { type: 'string', nullable: true, example: null },
          material: { type: 'string', nullable: true, example: null },
          imageUrl: { type: 'string', nullable: true, example: '/uploads/products/whey.png' },
          categoryId: { type: 'integer', example: 1 },
          ownerId: { type: 'integer', example: 2 },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          category: { $ref: '#/components/schemas/Category' },
        },
      },
      ProductInput: {
        type: 'object',
        required: ['name', 'price', 'brand', 'productType', 'categoryId'],
        properties: {
          name: { type: 'string', example: 'Наколенники SBD 7mm' },
          description: { type: 'string', example: 'Неопреновые наколенники для приседаний' },
          price: { type: 'number', example: 8900 },
          stock: { type: 'integer', example: 12 },
          brand: { type: 'string', example: 'SBD' },
          productType: { type: 'string', enum: ['SUPPLEMENT', 'EQUIPMENT'], example: 'EQUIPMENT' },
          categoryId: { type: 'integer', example: 3 },
          weightGrams: { type: 'integer', nullable: true, example: null },
          flavor: { type: 'string', nullable: true, example: null },
          servings: { type: 'integer', nullable: true, example: null },
          size: { type: 'string', nullable: true, example: 'L' },
          material: { type: 'string', nullable: true, example: 'Неопрен 7мм' },
        },
      },
      OrderItem: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          productId: { type: 'integer', example: 1 },
          quantity: { type: 'integer', example: 2 },
          priceAtPurchase: { type: 'number', example: 5490 },
        },
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          status: { type: 'string', enum: ['PENDING', 'PAID', 'SHIPPED', 'CANCELLED'], example: 'PENDING' },
          totalPrice: { type: 'number', example: 10980 },
          shippingAddress: { type: 'string', example: 'г. Москва, ул. Спортивная, д. 10, кв. 5' },
          comment: { type: 'string', nullable: true, example: 'Позвонить за час до доставки' },
          userId: { type: 'integer', example: 3 },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/OrderItem' },
          },
        },
      },
      OrderInput: {
        type: 'object',
        required: ['shippingAddress', 'items'],
        properties: {
          shippingAddress: { type: 'string', example: 'г. Москва, ул. Спортивная, д. 10, кв. 5' },
          comment: { type: 'string', example: 'Домофон 105' },
          items: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['productId', 'quantity'],
              properties: {
                productId: { type: 'integer', example: 1 },
                quantity: { type: 'integer', minimum: 1, example: 2 },
              },
            },
          },
        },
      },
      Review: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
          comment: { type: 'string', example: 'Отличные наколенники, хорошо держат колено на приседе!' },
          userId: { type: 'integer', example: 3 },
          productId: { type: 'integer', example: 4 },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ReviewInput: {
        type: 'object',
        required: ['productId', 'rating', 'comment'],
        properties: {
          productId: { type: 'integer', example: 1 },
          rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
          comment: { type: 'string', example: 'Вкусный протеин, легко размешивается без комочков' },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'Проверка работоспособности API',
        responses: {
          200: {
            description: 'Сервер работает',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    service: { type: 'string', example: 'SportPit & Gear API' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Регистрация нового покупателя (роль CUSTOMER)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RegisterInput' },
            },
          },
        },
        responses: {
          201: {
            description: 'Пользователь зарегистрирован, выданы access и refresh токены',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } },
          },
          400: { description: 'Ошибка валидации', content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationErrorResponse' } } } },
          409: { description: 'Email уже занят', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Вход в систему',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginInput' },
            },
          },
        },
        responses: {
          200: {
            description: 'Успешный вход',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } },
          },
          401: { description: 'Неверный email или пароль', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Обновление access-токена по refresh-токену (из cookie или body)',
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  refreshToken: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Новая пара токенов',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    accessToken: { type: 'string' },
                    refreshToken: { type: 'string' },
                  },
                },
              },
            },
          },
          401: { description: 'Отсутствует или недействителен refresh token', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Выход из системы (очистка httpOnly cookie refreshToken)',
        responses: {
          200: { description: 'Успешный выход' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Профиль текущего авторизованного пользователя',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Данные пользователя',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          401: { description: 'Не авторизован', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'Список пользователей (только MANAGER / ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'role', in: 'query', schema: { type: 'string', enum: ['CUSTOMER', 'MANAGER', 'ADMIN'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: {
            description: 'Список пользователей с пагинацией',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/User' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          403: { description: 'Недостаточно прав', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Получить пользователя по ID (MANAGER / ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Профиль пользователя', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
          403: { description: 'Недостаточно прав' },
          404: { description: 'Пользователь не найден' },
        },
      },
      delete: {
        tags: ['Users'],
        summary: 'Удалить пользователя (только ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Пользователь удалён' },
          403: { description: 'Только ADMIN' },
          404: { description: 'Пользователь не найден' },
        },
      },
    },
    '/api/users/{id}/role': {
      patch: {
        tags: ['Users'],
        summary: 'Изменить роль пользователя (только ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['role'],
                properties: {
                  role: { type: 'string', enum: ['CUSTOMER', 'MANAGER', 'ADMIN'] },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Роль обновлена', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
          403: { description: 'Только ADMIN' },
          404: { description: 'Пользователь не найден' },
        },
      },
    },
    '/api/categories': {
      get: {
        tags: ['Categories'],
        summary: 'Список категорий добавок и экипировки с фильтрацией и пагинацией',
        parameters: [
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['SUPPLEMENT', 'EQUIPMENT'] }, description: 'Фильтр по типу (добавки / экипировка)' },
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Поиск по названию или slug' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: {
            description: 'Список категорий',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Category' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Categories'],
        summary: 'Создать категорию (MANAGER / ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CategoryInput' } } },
        },
        responses: {
          201: { description: 'Категория создана', content: { 'application/json': { schema: { $ref: '#/components/schemas/Category' } } } },
          400: { description: 'Ошибка валидации' },
          403: { description: 'Недостаточно прав' },
          409: { description: 'Дубликат названия или slug' },
        },
      },
    },
    '/api/categories/{id}': {
      get: {
        tags: ['Categories'],
        summary: 'Получить категорию по ID вместе с её товарами',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Данные категории', content: { 'application/json': { schema: { $ref: '#/components/schemas/Category' } } } },
          404: { description: 'Категория не найдена' },
        },
      },
      patch: {
        tags: ['Categories'],
        summary: 'Обновить категорию (MANAGER / ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CategoryInput' } } },
        },
        responses: {
          200: { description: 'Категория обновлена', content: { 'application/json': { schema: { $ref: '#/components/schemas/Category' } } } },
          403: { description: 'Недостаточно прав' },
          404: { description: 'Категория не найдена' },
        },
      },
      delete: {
        tags: ['Categories'],
        summary: 'Удалить категорию (только ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Категория удалена' },
          403: { description: 'Только ADMIN' },
          404: { description: 'Категория не найдена' },
          409: { description: 'В категории есть товары' },
        },
      },
    },
    '/api/products': {
      get: {
        tags: ['Products'],
        summary: 'Список товаров (спортпит и экипировка) с фильтрацией и пагинацией',
        parameters: [
          { name: 'categoryId', in: 'query', schema: { type: 'integer' } },
          { name: 'productType', in: 'query', schema: { type: 'string', enum: ['SUPPLEMENT', 'EQUIPMENT'] } },
          { name: 'brand', in: 'query', schema: { type: 'string' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'inStock', in: 'query', schema: { type: 'boolean' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['price', 'createdAt', 'name', 'stock'] } },
          { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: {
            description: 'Список товаров с метаданными пагинации',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Product' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Products'],
        summary: 'Добавить новый товар (MANAGER / ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ProductInput' } } },
        },
        responses: {
          201: { description: 'Товар создан', content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } } },
          400: { description: 'Ошибка валидации' },
          403: { description: 'Недостаточно прав' },
          404: { description: 'Категория не найдена' },
        },
      },
    },
    '/api/products/{id}': {
      get: {
        tags: ['Products'],
        summary: 'Карточка товара с отзывами и средним рейтингом',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Данные товара', content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } } },
          404: { description: 'Товар не найден' },
        },
      },
      patch: {
        tags: ['Products'],
        summary: 'Обновить товар (владелец-MANAGER или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ProductInput' } } },
        },
        responses: {
          200: { description: 'Товар обновлён', content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } } },
          403: { description: 'Доступ запрещён (не владелец и не ADMIN)' },
          404: { description: 'Товар не найден' },
        },
      },
      delete: {
        tags: ['Products'],
        summary: 'Удалить товар (владелец-MANAGER или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Товар удалён' },
          403: { description: 'Доступ запрещён (не владелец и не ADMIN)' },
          404: { description: 'Товар не найден' },
          409: { description: 'Товар присутствует в заказах' },
        },
      },
    },
    '/api/products/{id}/image': {
      post: {
        tags: ['Products'],
        summary: 'Загрузить изображение товара (владелец-MANAGER или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  image: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Изображение загружено', content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } } },
          400: { description: 'Неверный файл или превышен лимит 2 МБ' },
          403: { description: 'Доступ запрещён' },
          404: { description: 'Товар не найден' },
        },
      },
    },
    '/api/orders': {
      get: {
        tags: ['Orders'],
        summary: 'Список заказов (CUSTOMER видит только свои, MANAGER/ADMIN — все)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'PAID', 'SHIPPED', 'CANCELLED'] } },
          { name: 'userId', in: 'query', schema: { type: 'integer' }, description: 'Фильтр по покупателю (только для MANAGER/ADMIN)' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: {
            description: 'Список заказов',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Order' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          401: { description: 'Не авторизован' },
        },
      },
      post: {
        tags: ['Orders'],
        summary: 'Оформить заказ (с проверкой и списанием остатков на складе)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/OrderInput' } } },
        },
        responses: {
          201: { description: 'Заказ оформлен', content: { 'application/json': { schema: { $ref: '#/components/schemas/Order' } } } },
          400: { description: 'Недостаточно товара на складе или ошибка валидации' },
          404: { description: 'Один из товаров не найден' },
        },
      },
    },
    '/api/orders/{id}': {
      get: {
        tags: ['Orders'],
        summary: 'Получить детали заказа (владелец или MANAGER/ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Детали заказа', content: { 'application/json': { schema: { $ref: '#/components/schemas/Order' } } } },
          403: { description: 'Чужой заказ' },
          404: { description: 'Заказ не найден' },
        },
      },
      patch: {
        tags: ['Orders'],
        summary: 'Обновить заказ (владелец может отменить/изменить адрес при PENDING; MANAGER/ADMIN — любой статус)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: { type: 'string', enum: ['PENDING', 'PAID', 'SHIPPED', 'CANCELLED'] },
                  shippingAddress: { type: 'string' },
                  comment: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Заказ обновлён', content: { 'application/json': { schema: { $ref: '#/components/schemas/Order' } } } },
          403: { description: 'Недостаточно прав или чужой заказ' },
          404: { description: 'Заказ не найден' },
        },
      },
      delete: {
        tags: ['Orders'],
        summary: 'Удалить заказ (владелец при PENDING/CANCELLED или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Заказ удалён, остатки возвращены' },
          403: { description: 'Запрещено' },
          404: { description: 'Заказ не найден' },
        },
      },
    },
    '/api/reviews': {
      get: {
        tags: ['Reviews'],
        summary: 'Список отзывов с фильтрацией и пагинацией',
        parameters: [
          { name: 'productId', in: 'query', schema: { type: 'integer' } },
          { name: 'userId', in: 'query', schema: { type: 'integer' } },
          { name: 'minRating', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 5 } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: {
            description: 'Список отзывов',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Review' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Reviews'],
        summary: 'Оставить отзыв на товар',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ReviewInput' } } },
        },
        responses: {
          201: { description: 'Отзыв добавлен', content: { 'application/json': { schema: { $ref: '#/components/schemas/Review' } } } },
          400: { description: 'Ошибка валидации' },
          404: { description: 'Товар не найден' },
        },
      },
    },
    '/api/reviews/{id}': {
      get: {
        tags: ['Reviews'],
        summary: 'Получить отзыв по ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Отзыв', content: { 'application/json': { schema: { $ref: '#/components/schemas/Review' } } } },
          404: { description: 'Отзыв не найден' },
        },
      },
      patch: {
        tags: ['Reviews'],
        summary: 'Редактировать отзыв (владелец отзыва или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  rating: { type: 'integer', minimum: 1, maximum: 5 },
                  comment: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Отзыв обновлён', content: { 'application/json': { schema: { $ref: '#/components/schemas/Review' } } } },
          403: { description: 'Чужой отзыв' },
          404: { description: 'Отзыв не найден' },
        },
      },
      delete: {
        tags: ['Reviews'],
        summary: 'Удалить отзыв (владелец, MANAGER или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Отзыв удалён' },
          403: { description: 'Чужой отзыв' },
          404: { description: 'Отзыв не найден' },
        },
      },
    },
  },
};

module.exports = swaggerDocument;
