import type { FastifyReply } from 'fastify';
import { isAppError } from '../errors/app-error.js';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function sendSuccess<T>(
  reply: FastifyReply,
  data: T,
  statusCode = 200,
  meta?: Record<string, unknown>,
) {
  const body: ApiSuccessResponse<T> = { success: true, data };
  if (meta) {
    body.meta = meta;
  }
  return reply.status(statusCode).send(body);
}

export function sendError(
  reply: FastifyReply,
  code: string,
  message: string,
  statusCode = 400,
  details?: unknown,
) {
  const body: ApiErrorResponse = {
    success: false,
    error: { code, message, details },
  };
  return reply.status(statusCode).send(body);
}

export function handleRouteError(reply: FastifyReply, error: unknown) {
  if (isAppError(error)) {
    return sendError(reply, error.code, error.message, error.statusCode, error.details);
  }

  console.error(error);
  return sendError(reply, 'INTERNAL_ERROR', 'An unexpected error occurred', 500);
}
