const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { prisma } = require('../src/config');

describe('SportPit & Gear REST API', () => {
  let customer1Token;
  let customer1Id;
  let customer2Token;
  let manager1Token;
  let manager2Token;
  let adminToken;

  let supplementCategoryId;
  let equipmentCategoryId;
  let wheyProductId;
  let beltProductId;
  let customer1OrderId;
  let customer1ReviewId;

  beforeAll(async () => {
    await prisma.review.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('password123', 10);

    await prisma.user.create({
      data: {
        email: 'manager1@sportpit.ru',
        name: 'Manager One',
        password: passwordHash,
        role: 'MANAGER',
      },
    });

    await prisma.user.create({
      data: {
        email: 'manager2@sportpit.ru',
        name: 'Manager Two',
        password: passwordHash,
        role: 'MANAGER',
      },
    });

    await prisma.user.create({
      data: {
        email: 'admin@sportpit.ru',
        name: 'Admin User',
        password: passwordHash,
        role: 'ADMIN',
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('1. Аутентификация (/api/auth)', () => {
    test('POST /api/auth/register — успешная регистрация покупателя (CUSTOMER)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'customer1@sportpit.ru',
        name: 'Атлет Первый',
        password: 'password123',
      });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user).toMatchObject({
        email: 'customer1@sportpit.ru',
        name: 'Атлет Первый',
        role: 'CUSTOMER',
      });
      expect(res.body.user).not.toHaveProperty('password');
      expect(res.headers['set-cookie']).toBeDefined();
      expect(res.headers['set-cookie'][0]).toMatch(/refreshToken=/);
      expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);

      customer1Token = res.body.accessToken;
      customer1Id = res.body.user.id;
    });

    test('POST /api/auth/register — ошибка 409 при повторном email', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'customer1@sportpit.ru',
        name: 'Дубликат',
        password: 'password123',
      });

      expect(res.statusCode).toBe(409);
      expect(res.body).toHaveProperty('error');
    });

    test('POST /api/auth/login — успешный вход и ошибка 401 при неверном пароле', async () => {
      const badRes = await request(app).post('/api/auth/login').send({
        email: 'customer1@sportpit.ru',
        password: 'wrongpassword',
      });
      expect(badRes.statusCode).toBe(401);

      const okRes = await request(app).post('/api/auth/login').send({
        email: 'customer1@sportpit.ru',
        password: 'password123',
      });
      expect(okRes.statusCode).toBe(200);
      expect(okRes.body).toHaveProperty('accessToken');
      expect(okRes.body.user.email).toBe('customer1@sportpit.ru');
      customer1Token = okRes.body.accessToken;
    });

    test('POST /api/auth/refresh и POST /api/auth/logout работают с httpOnly cookie', async () => {
      const agent = request.agent(app);

      const loginRes = await agent
        .post('/api/auth/login')
        .send({ email: 'customer1@sportpit.ru', password: 'password123' });
      expect(loginRes.statusCode).toBe(200);

      const refreshRes = await agent.post('/api/auth/refresh');
      expect(refreshRes.statusCode).toBe(200);
      expect(refreshRes.body).toHaveProperty('accessToken');

      const logoutRes = await agent.post('/api/auth/logout');
      expect(logoutRes.statusCode).toBe(200);

      const afterLogoutRes = await agent.post('/api/auth/refresh');
      expect(afterLogoutRes.statusCode).toBe(401);
    });

    test('GET /api/auth/me — проверка доступа по Bearer-токену', async () => {
      const unauthRes = await request(app).get('/api/auth/me');
      expect(unauthRes.statusCode).toBe(401);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${customer1Token}`);
      expect(meRes.statusCode).toBe(200);
      expect(meRes.body.user.id).toBe(customer1Id);
    });
  });

  describe('2. Категории и товары + RBAC и Ownership', () => {
    beforeAll(async () => {
      const reg2 = await request(app).post('/api/auth/register').send({
        email: 'customer2@sportpit.ru',
        name: 'Атлет Второй',
        password: 'password123',
      });
      customer2Token = reg2.body.accessToken;

      const m1 = await request(app).post('/api/auth/login').send({
        email: 'manager1@sportpit.ru',
        password: 'password123',
      });
      manager1Token = m1.body.accessToken;

      const m2 = await request(app).post('/api/auth/login').send({
        email: 'manager2@sportpit.ru',
        password: 'password123',
      });
      manager2Token = m2.body.accessToken;

      const adm = await request(app).post('/api/auth/login').send({
        email: 'admin@sportpit.ru',
        password: 'password123',
      });
      adminToken = adm.body.accessToken;
    });

    test('POST /api/categories — CUSTOMER получает 403, а MANAGER может создавать категории', async () => {
      const forbiddenRes = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${customer1Token}`)
        .send({ name: 'Протеины', slug: 'proteins', type: 'SUPPLEMENT' });
      expect(forbiddenRes.statusCode).toBe(403);

      const supRes = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${manager1Token}`)
        .send({
          name: 'Протеины',
          slug: 'proteins',
          type: 'SUPPLEMENT',
          description: 'Белковые добавки',
        });
      expect(supRes.statusCode).toBe(201);
      supplementCategoryId = supRes.body.id;

      const eqRes = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${manager1Token}`)
        .send({
          name: 'Бинты, наколенники и пояса',
          slug: 'gear',
          type: 'EQUIPMENT',
          description: 'Силовая экипировка',
        });
      expect(eqRes.statusCode).toBe(201);
      equipmentCategoryId = eqRes.body.id;
    });

    test('POST /api/products — создание спортпита и экипировки с валидацией', async () => {
      const invalidRes = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${manager1Token}`)
        .send({ name: 'А', price: -100, brand: 'X', productType: 'WRONG', categoryId: 1 });
      expect(invalidRes.statusCode).toBe(400);
      expect(invalidRes.body.details.length).toBeGreaterThanOrEqual(2);

      const wheyRes = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${manager1Token}`)
        .send({
          name: '100% Whey Gold Standard',
          description: 'Сывороточный протеин',
          price: 5500,
          stock: 15,
          brand: 'Optimum Nutrition',
          productType: 'SUPPLEMENT',
          categoryId: supplementCategoryId,
          weightGrams: 2270,
          flavor: 'Ваниль',
          servings: 74,
        });
      expect(wheyRes.statusCode).toBe(201);
      wheyProductId = wheyRes.body.id;

      const beltRes = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${manager1Token}`)
        .send({
          name: 'Тяжелоатлетический пояс Lever Belt',
          description: 'Кожаный пояс 10 мм с карабином',
          price: 7200,
          stock: 8,
          brand: 'SBD',
          productType: 'EQUIPMENT',
          categoryId: equipmentCategoryId,
          size: 'L',
          material: 'Натуральная кожа',
        });
      expect(beltRes.statusCode).toBe(201);
      beltProductId = beltRes.body.id;

      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${manager2Token}`)
        .send({
          name: 'Кистевые бинты Wrist Wraps',
          price: 1500,
          stock: 20,
          brand: 'Titan',
          productType: 'EQUIPMENT',
          categoryId: equipmentCategoryId,
          size: '60 см',
          material: 'Хлопок',
        });
    });

    test('GET /api/products — фильтрация по productType, цене и пагинация', async () => {
      const eqList = await request(app).get('/api/products?productType=EQUIPMENT&minPrice=2000&page=1&limit=5');
      expect(eqList.statusCode).toBe(200);
      expect(eqList.body.meta.total).toBe(1);
      expect(eqList.body.data[0].name).toContain('Lever Belt');

      const paged = await request(app).get('/api/products?page=1&limit=2');
      expect(paged.statusCode).toBe(200);
      expect(paged.body.data.length).toBe(2);
      expect(paged.body.meta.total).toBe(3);
      expect(paged.body.meta.pages).toBe(2);
    });

    test('PATCH /api/products/:id — проверка владельца (другой MANAGER получает 403, ADMIN может редактировать)', async () => {
      const otherManagerRes = await request(app)
        .patch(`/api/products/${wheyProductId}`)
        .set('Authorization', `Bearer ${manager2Token}`)
        .send({ price: 4990 });
      expect(otherManagerRes.statusCode).toBe(403);

      const ownerManagerRes = await request(app)
        .patch(`/api/products/${wheyProductId}`)
        .set('Authorization', `Bearer ${manager1Token}`)
        .send({ price: 5290 });
      expect(ownerManagerRes.statusCode).toBe(200);
      expect(ownerManagerRes.body.price).toBe(5290);

      const adminRes = await request(app)
        .patch(`/api/products/${wheyProductId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stock: 20 });
      expect(adminRes.statusCode).toBe(200);
      expect(adminRes.body.stock).toBe(20);
    });
  });

  describe('3. Заказы и отзывы (CRUD, списание остатков, проверка владельца)', () => {
    test('POST /api/orders — оформление заказа покупателем и списание товара со склада', async () => {
      const orderRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customer1Token}`)
        .send({
          shippingAddress: 'г. Москва, ул. Атлетов, д. 7',
          comment: 'Позвонить перед выездом',
          items: [
            { productId: wheyProductId, quantity: 2 },
            { productId: beltProductId, quantity: 1 },
          ],
        });

      expect(orderRes.statusCode).toBe(201);
      expect(orderRes.body.status).toBe('PENDING');
      expect(orderRes.body.totalPrice).toBe(5290 * 2 + 7200);
      expect(orderRes.body.items).toHaveLength(2);
      customer1OrderId = orderRes.body.id;

      const productCheck = await request(app).get(`/api/products/${wheyProductId}`);
      expect(productCheck.body.stock).toBe(18);
    });

    test('GET/PATCH /api/orders/:id — другой покупатель получает 403, MANAGER может сменить статус', async () => {
      const otherCustomerRes = await request(app)
        .get(`/api/orders/${customer1OrderId}`)
        .set('Authorization', `Bearer ${customer2Token}`);
      expect(otherCustomerRes.statusCode).toBe(403);

      const customerListRes = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${customer2Token}`);
      expect(customerListRes.statusCode).toBe(200);
      expect(customerListRes.body.data).toHaveLength(0);

      const customerForbiddenStatus = await request(app)
        .patch(`/api/orders/${customer1OrderId}`)
        .set('Authorization', `Bearer ${customer1Token}`)
        .send({ status: 'PAID' });
      expect(customerForbiddenStatus.statusCode).toBe(403);

      const managerUpdateRes = await request(app)
        .patch(`/api/orders/${customer1OrderId}`)
        .set('Authorization', `Bearer ${manager1Token}`)
        .send({ status: 'PAID' });
      expect(managerUpdateRes.statusCode).toBe(200);
      expect(managerUpdateRes.body.status).toBe('PAID');
    });

    test('CRUD /api/reviews — создание, редактирование владельцем, 403 чужому пользователю и удаление', async () => {
      const createRes = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${customer1Token}`)
        .send({
          productId: wheyProductId,
          rating: 5,
          comment: 'Отличный протеин и быстрая доставка!',
        });
      expect(createRes.statusCode).toBe(201);
      customer1ReviewId = createRes.body.id;

      const listRes = await request(app).get(`/api/reviews?productId=${wheyProductId}`);
      expect(listRes.statusCode).toBe(200);
      expect(listRes.body.meta.total).toBe(1);

      const otherEditRes = await request(app)
        .patch(`/api/reviews/${customer1ReviewId}`)
        .set('Authorization', `Bearer ${customer2Token}`)
        .send({ rating: 1 });
      expect(otherEditRes.statusCode).toBe(403);

      const ownerEditRes = await request(app)
        .patch(`/api/reviews/${customer1ReviewId}`)
        .set('Authorization', `Bearer ${customer1Token}`)
        .send({ comment: 'Обновлённый отзыв: вкус супер!' });
      expect(ownerEditRes.statusCode).toBe(200);

      const deleteRes = await request(app)
        .delete(`/api/reviews/${customer1ReviewId}`)
        .set('Authorization', `Bearer ${customer1Token}`);
      expect(deleteRes.statusCode).toBe(200);
    });

    test('PATCH /api/users/:id/role — только ADMIN может менять роли пользователей', async () => {
      const usersRes = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${manager1Token}`);
      expect(usersRes.statusCode).toBe(200);

      const managerAttempt = await request(app)
        .patch(`/api/users/${customer1Id}/role`)
        .set('Authorization', `Bearer ${manager1Token}`)
        .send({ role: 'MANAGER' });
      expect(managerAttempt.statusCode).toBe(403);

      const adminAttempt = await request(app)
        .patch(`/api/users/${customer1Id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'MANAGER' });
      expect(adminAttempt.statusCode).toBe(200);
      expect(adminAttempt.body.role).toBe('MANAGER');
    });
  });

  describe('4. Документация и безопасность', () => {
    test('GET /api/docs/ и /api/docs.json доступны, заголовки Helmet присутствуют', async () => {
      const docsRes = await request(app).get('/api/docs/');
      expect(docsRes.statusCode).toBe(200);
      expect(docsRes.text).toContain('Swagger UI');

      const jsonRes = await request(app).get('/api/docs.json');
      expect(jsonRes.statusCode).toBe(200);
      expect(jsonRes.body.components.schemas).toHaveProperty('Product');
      expect(jsonRes.body.components.schemas).toHaveProperty('Order');
      expect(jsonRes.headers['x-frame-options']).toBeDefined();
      expect(jsonRes.headers['x-content-type-options']).toBe('nosniff');
    });
  });
});
