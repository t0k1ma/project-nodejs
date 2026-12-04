const { Prisma } = require('@prisma/client');
const multer = require('multer');

function errorHandler(err, _req, res, _next) {
  const isProduction = process.env.NODE_ENV === 'production';

  if (err instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: 'Размер файла не должен превышать 2 МБ',
      LIMIT_UNEXPECTED_FILE: err.field || 'Недопустимый тип файла или имя поля',
    };

    return res.status(400).json({
      error: messages[err.code] || err.message,
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Размер тела запроса превышает допустимый лимит',
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = err.meta?.target ? ` (${err.meta.target})` : '';
      return res.status(409).json({
        error: `Запись с таким уникальным полем уже существует${target}`,
      });
    }

    if (err.code === 'P2025') {
      return res.status(404).json({
        error: err.meta?.cause || 'Запись не найдена',
      });
    }

    if (err.code === 'P2003') {
      return res.status(400).json({
        error: 'Невозможно выполнить операцию: нарушена ссылочная целостность базы данных',
      });
    }

    return res.status(400).json({
      error: `Ошибка базы данных: ${err.message}`,
      ...(isProduction ? {} : { stack: err.stack }),
    });
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({
      error: 'Некорректные данные для базы данных',
      ...(isProduction ? {} : { details: err.message }),
    });
  }

  if (err.statusCode || err.status) {
    const statusCode = err.statusCode || err.status;
    return res.status(statusCode).json({
      error: err.message,
      ...(isProduction ? {} : { stack: err.stack }),
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err);
  }

  return res.status(500).json({
    error: 'Внутренняя ошибка сервера',
    ...(isProduction ? {} : { stack: err.stack }),
  });
}

module.exports = errorHandler;
