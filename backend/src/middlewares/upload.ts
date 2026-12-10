import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const createImageUpload = (maxFileSizeMb: number) =>
  multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxFileSizeMb * 1024 * 1024,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return cb(
          new ApiError(
            400,
            'Invalid file type. Only jpg, png, and webp images are allowed'
          )
        );
      }
      cb(null, true);
    },
  });

export const uploadAvatar = createImageUpload(2).single('avatar');
export const uploadProductImages = createImageUpload(5).array('images', 5);
