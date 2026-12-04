const multer = require('multer');
const fs = require('fs');
const path = require('path');
const config = require('../config');

const resolvedUploadDir = path.resolve(__dirname, '../../', config.uploadDir);

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    fs.mkdirSync(resolvedUploadDir, { recursive: true });
    cb(null, resolvedUploadDir);
  },
  filename(_req, file, cb) {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Допустимы только JPEG, PNG и WebP'));
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxFileSize,
  },
});

module.exports = upload;
