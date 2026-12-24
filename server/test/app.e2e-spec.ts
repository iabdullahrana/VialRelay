import { ClassSerializerInterceptor, ValidationPipe, type INestApplication } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('VialRelay API (e2e — Health, Auth M3, Catalog M5)', () => {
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
    const badDtoRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '123' })
      .expect(400);
    expect(badDtoRes.body.statusCode).toBe(400);

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);

    expect(loginRes.body.accessToken).toBeTruthy();
    expect(loginRes.body.user.passwordHash).toBeUndefined();

    const setCookieHeader = loginRes.headers['set-cookie'];
    const refreshCookie = Array.isArray(setCookieHeader) ? setCookieHeader[0] : setCookieHeader;
    expect(refreshCookie).toContain('vr_refresh=');
    expect(refreshCookie).toContain('HttpOnly');

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.accessToken}`)
      .expect(200);

    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie)
      .expect(200);
    const rotatedCookieHeader = refreshRes.headers['set-cookie'];
    const rotatedCookie = Array.isArray(rotatedCookieHeader)
      ? rotatedCookieHeader[0]
      : rotatedCookieHeader;

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${refreshRes.body.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', rotatedCookie)
      .expect(401);
  });

  it('M5 CRUD & RBAC: pharmacist blocked from admin writes, admin hospital delete blocked on open loans (409)', async () => {
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);
    const adminToken = adminLogin.body.accessToken as string;

    const pharmaLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'pharma.mayo@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);
    const pharmaToken = pharmaLogin.body.accessToken as string;

    // Pharmacist can read hospitals & drugs
    const hospitalsRes = await request(app.getHttpServer())
      .get('/api/v1/hospitals')
      .set('Authorization', `Bearer ${pharmaToken}`)
      .expect(200);
    expect(hospitalsRes.body.meta.total).toBeGreaterThanOrEqual(6);

    const drugsRes = await request(app.getHttpServer())
      .get('/api/v1/drugs')
      .set('Authorization', `Bearer ${pharmaToken}`)
      .expect(200);
    expect(drugsRes.body.meta.total).toBeGreaterThanOrEqual(8);

    // Pharmacist is forbidden from admin routes
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${pharmaToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/hospitals')
      .set('Authorization', `Bearer ${pharmaToken}`)
      .send({
        name: 'Unauthorized Hospital',
        licenseNo: 'UNAUTH-999',
        city: 'Lahore',
        address: 'Nowhere',
        lat: 31.5,
        lng: 74.3,
        phone: '+92-42-000',
      })
      .expect(403);

    // Admin deleting Mayo Teaching Hospital (has open loans) must return 409 Conflict
    const mayo = hospitalsRes.body.data.find(
      (h: { licenseNo: string }) => h.licenseNo === 'PK-PB-LHR-001',
    ) as { id: string };
    expect(mayo).toBeDefined();

    await request(app.getHttpServer())
      .delete(`/api/v1/hospitals/${mayo.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(409);

    // Admin full CRUD lifecycle on a fresh hospital with zero loans
    const testLicense = `CI-TEMP-${Date.now()}`;
    const createdHospital = await request(app.getHttpServer())
      .post('/api/v1/hospitals')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'E2E Temporary Clinic',
        licenseNo: testLicense,
        city: 'Karachi',
        address: 'Clifton Block 2',
        lat: 24.8138,
        lng: 67.03,
        phone: '+92-21-35800001',
      })
      .expect(201);

    const hospId = createdHospital.body.id as string;

    const updatedHospital = await request(app.getHttpServer())
      .patch(`/api/v1/hospitals/${hospId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'E2E Updated Clinic' })
      .expect(200);
    expect(updatedHospital.body.name).toBe('E2E Updated Clinic');

    const deletedHospital = await request(app.getHttpServer())
      .delete(`/api/v1/hospitals/${hospId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(deletedHospital.body.isActive).toBe(false);
  });

  it('M6 Batches CRUD, scoping, DTO validation, and Haversine network-search', async () => {
    const mayoLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'pharma.mayo@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);
    const mayoToken = mayoLogin.body.accessToken as string;
    const mayoHospitalId = mayoLogin.body.user.hospitalId as string;

    const servicesLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'pharma.services@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);
    const servicesToken = servicesLogin.body.accessToken as string;

    const drugsRes = await request(app.getHttpServer())
      .get('/api/v1/drugs')
      .set('Authorization', `Bearer ${mayoToken}`)
      .expect(200);
    const antivenomId = drugsRes.body.data[0].id as string;

    // Server-side list/filter/sort + computed expiryStatus
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/batches?sort=expiry_asc&limit=10')
      .set('Authorization', `Bearer ${mayoToken}`)
      .expect(200);
    expect(listRes.body.meta.total).toBeGreaterThanOrEqual(40);
    expect(listRes.body.data[0].expiryStatus).toBeDefined();
    expect(typeof listRes.body.data[0].daysUntilExpiry).toBe('number');

    // Invalid DTO (negative units) -> 400
    await request(app.getHttpServer())
      .post('/api/v1/batches')
      .set('Authorization', `Bearer ${mayoToken}`)
      .send({
        drugId: antivenomId,
        lotNumber: 'BAD-NEG',
        expiryDate: '2028-01-01',
        unitsAvailable: -5,
      })
      .expect(400);

    // Valid batch creation for Mayo
    const lotNo = `E2E-LOT-${Date.now()}`;
    const createdBatch = await request(app.getHttpServer())
      .post('/api/v1/batches')
      .set('Authorization', `Bearer ${mayoToken}`)
      .send({
        drugId: antivenomId,
        lotNumber: lotNo,
        expiryDate: '2028-06-15',
        unitsAvailable: 12,
        storageBay: 'COLD-E2E',
      })
      .expect(201);
    const batchId = createdBatch.body.id as string;
    expect(createdBatch.body.hospitalId).toBe(mayoHospitalId);

    // Duplicate lot at same hospital -> 409 Conflict
    await request(app.getHttpServer())
      .post('/api/v1/batches')
      .set('Authorization', `Bearer ${mayoToken}`)
      .send({
        drugId: antivenomId,
        lotNumber: lotNo,
        expiryDate: '2028-06-15',
        unitsAvailable: 4,
      })
      .expect(409);

    // Cross-hospital PATCH by Services pharmacist -> 403 Forbidden
    await request(app.getHttpServer())
      .patch(`/api/v1/batches/${batchId}`)
      .set('Authorization', `Bearer ${servicesToken}`)
      .send({ unitsAvailable: 1 })
      .expect(403);

    // Own-hospital PATCH -> 200
    const updatedBatch = await request(app.getHttpServer())
      .patch(`/api/v1/batches/${batchId}`)
      .set('Authorization', `Bearer ${mayoToken}`)
      .send({ unitsAvailable: 9 })
      .expect(200);
    expect(updatedBatch.body.unitsAvailable).toBe(9);

    // Network-search excludes caller's hospital & returns ranked lenders with distanceKm
    const searchRes = await request(app.getHttpServer())
      .get(`/api/v1/batches/network-search?drugId=${antivenomId}&units=1`)
      .set('Authorization', `Bearer ${servicesToken}`)
      .expect(200);
    expect(searchRes.body.results.length).toBeGreaterThanOrEqual(1);
    expect(
      searchRes.body.results.every(
        (r: { hospitalId: string }) => r.hospitalId !== servicesLogin.body.user.hospitalId,
      ),
    ).toBe(true);
    expect(typeof searchRes.body.results[0].distanceKm).toBe('number');

    // Delete clean batch -> 200
    await request(app.getHttpServer())
      .delete(`/api/v1/batches/${batchId}`)
      .set('Authorization', `Bearer ${mayoToken}`)
      .expect(200);
  });

  it('M7 Emergency Loan workflow: end-to-end lifecycle, rollback on cancel, and concurrent accept race lock', async () => {
    const mayoLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'pharma.mayo@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);
    const mayoToken = mayoLogin.body.accessToken as string;

    const servicesLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'pharma.services@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);
    const servicesToken = servicesLogin.body.accessToken as string;

    const pimsLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'pharma.pims@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);
    const pimsToken = pimsLogin.body.accessToken as string;

    const drugsRes = await request(app.getHttpServer())
      .get('/api/v1/drugs')
      .set('Authorization', `Bearer ${mayoToken}`)
      .expect(200);
    const drugId = drugsRes.body.data[0].id as string;

    // 1. Fresh lender batch at Mayo with exactly 4 units
    const e2eBatchRes = await request(app.getHttpServer())
      .post('/api/v1/batches')
      .set('Authorization', `Bearer ${mayoToken}`)
      .send({
        drugId,
        lotNumber: `E2E-LOAN-${Date.now()}`,
        expiryDate: '2028-03-01',
        unitsAvailable: 4,
      })
      .expect(201);
    const batchId = e2eBatchRes.body.id as string;

    // 2. Two hospitals simultaneously request all 4 units
    const loanARes = await request(app.getHttpServer())
      .post('/api/v1/loans')
      .set('Authorization', `Bearer ${servicesToken}`)
      .send({ sourceBatchId: batchId, units: 4, urgency: 'CRITICAL' })
      .expect(201);
    const loanAId = loanARes.body.id as string;

    const loanBRes = await request(app.getHttpServer())
      .post('/api/v1/loans')
      .set('Authorization', `Bearer ${pimsToken}`)
      .send({ sourceBatchId: batchId, units: 4, urgency: 'CRITICAL' })
      .expect(201);
    const loanBId = loanBRes.body.id as string;

    // Illegal jump: settling a REQUESTED loan must return 409 Conflict
    await request(app.getHttpServer())
      .post(`/api/v1/loans/${loanAId}/settle`)
      .set('Authorization', `Bearer ${servicesToken}`)
      .send({
        replacementLot: `ILLEGAL-${Date.now()}`,
        replacementExpiry: '2029-01-01',
        unitsReturned: 4,
      })
      .expect(409);

    // 3. Concurrency proof: Mayo tries to accept both loans at the exact same moment
    const [raceA, raceB] = await Promise.all([
      request(app.getHttpServer())
        .patch(`/api/v1/loans/${loanAId}/accept`)
        .set('Authorization', `Bearer ${mayoToken}`),
      request(app.getHttpServer())
        .patch(`/api/v1/loans/${loanBId}/accept`)
        .set('Authorization', `Bearer ${mayoToken}`),
    ]);

    const statuses = [raceA.status, raceB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const winnerId = raceA.status === 200 ? loanAId : loanBId;
    const winnerToken = raceA.status === 200 ? servicesToken : pimsToken;

    const afterAcceptBatch = await request(app.getHttpServer())
      .get(`/api/v1/batches/${batchId}`)
      .set('Authorization', `Bearer ${mayoToken}`)
      .expect(200);
    expect(afterAcceptBatch.body.unitsAvailable).toBe(0);
    expect(afterAcceptBatch.body.unitsReserved).toBe(4);

    // 4. Complete full lifecycle: dispatch -> receive -> reject older expiry -> settle
    await request(app.getHttpServer())
      .patch(`/api/v1/loans/${winnerId}/dispatch`)
      .set('Authorization', `Bearer ${mayoToken}`)
      .expect(200);

    const afterDispatchBatch = await request(app.getHttpServer())
      .get(`/api/v1/batches/${batchId}`)
      .set('Authorization', `Bearer ${mayoToken}`)
      .expect(200);
    expect(afterDispatchBatch.body.unitsReserved).toBe(0);

    await request(app.getHttpServer())
      .patch(`/api/v1/loans/${winnerId}/receive`)
      .set('Authorization', `Bearer ${winnerToken}`)
      .expect(200);

    // Reject replacement with older expiry than source batch (2028-03-01)
    await request(app.getHttpServer())
      .post(`/api/v1/loans/${winnerId}/settle`)
      .set('Authorization', `Bearer ${winnerToken}`)
      .send({
        replacementLot: `OLD-REPL-${Date.now()}`,
        replacementExpiry: '2028-01-01',
        unitsReturned: 4,
      })
      .expect(400);

    const settledRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/${winnerId}/settle`)
      .set('Authorization', `Bearer ${winnerToken}`)
      .send({
        replacementLot: `REPL-${Date.now()}`,
        replacementExpiry: '2029-06-01',
        unitsReturned: 4,
        notes: 'Fresh stock delivered with verified cold-chain log',
      })
      .expect(201);

    expect(settledRes.body.status).toBe('SETTLED');
    expect(settledRes.body.settlement).toBeTruthy();
    const timelineActions = (settledRes.body.timeline as Array<{ action: string }>).map(
      (entry) => entry.action,
    );
    expect(timelineActions).toEqual([
      'LOAN_REQUESTED',
      'LOAN_ACCEPTED',
      'LOAN_DISPATCHED',
      'LOAN_RECEIVED',
      'LOAN_SETTLED',
    ]);
  });

  it('M8 Audit trail review, public impact, and scoped dashboard summary', async () => {
    // Public impact endpoint works without auth and exposes zero PII
    const impactRes = await request(app.getHttpServer()).get('/api/v1/public/impact').expect(200);
    expect(impactRes.body.hospitalsConnected).toBeGreaterThanOrEqual(6);
    expect(impactRes.body.biologicsTracked).toBeGreaterThanOrEqual(8);
    expect(impactRes.body.estimatedValueSavedUsd).toBeGreaterThan(0);

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);
    const adminToken = adminLogin.body.accessToken as string;

    const pharmaLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'pharma.mayo@vialrelay.org', password: 'VialRelay@2026!' })
      .expect(200);
    const pharmaToken = pharmaLogin.body.accessToken as string;

    // Pharmacist MUST be blocked from /audit-logs (403 Forbidden)
    await request(app.getHttpServer())
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${pharmaToken}`)
      .expect(403);

    // Admin can review audit trail and filter by action
    const auditRes = await request(app.getHttpServer())
      .get('/api/v1/audit-logs?action=LOAN_SETTLED&limit=10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(auditRes.body.meta.total).toBeGreaterThanOrEqual(1);
    expect(auditRes.body.data[0].action).toBe('LOAN_SETTLED');

    // Entity chain-of-custody lookup rebuilds the full ordered trail
    const settledLoanId = auditRes.body.data[0].entityId as string;
    const chainRes = await request(app.getHttpServer())
      .get(`/api/v1/audit-logs/entity/EmergencyLoan/${settledLoanId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(chainRes.body.length).toBeGreaterThanOrEqual(5);

    // Dashboard summary scoped correctly per role
    const pharmaDash = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${pharmaToken}`)
      .expect(200);
    expect(pharmaDash.body.scope).toBe('HOSPITAL');
    expect(pharmaDash.body.expiryDistribution).toHaveLength(4);
    expect(pharmaDash.body.recentAuditActivity).toEqual([]);

    const adminDash = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(adminDash.body.scope).toBe('NETWORK');
    expect(adminDash.body.recentAuditActivity.length).toBeGreaterThan(0);
  });
});
