# SportPit & Gear API — интернет-магазин спортивного питания и экипировки

REST API для управления интернет-магазином спортивного питания (протеины, креатин, BCAA) и силовой экипировки (кистевые бинты, наколенники, тяжелоатлетические пояса).

## Стек технологий

- **Node.js + Express** — маршрутизация и middleware
- **Prisma ORM + SQLite** — реляционная база данных и миграции
- **JWT (`jsonwebtoken`) + `bcrypt` + `cookie-parser`** — access/refresh аутентификация (Bearer + `httpOnly` cookie)
- **Joi** — валидация входящих данных
- **Multer** — загрузка изображений товаров (JPEG/PNG/WebP до 2 МБ)
- **Helmet + CORS + `express-rate-limit`** — безопасность API
- **Swagger UI (`swagger-ui-express`)** — интерактивная OpenAPI-документация (`/api/docs`)
- **Jest + Supertest** — интеграционное тестирование
- **Docker + Docker Compose** — контейнеризация

---

## Структура базы данных (6 связанных моделей)

- **User** (`id`, `email`, `name`, `password`, `role`, `createdAt`)
  - Роли: `CUSTOMER` (покупатель), `MANAGER` (менеджер каталога и заказов), `ADMIN` (администратор)
- **Category** (`id`, `name`, `slug`, `type`, `description`, `createdAt`)
  - Типы: `SUPPLEMENT` (пищевые добавки), `EQUIPMENT` (экипировка)
- **Product** (`id`, `name`, `description`, `price`, `stock`, `brand`, `productType`, `weightGrams`, `flavor`, `servings`, `size`, `material`, `imageUrl`, `categoryId`, `ownerId`)
  - Связан с `Category` (многие-к-одному) и `User` (владелец карточки `owner`)
- **Order** (`id`, `status`, `totalPrice`, `shippingAddress`, `comment`, `userId`, `createdAt`)
  - Статусы: `PENDING`, `PAID`, `SHIPPED`, `CANCELLED`
  - Связан с `User` (владелец заказа)
- **OrderItem** (`id`, `quantity`, `priceAtPurchase`, `orderId`, `productId`)
  - Связывает `Order` и `Product` (многие-ко-многим с количеством и ценой на момент покупки)
- **Review** (`id`, `rating`, `comment`, `userId`, `productId`, `createdAt`)
  - Связан с `User` и `Product`

---

## Инструкция по запуску

### 1. Локальный запуск (Node.js)

```bash
# 1. Установить зависимости
npm install

# 2. Создать .env из примера (при необходимости отредактировать секреты)
cp .env.example .env

# 3. Сгенерировать Prisma Client и применить схему к БД
npx prisma generate
npx prisma db push

# 4. Заполнить базу тестовыми данными (админ, менеджер, покупатель, категории, товары)
npm run prisma:seed

# 5. Запустить сервер (в dev-режиме: npm run dev)
npm start
```

Сервер запустится на `http://localhost:3000`.
Swagger UI: `http://localhost:3000/api/docs`

Тестовые аккаунты после `npm run prisma:seed` (пароль у всех: `password123`):
- **ADMIN:** `admin@sportpit.ru`
- **MANAGER:** `manager@sportpit.ru`
- **CUSTOMER:** `athlete@sportpit.ru`

### 2. Запуск в Docker Compose

```bash
docker compose up --build -d
```

Проверить состояние:
```bash
curl http://localhost:3000/api/health
```

### 3. Запуск автотестов

```bash
npm test
```

---

## Список эндпоинтов

### Системные и документация
| Метод | URL | Описание | Доступ |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Проверка работы сервиса | Публичный |
| `GET` | `/api/docs` | Интерактивная документация Swagger UI | Публичный |
| `GET` | `/api/docs.json` | Спецификация OpenAPI 3.0 в JSON | Публичный |

### Аутентификация (`/api/auth`)
| Метод | URL | Описание | Доступ |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Регистрация (`CUSTOMER`), выдача access/refresh токенов | Публичный |
| `POST` | `/api/auth/login` | Вход по email и паролю | Публичный |
| `POST` | `/api/auth/refresh` | Обновление токенов по `refreshToken` (cookie или body) | По refresh-токену |
| `POST` | `/api/auth/logout` | Выход (очистка cookie `refreshToken`) | Публичный |
| `GET` | `/api/auth/me` | Профиль текущего пользователя | Авторизованный |

### Пользователи (`/api/users`)
| Метод | URL | Описание | Доступ |
| --- | --- | --- | --- |
| `GET` | `/api/users` | Список пользователей (фильтр `role`, пагинация `page`, `limit`) | `MANAGER`, `ADMIN` |
| `GET` | `/api/users/:id` | Профиль пользователя по ID | `MANAGER`, `ADMIN` |
| `PATCH` | `/api/users/:id/role` | Изменение роли пользователя | `ADMIN` |
| `DELETE` | `/api/users/:id` | Удаление пользователя | `ADMIN` |

### Категории (`/api/categories`)
| Метод | URL | Описание | Доступ |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | Список категорий (`type=SUPPLEMENT|EQUIPMENT`, `search`, пагинация) | Публичный |
| `GET` | `/api/categories/:id` | Категория и список её товаров | Публичный |
| `POST` | `/api/categories` | Создать категорию | `MANAGER`, `ADMIN` |
| `PATCH` | `/api/categories/:id` | Обновить категорию | `MANAGER`, `ADMIN` |
| `DELETE` | `/api/categories/:id` | Удалить пустую категорию | `ADMIN` |

### Товары (`/api/products`)
| Метод | URL | Описание | Доступ |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Каталог с фильтрами (`categoryId`, `productType`, `brand`, `minPrice`, `maxPrice`, `inStock`, `search`, `sortBy`, `order`) и пагинацией (`page`, `limit`) | Публичный |
| `GET` | `/api/products/:id` | Карточка товара с отзывами и средним рейтингом | Публичный |
| `POST` | `/api/products` | Добавить товар (добавку или экипировку) | `MANAGER`, `ADMIN` |
| `PATCH` | `/api/products/:id` | Обновить товар | Владелец (`MANAGER`) или `ADMIN` |
| `DELETE` | `/api/products/:id` | Удалить товар | Владелец (`MANAGER`) или `ADMIN` |
| `POST` | `/api/products/:id/image` | Загрузить фото товара (`multipart/form-data`, ключ `image`) | Владелец (`MANAGER`) или `ADMIN` |

### Заказы (`/api/orders`)
| Метод | URL | Описание | Доступ |
| --- | --- | --- | --- |
| `GET` | `/api/orders` | Список заказов (`CUSTOMER` видит только свои; фильтр `status`, `userId`, пагинация) | Авторизованный |
| `GET` | `/api/orders/:id` | Детали заказа | Владелец или `MANAGER`/`ADMIN` |
| `POST` | `/api/orders` | Оформить заказ (списание остатков в транзакции) | Авторизованный |
| `PATCH` | `/api/orders/:id` | Обновить/отменить заказ (`CUSTOMER` при `PENDING`, персонал — любой статус) | Владелец или `MANAGER`/`ADMIN` |
| `DELETE` | `/api/orders/:id` | Удалить заказ с возвратом остатков | Владелец (`PENDING`/`CANCELLED`) или `ADMIN` |

### Отзывы (`/api/reviews`)
| Метод | URL | Описание | Доступ |
| --- | --- | --- | --- |
| `GET` | `/api/reviews` | Отзывы (`productId`, `userId`, `minRating`, пагинация) | Публичный |
| `GET` | `/api/reviews/:id` | Один отзыв | Публичный |
| `POST` | `/api/reviews` | Добавить отзыв | Авторизованный |
| `PATCH` | `/api/reviews/:id` | Редактировать отзыв | Владелец или `ADMIN` |
| `DELETE` | `/api/reviews/:id` | Удалить отзыв | Владелец, `MANAGER` или `ADMIN` |

---

## Деплой (Render / Railway / VPS)

1. **Render** (есть готовый [`render.yaml`](render.yaml)):
   - Залейте проект в GitHub.
   - В Render выберите **New -> Blueprint** (или **Web Service** с `Runtime: Docker`) и подключите репозиторий.
   - Render автоматически соберёт `Dockerfile`, задаст `PORT` и проверит `/api/health`.
2. **Railway**:
   - **New Project -> Deploy from GitHub Repo** — Railway определит `Dockerfile`, создаст сервис и выдаст публичный HTTPS URL.
   - При необходимости добавьте переменные `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` и Volume на `/app/data`.
3. **VPS**:
   - Склонируйте репозиторий на сервер с Docker и выполните `docker compose up --build -d`.
