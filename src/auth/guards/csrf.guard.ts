import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import type { Request } from "express";

@Injectable()
export class CsrfGuard implements CanActivate {
  private readonly allowedOrigins = (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    const safeMethods = ["GET", "HEAD", "OPTIONS"];

    if (safeMethods.includes(request.method)) {
      return true;
    }

    const origin = request.get("origin");

    if (!origin) {
      return true;
    }

    if (!this.allowedOrigins.includes(origin)) {
      throw new ForbiddenException("Request origin is not allowed.");
    }

    return true;
  }
}
