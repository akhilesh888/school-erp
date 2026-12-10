import {
  Controller,
  Post,
  Patch,
  Get,
  Delete,
  Res,
  Param,
  ParseUUIDPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Body,
  Req,
  BadRequestException,
} from "@nestjs/common";

import type { Response } from "express";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Express } from "express";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard.js";
import type { AuthenticatedRequest } from "../auth/guards/admin-auth.guard.js";
import { PermissionsGuard } from "../auth/guards/permissions.guard.js";
import { RequirePermissions } from "../auth/decorators/require-permissions.decorator.js";
import { StudentDocumentsService } from "./student-documents.service.js";
import { UploadStudentDocumentDto } from "./dto/upload-student-document.dto.js";
import { studentDocumentsUploadOptions } from "./student-documents-upload.config.js";

@Controller("students/:studentId/documents")
@UseGuards(AdminAuthGuard, PermissionsGuard)
export class StudentDocumentsController {
  constructor(
    private readonly studentDocumentsService: StudentDocumentsService,
  ) {}

  @Post()
  @RequirePermissions("student_documents.upload")
  @UseInterceptors(FileInterceptor("file", studentDocumentsUploadOptions))
  uploadDocument(
    @Param("studentId", new ParseUUIDPipe()) studentId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadStudentDocumentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!file) {
      throw new BadRequestException("A document file is required.");
    }

    return this.studentDocumentsService.uploadDocument(
      studentId,
      file,
      dto,
      request.admin.id,
      request.ip ?? null,
      request.headers["user-agent"] ?? null,
      false,
    );
  }

  @Patch()
  @RequirePermissions("student_documents.replace")
  @UseInterceptors(FileInterceptor("file", studentDocumentsUploadOptions))
  replaceDocument(
    @Param("studentId", new ParseUUIDPipe()) studentId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadStudentDocumentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!file) {
      throw new BadRequestException("A document file is required.");
    }

    return this.studentDocumentsService.uploadDocument(
      studentId,
      file,
      dto,
      request.admin.id,
      request.ip ?? null,
      request.headers["user-agent"] ?? null,
      true,
    );
  }

  @Get()
  @RequirePermissions("student_documents.view")
  getStudentDocuments(
    @Param("studentId", new ParseUUIDPipe()) studentId: string,
  ) {
    return this.studentDocumentsService.getStudentDocuments(studentId);
  }

  @Get(":documentId/download")
  @RequirePermissions("student_documents.view")
  async downloadDocument(
    @Param("studentId", new ParseUUIDPipe()) studentId: string,
    @Param("documentId", new ParseUUIDPipe()) documentId: string,
    @Res() response: Response,
  ) {
    const document = await this.studentDocumentsService.getDocumentForDownload(
      studentId,
      documentId,
    );

    response.set({
      "Content-Type": document.mimeType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(document.originalFileName)}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    });

    document.stream.on("error", () => {
      if (!response.headersSent) {
        response.status(500).end();
      } else {
        response.destroy();
      }
    });

    document.stream.pipe(response);
  }

  @Delete(":documentId")
  @RequirePermissions("student_documents.delete")
  deleteDocument(
    @Param("studentId", new ParseUUIDPipe()) studentId: string,
    @Param("documentId", new ParseUUIDPipe()) documentId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.studentDocumentsService.deleteDocument(
      studentId,
      documentId,
      request.admin.id,
      request.ip ?? null,
      request.headers["user-agent"] ?? null,
    );
  }
}
