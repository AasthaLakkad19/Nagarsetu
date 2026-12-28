const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const { ApiError } = require('../utils/helpers');
const ALLOWED = ['.jpg', '.jpeg', '.png', '.webp'];
const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + path.extname(file.originalname).toLowerCase())
});
module.exports = multer({
  storage,
  limits: { fileSize: (Number(process.env.MAX_FILE_SIZE_MB) || 5) * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) =>
    ALLOWED.includes(path.extname(file.originalname).toLowerCase()) && /^image\/(jpeg|png|webp)$/.test(file.mimetype)
      ? cb(null, true) : cb(new ApiError(400, 'Only JPG, PNG or WEBP images are allowed'))
});
