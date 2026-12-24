import { ClassSerializerInterceptor, ValidationPipe, type INestApplication } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('VialRelay API (e2e — Health & Auth M3)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
    await app.init();

    jwtService = app.get(JwtService);
  });

  afterEach(async () => {
    await app?.close();
  });

  it('GET /api/v1/health is public and returns ok', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('vialrelay-api');
  });

  it('GET /api/v1/auth/me rejects missing, tampered, and expired tokens with standard error shape', async () => {
    const missingRes = await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    expect(missingRes.body).toMatchObject({
      statusCode: 401,
      path: '/api/v1/auth/me',
    });
    expect(missingRes.body.timestamp).toBeTruthy();

    const tamperedRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not.a.valid.token')
      .expect(401);
    expect(tamperedRes.body).toMatchObject({
      statusCode: 401,
      message: 'Invalid access token',
      path: '/api/v1/auth/me',
    });

    const expiredToken = await jwtService.signAsync(
      {
        sub: '11111111-1111-4111-8111-111111111111',
        email: 'admin@vialrelay.org',
        role: 'NETWORK_ADMIN',
        hospitalId: null,
        tokenType: 'access',
      },
      {
        secret: process.env.JWT_SECRET,
        expiresIn: -30,
      },
    );

    const expiredRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);
    expect(expiredRes.body).toMatchObject({
      statusCode: 401,
      message: 'Access token has expired',
      path: '/api/v1/auth/me',
    });
  });

  it('POST /api/v1/auth/login -> /me -> /refresh -> /logout revokes session server-side', async () => {
    // Invalid DTO returns 400 with standard error shape
    const badDtoRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '123' })
      .expect(400);
    expect(badDtoRes.body.statusCode).toBe(400);
    expect(badDtoRes.body.path).toBe('/api/v1/auth/login');

    // Valid login with seeded NETWORK_ADMIN
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);

    expect(loginRes.body.accessToken).toBeTruthy();
    expect(loginRes.body.user.email).toBe('admin@vialrelay.org');
    expect(loginRes.body.user.passwordHash).toBeUndefined();
    expect(loginRes.body.user.refreshTokenHash).toBeUndefined();

    const setCookieHeader = loginRes.headers['set-cookie'];
    expect(setCookieHeader).toBeDefined();
    const refreshCookie = Array.isArray(setCookieHeader) ? setCookieHeader[0] : setCookieHeader;
    expect(refreshCookie).toContain('vr_refresh=');
    expect(refreshCookie).toContain('HttpOnly');

    // Access protected /auth/me endpoint
    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.accessToken}`)
      .expect(200);
    expect(meRes.body.email).toBe('admin@vialrelay.org');
    expect(meRes.body.passwordHash).toBeUndefined();

    // Refresh via httpOnly cookie
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie)
      .expect(200);
    expect(refreshRes.body.accessToken).toBeTruthy();
    const rotatedCookieHeader = refreshRes.headers['set-cookie'];
    const rotatedCookie = Array.isArray(rotatedCookieHeader)
      ? rotatedCookieHeader[0]
      : rotatedCookieHeader;

    // Logout revokes refresh token server-side
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${refreshRes.body.accessToken}`)
      .expect(200);

    // Subsequent refresh using the revoked cookie must fail with 401
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', rotatedCookie)
      .expect(401);
  });
});
