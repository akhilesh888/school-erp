import { BadRequestException } from "@nestjs/common";
import { memoryStorage } from "multer";
import type { MulterOptions } from "@nestjs/platform-express/multer/interfaces/multer-options.interface";

export const MAX_STUDENT_DOCUMENT_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"];

export const studentDocumentsUploadOptions: MulterOptions = {
  storage: memoryStorage(),
  limits: {
    fileSize: MAX_STUDENT_DOCUMENT_SIZE,
    files: 1,
  },
  fileFilter: (_request, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return callback(
        new BadRequestException("Only PDF, JPEG and PNG files are allowed."),
        false,
      );
    }

    callback(null, true);
  },
};
