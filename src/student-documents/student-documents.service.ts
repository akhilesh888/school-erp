import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../prisma/prisma.service.js";
import { UploadStudentDocumentDto } from "./dto/upload-student-document.dto.js";
import { mkdir, writeFile, unlink, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

function validateDocumentFile(file: Express.Multer.File): void {
  const buffer = file.buffer;

  const isPdf = buffer.subarray(0, 5).toString() === "%PDF-";

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPng =
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

  const valid =
    (file.mimetype === "application/pdf" && isPdf) ||
    (file.mimetype === "image/jpeg" && isJpeg) ||
    (file.mimetype === "image/png" && isPng);

  if (!valid) {
    throw new BadRequestException(
      "The uploaded file content does not match an allowed document format.",
    );
  }
}

@Injectable()
export class StudentDocumentsService implements OnModuleInit {
  private storageDirectory!: string;
  private readonly logger = new Logger(StudentDocumentsService.name);
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit(): Promise<void> {
    const configuredPath = this.configService.get<string>(
      "STUDENT_DOCUMENTS_STORAGE_PATH",
    );

    if (!configuredPath?.trim()) {
      throw new InternalServerErrorException(
        "Student document storage path is not configured.",
      );
    }

    this.storageDirectory = path.resolve(configuredPath);

    try {
      await mkdir(this.storageDirectory, {
        recursive: true,
        mode: 0o700,
      });
    } catch {
      throw new InternalServerErrorException(
        "Unable to initialize private student document storage.",
      );
    }
  }

  private async removeStoredFile(
    storageKey: string,
    context: string,
  ): Promise<void> {
    try {
      await unlink(path.join(this.storageDirectory, storageKey));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        this.logger.error(
          `Unable to remove student document file during ${context}.`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    }
  }

  async uploadDocument(
    studentId: string,
    file: Express.Multer.File,
    dto: UploadStudentDocumentDto,
    actorAdminId: string,
    ipAddress: string | null,
    userAgent: string | null,
    isReplacement: boolean,
  ) {
    if (!file || !file.buffer || file.size === 0) {
      throw new BadRequestException("The uploaded file is empty.");
    }

    validateDocumentFile(file);

    const documentType = dto.document_type.trim();

    if (!documentType) {
      throw new BadRequestException("Document type is required.");
    }

    const extension =
      file.mimetype === "application/pdf"
        ? ".pdf"
        : file.mimetype === "image/jpeg"
          ? ".jpg"
          : ".png";

    const storageKey = `${randomUUID()}${extension}`;
    const newFilePath = path.join(this.storageDirectory, storageKey);

    const originalFileName = path
      .basename(file.originalname.replace(/\\/g, "/"))
      .slice(0, 255);

    try {
      await writeFile(newFilePath, file.buffer, {
        flag: "wx",
        mode: 0o600,
      });
    } catch {
      throw new InternalServerErrorException(
        "Unable to save the uploaded document.",
      );
    }

    let oldStorageKey: string | null = null;

    try {
      const document = await this.prisma.$transaction(async (tx) => {
        const student = await tx.students.findUnique({
          where: { id: studentId },
          select: { id: true },
        });

        if (!student) {
          throw new NotFoundException("Student not found.");
        }

        const existing = await tx.student_documents.findUnique({
          where: {
            student_id_document_type: {
              student_id: studentId,
              document_type: documentType,
            },
          },
          select: {
            id: true,
            storage_key: true,
          },
        });

        if (isReplacement && !existing) {
          throw new NotFoundException("The document to replace was not found.");
        }

        if (!isReplacement && existing) {
          throw new ConflictException(
            "A document of this type already exists. Use the replace operation.",
          );
        }

        const data = {
          document_number: dto.document_number?.trim() || null,
          original_file_name: originalFileName,
          storage_key: storageKey,
          mime_type: file.mimetype,
          file_size: BigInt(file.size),
          uploaded_by: actorAdminId,
        };

        const savedDocument = existing
          ? await tx.student_documents.update({
              where: { id: existing.id },
              data,
            })
          : await tx.student_documents.create({
              data: {
                student_id: studentId,
                document_type: documentType,
                ...data,
              },
            });

        await tx.admin_audit_logs.create({
          data: {
            actor_admin_user_id: actorAdminId,
            action: existing
              ? "STUDENT_DOCUMENT_REPLACED"
              : "STUDENT_DOCUMENT_UPLOADED",
            entity_type: "STUDENT_DOCUMENT",
            entity_id: savedDocument.id,
            ip_address: ipAddress,
            user_agent: userAgent,
            details: {
              document_type: documentType,
              replaced: Boolean(existing),
            },
          },
        });

        if (existing) {
          oldStorageKey = existing.storage_key;
        }

        return savedDocument;
      });

      if (oldStorageKey) {
        await this.removeStoredFile(oldStorageKey, "document replacement");
      }

      const { storage_key: _storageKey, file_size, ...safeDocument } = document;

      return {
        message: oldStorageKey
          ? "Student document replaced successfully."
          : "Student document uploaded successfully.",
        document: {
          ...safeDocument,
          file_size: Number(file_size),
        },
      };
    } catch (error) {
      await this.removeStoredFile(storageKey, "failed document upload");
      throw error;
    }
  }

  async getStudentDocuments(studentId: string) {
    const student = await this.prisma.students.findUnique({
      where: { id: studentId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException("Student not found.");
    }

    const documents = await this.prisma.student_documents.findMany({
      where: { student_id: studentId },
      orderBy: { created_at: "desc" },
      select: {
        id: true,
        document_type: true,
        document_number: true,
        original_file_name: true,
        mime_type: true,
        file_size: true,
        uploaded_by: true,
        created_at: true,
        updated_at: true,
      },
    });

    return {
      documents: documents.map((document) => ({
        ...document,
        file_size: Number(document.file_size),
      })),
    };
  }

  async getDocumentForDownload(studentId: string, documentId: string) {
    const document = await this.prisma.student_documents.findFirst({
      where: {
        id: documentId,
        student_id: studentId,
      },
      select: {
        storage_key: true,
        original_file_name: true,
        mime_type: true,
      },
    });

    if (!document) {
      throw new NotFoundException("Student document not found.");
    }

    if (!/^[0-9a-f-]{36}\.(pdf|jpg|png)$/i.test(document.storage_key)) {
      throw new InternalServerErrorException(
        "The stored document reference is invalid.",
      );
    }

    const filePath = path.join(this.storageDirectory, document.storage_key);

    try {
      const fileInfo = await stat(filePath);

      if (!fileInfo.isFile()) {
        throw new Error("Stored document is not a file.");
      }
    } catch {
      throw new NotFoundException(
        "The stored document file could not be found.",
      );
    }

    return {
      stream: createReadStream(filePath),
      originalFileName: document.original_file_name,
      mimeType: document.mime_type,
    };
  }

  async deleteDocument(
    studentId: string,
    documentId: string,
    actorAdminId: string,
    ipAddress: string | null,
    userAgent: string | null,
  ) {
    const document = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.student_documents.findFirst({
        where: {
          id: documentId,
          student_id: studentId,
        },
        select: {
          id: true,
          storage_key: true,
          document_type: true,
        },
      });

      if (!existing) {
        throw new NotFoundException("Student document not found.");
      }

      await tx.student_documents.delete({
        where: { id: existing.id },
      });

      await tx.admin_audit_logs.create({
        data: {
          actor_admin_user_id: actorAdminId,
          action: "STUDENT_DOCUMENT_DELETED",
          entity_type: "STUDENT_DOCUMENT",
          entity_id: existing.id,
          ip_address: ipAddress,
          user_agent: userAgent,
          details: {
            document_type: existing.document_type,
          },
        },
      });

      return existing;
    });

    await this.removeStoredFile(document.storage_key, "document deletion");

    return {
      message: "Student document deleted successfully.",
    };
  }
}
