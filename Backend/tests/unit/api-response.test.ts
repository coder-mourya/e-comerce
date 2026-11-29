import { describe, it, expect, vi } from 'vitest';
import { sendSuccess, sendError, handleRouteError } from '../../src/common/responses/api-response.js';
import { AppError } from '../../src/common/errors/app-error.js';

describe('API Response Helpers', () => {
  it('sendSuccess sends correct structure and status code', () => {
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
    } as any;

    sendSuccess(mockReply, { id: '123' }, 201, { page: 1 });
    expect(mockReply.status).toHaveBeenCalledWith(201);
    expect(mockReply.send).toHaveBeenCalledWith({
      success: true,
      data: { id: '123' },
      meta: { page: 1 },
    });
  });

  it('sendError formats standard error payload', () => {
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
    } as any;

    sendError(mockReply, 'NOT_FOUND', 'Item not found', 404, { id: 'item_1' });
    expect(mockReply.status).toHaveBeenCalledWith(404);
    expect(mockReply.send).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Item not found',
        details: { id: 'item_1' },
      },
    });
  });

  it('handleRouteError handles AppError instances', () => {
    const mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
    } as any;

    const error = new AppError('BAD_REQUEST', 'Validation failed', 400, { field: 'email' });
    handleRouteError(mockReply, error);

    expect(mockReply.status).toHaveBeenCalledWith(400);
    expect(mockReply.send).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        details: { field: 'email' },
      },
    });
  });
});
