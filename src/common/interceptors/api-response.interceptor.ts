
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import {
  ApiResponse,
  PaginatedApiResponse,
} from '../dto/api-response.dto.js';

type StandardApiResponse<T> =
  | ApiResponse<T>
  | PaginatedApiResponse<T>;

@Injectable()
export class ApiResponseInterceptor<T>
  implements NestInterceptor<T, StandardApiResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<StandardApiResponse<T>> {
    return next.handle().pipe(
      map((result) => {
        if (
          result !== null &&
          typeof result === 'object' &&
          'data' in result &&
          'pagination' in result
        ) {
          return {
            success: true,
            message: 'Request successful',
            ...result,
          } as StandardApiResponse<T>;
        }

        return {
          success: true,
          message: 'Request successful',
          data: result,
        };
      }),
    );
  }
}
