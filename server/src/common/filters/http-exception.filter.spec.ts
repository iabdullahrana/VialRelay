import { type ArgumentsHost, BadRequestException } from '@nestjs/common';
import { EntityNotFoundError, QueryFailedError } from 'typeorm';
import { HttpExceptionFilter } from './http-exception.filter.js';

function createHost(path = '/api/v1/batches') {
  let capturedStatus = 0;
  let capturedBody: Record<string, unknown> = {};

  const response = {
    status: vi.fn((code: number) => {
      capturedStatus = code;
      return response;
    }),
    json: vi.fn((body: Record<string, unknown>) => {
      capturedBody = body;
      return response;
    }),
  };

  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => ({ originalUrl: path, url: path }),
    }),
  } as unknown as ArgumentsHost;

  return {
    host,
    getStatus: () => capturedStatus,
    getBody: () => capturedBody,
  };
}

describe('HttpExceptionFilter (Module M4)', () => {
  const filter = new HttpExceptionFilter();

  it('formats standard HttpException with consistent error contract', () => {
    const ctx = createHost('/api/v1/auth/login');
    filter.catch(new BadRequestException(['email must be valid']), ctx.host);

    expect(ctx.getStatus()).toBe(400);
    expect(ctx.getBody()).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      message: ['email must be valid'],
      path: '/api/v1/auth/login',
    });
    expect(ctx.getBody().timestamp).toBeTruthy();
  });

  it('translates Postgres unique violation (23505) to 409 Conflict', () => {
    const ctx = createHost('/api/v1/batches');
    const err = new QueryFailedError('INSERT ...', [], {
      code: '23505',
      detail: 'Key (lot_number)=(VR-101) already exists.',
    } as unknown as Error);

    filter.catch(err, ctx.host);
    expect(ctx.getStatus()).toBe(409);
    expect(ctx.getBody().error).toBe('Conflict');
    expect(ctx.getBody().message).toContain('already exists');
  });

  it('translates Postgres FK violation (23503) and invalid UUID (22P02) to 400 Bad Request', () => {
    const fkCtx = createHost('/api/v1/hospitals/abc');
    filter.catch(
      new QueryFailedError('DELETE ...', [], { code: '23503' } as unknown as Error),
      fkCtx.host,
    );
    expect(fkCtx.getStatus()).toBe(400);

    const uuidCtx = createHost('/api/v1/batches/bad-id');
    filter.catch(
      new QueryFailedError('SELECT ...', [], { code: '22P02' } as unknown as Error),
      uuidCtx.host,
    );
    expect(uuidCtx.getStatus()).toBe(400);
  });

  it('translates TypeORM EntityNotFoundError to 404 Not Found', () => {
    const ctx = createHost('/api/v1/batches/missing');
    filter.catch(new EntityNotFoundError('BiologicBatch', { id: 'missing' }), ctx.host);
    expect(ctx.getStatus()).toBe(404);
    expect(ctx.getBody().error).toBe('Not Found');
  });
});
