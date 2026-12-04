const bcrypt = require('bcrypt');
const config = require('../src/config');
const { prisma } = config;

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('Seed пропущен: база данных уже содержит пользователей.');
    return;
  }

  const passwordHash = await bcrypt.hash('password123', config.bcryptRounds);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@sportpit.ru',
      name: 'Администратор магазина',
      password: passwordHash,
      role: 'ADMIN',
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: 'manager@sportpit.ru',
      name: 'Менеджер каталога',
      password: passwordHash,
      role: 'MANAGER',
    },
  });

  const customer = await prisma.user.create({
    data: {
      email: 'athlete@sportpit.ru',
      name: 'Атлет Иван',
      password: passwordHash,
      role: 'CUSTOMER',
    },
  });

  const proteinCat = await prisma.category.create({
    data: {
      name: 'Протеины и гейнеры',
      slug: 'proteins',
      type: 'SUPPLEMENT',
      description: 'Сывороточные, казеиновые и комплексные белковые добавки',
    },
  });

  const aminoCat = await prisma.category.create({
    data: {
      name: 'Креатин и аминокислоты',
      slug: 'creatine-bcaa',
      type: 'SUPPLEMENT',
      description: 'Моногидрат креатина, BCAA, EAA и предтренировочные комплексы',
    },
  });

  const wrapsCat = await prisma.category.create({
    data: {
      name: 'Бинты и наколенники',
      slug: 'wraps-sleeves',
      type: 'EQUIPMENT',
      description: 'Кистевые и коленные бинты, неопреновые наколенники для приседаний',
    },
  });

  const beltsCat = await prisma.category.create({
    data: {
      name: 'Атлетические пояса',
      slug: 'belts',
      type: 'EQUIPMENT',
      description: 'Кожаные и нейлоновые пояса для становой тяги и приседа',
    },
  });

  const whey = await prisma.product.create({
    data: {
      name: '100% Whey Gold Standard',
      description: 'Сывороточный протеин на основе изолята, 24г белка на порцию',
      price: 5890,
      stock: 20,
      brand: 'Optimum Nutrition',
      productType: 'SUPPLEMENT',
      weightGrams: 2270,
      flavor: 'Двойной шоколад',
      servings: 74,
      categoryId: proteinCat.id,
      ownerId: manager.id,
    },
  });

  await prisma.product.create({
    data: {
      name: 'Creatine Monohydrate 100% Pure',
      description: 'Микронизированный моногидрат креатина для роста силовых показателей',
      price: 1690,
      stock: 35,
      brand: 'Maxler',
      productType: 'SUPPLEMENT',
      weightGrams: 500,
      flavor: 'Без вкуса',
      servings: 100,
      categoryId: aminoCat.id,
      ownerId: manager.id,
    },
  });

  await prisma.product.create({
    data: {
      name: 'Кистевые бинты Titanium Wrist Wraps',
      description: 'Жёсткие кистевые бинты длиной 60 см с петлей для большого пальца',
      price: 1990,
      stock: 18,
      brand: 'Titan',
      productType: 'EQUIPMENT',
      size: '60 см',
      material: 'Хлопок / эластан',
      categoryId: wrapsCat.id,
      ownerId: manager.id,
    },
  });

  const kneeSleeves = await prisma.product.create({
    data: {
      name: 'Наколенники SBD Knee Sleeves 7mm',
      description: 'Одобренные IPF неопреновые наколенники толщиной 7 мм',
      price: 8900,
      stock: 12,
      brand: 'SBD',
      productType: 'EQUIPMENT',
      size: 'L',
      material: 'Неопрен 7мм',
      categoryId: wrapsCat.id,
      ownerId: admin.id,
    },
  });

  await prisma.product.create({
    data: {
      name: 'Пояс тяжелоатлетический с карабином Lever Belt',
      description: 'Толщина 10 мм, ширина 10 см, стальной рычажный замок',
      price: 7490,
      stock: 9,
      brand: 'RDX',
      productType: 'EQUIPMENT',
      size: 'M (75-95 см)',
      material: 'Натуральная кожа',
      categoryId: beltsCat.id,
      ownerId: manager.id,
    },
  });

  await prisma.review.create({
    data: {
      rating: 5,
      comment: 'Беру уже третью банку, отлично растворяется в воде и молоке!',
      userId: customer.id,
      productId: whey.id,
    },
  });

  await prisma.review.create({
    data: {
      rating: 5,
      comment: 'Наколенники плотно сидят, колени отлично согреты на приседаниях.',
      userId: customer.id,
      productId: kneeSleeves.id,
    },
  });

  console.log('База данных успешно заполнена начальными данными SportPit & Gear!');
}

main()
  .catch((err) => {
    console.error('Ошибка seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
