import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { EntityNotFoundError, QueryFailedError } from 'typeorm';

export interface ErrorResponseBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

interface PostgresDriverError {
  code?: string;
  detail?: string;
  constraint?: string;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message: string | string[] = 'An unexpected error occurred';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        error = HttpStatus[statusCode] ?? exception.name;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resp = exceptionResponse as {
          message?: string | string[];
          error?: string;
        };
        message = resp.message ?? exception.message;
        error = resp.error ?? HttpStatus[statusCode] ?? exception.name;
      }
    } else if (exception instanceof EntityNotFoundError) {
      statusCode = HttpStatus.NOT_FOUND;
      error = 'Not Found';
      message = 'Requested record was not found';
    } else if (exception instanceof QueryFailedError) {
      const driverError = exception.driverError as PostgresDriverError | undefined;
      const code = driverError?.code;

      if (code === '23505') {
        statusCode = HttpStatus.CONFLICT;
        error = 'Conflict';
        message = driverError?.detail ?? 'A record with this unique value already exists';
      } else if (code === '23503') {
        statusCode = HttpStatus.BAD_REQUEST;
        error = 'Bad Request';
        message = 'Referenced record does not exist or is still in use';
      } else if (code === '23514') {
        statusCode = HttpStatus.BAD_REQUEST;
        error = 'Bad Request';
        message = driverError?.constraint
          ? `Database constraint violated: ${driverError.constraint}`
          : 'Request violates a data integrity constraint';
      } else if (code === '22P02') {
        statusCode = HttpStatus.BAD_REQUEST;
        error = 'Bad Request';
        message = 'Invalid identifier or input format';
      }
    }

    const body: ErrorResponseBody = {
      statusCode,
      error,
      message,
      path: request.originalUrl || request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(statusCode).json(body);
  }
}
