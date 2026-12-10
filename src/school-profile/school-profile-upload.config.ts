import { BadRequestException } from "@nestjs/common";
import { memoryStorage } from "multer";
import type { MulterOptions } from "@nestjs/platform-express/multer/interfaces/multer-options.interface";

export const MAX_SCHOOL_LOGO_SIZE = 2 * 1024 * 1024;

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png"];

export const schoolProfileUploadOptions: MulterOptions = {
  storage: memoryStorage(),
  limits: {
    fileSize: MAX_SCHOOL_LOGO_SIZE,
    files: 1,
  },
  fileFilter: (_request, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return callback(
        new BadRequestException("Only JPEG and PNG logo files are allowed."),
        false,
      );
    }

    callback(null, true);
  },
};
