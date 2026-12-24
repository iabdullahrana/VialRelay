import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import type { DataSource, EntityManager, Repository } from 'typeorm';
import type { AuditWriterService } from '../audit/audit-writer.service.js';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator.js';
import type { BiologicBatch } from '../database/entities/biologic-batch.entity.js';
import type { Hospital } from '../database/entities/hospital.entity.js';
import { UserRole } from '../database/enums/domain.enums.js';
import { BatchesService } from './batches.service.js';

function createMockDataSource(manager: Partial<EntityManager>): DataSource {
  return {
    transaction: vi.fn(async (cb: (m: EntityManager) => Promise<unknown>) =>
      cb(manager as EntityManager),
    ),
  } as unknown as DataSource;
}

describe('BatchesService (Module M6 + M8 Audit)', () => {
  const mayoPharma: AuthenticatedUser = {
    id: 'user-mayo',
    email: 'pharma.mayo@vialrelay.org',
    fullName: 'Salman Tariq',
    role: UserRole.PHARMACIST,
    hospitalId: 'hosp-mayo',
    isActive: true,
  };

  const noopAuditWriter = { record: vi.fn() } as unknown as AuditWriterService;

  it('rejects cross-hospital batch updates by a pharmacist (403 Forbidden)', async () => {
    const dataSource = createMockDataSource({
      findOne: vi.fn().mockResolvedValue({
        id: 'batch-1',
        hospitalId: 'hosp-services',
        drugId: 'drug-1',
        lotNumber: 'VR-101',
        expiryDate: '2027-06-01',
        unitsAvailable: 5,
        unitsReserved: 0,
      }),
    });
    const service = new BatchesService(
      dataSource,
      {} as Repository<BiologicBatch>,
      {} as Repository<Hospital>,
      noopAuditWriter,
    );

    await expect(service.update('batch-1', { unitsAvailable: 99 }, mayoPharma)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects deleting a batch with reserved units (409 Conflict)', async () => {
    const removeMock = vi.fn();
    const dataSource = createMockDataSource({
      findOne: vi.fn().mockResolvedValue({
        id: 'batch-reserved',
        hospitalId: 'hosp-mayo',
        unitsReserved: 4,
      }),
      count: vi.fn().mockResolvedValue(0),
      remove: removeMock,
    });
    const service = new BatchesService(
      dataSource,
      {} as Repository<BiologicBatch>,
      {} as Repository<Hospital>,
      noopAuditWriter,
    );

    await expect(service.remove('batch-reserved', mayoPharma)).rejects.toThrow(ConflictException);
    expect(removeMock).not.toHaveBeenCalled();
  });

  it('rejects creating a batch with a past expiry date (400 Bad Request)', async () => {
    const service = new BatchesService(
      createMockDataSource({}),
      {} as Repository<BiologicBatch>,
      {} as Repository<Hospital>,
      noopAuditWriter,
    );

    await expect(
      service.create(
        {
          drugId: 'drug-1',
          lotNumber: 'VR-PAST',
          expiryDate: '2020-01-01',
          unitsAvailable: 10,
        },
        mayoPharma,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('ranks network-search lenders by distance ascending, then soonest expiry first', async () => {
    const nearLate = {
      id: 'b-near-late',
      drugId: 'drug-1',
      hospitalId: 'hosp-services',
      lotNumber: 'LOT-A',
      expiryDate: '2027-08-01',
      unitsAvailable: 10,
      unitsReserved: 0,
      hospital: { id: 'hosp-services', lat: 31.5398, lng: 74.3361, isActive: true },
    };
    const nearSoon = {
      id: 'b-near-soon',
      drugId: 'drug-1',
      hospitalId: 'hosp-services',
      lotNumber: 'LOT-B',
      expiryDate: '2027-02-01',
      unitsAvailable: 6,
      unitsReserved: 0,
      hospital: { id: 'hosp-services', lat: 31.5398, lng: 74.3361, isActive: true },
    };
    const farSoon = {
      id: 'b-far-soon',
      drugId: 'drug-1',
      hospitalId: 'hosp-pims',
      lotNumber: 'LOT-C',
      expiryDate: '2027-01-10',
      unitsAvailable: 8,
      unitsReserved: 0,
      hospital: { id: 'hosp-pims', lat: 33.7026, lng: 73.0551, isActive: true },
    };

    const qb = {
      innerJoinAndSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValue([farSoon, nearLate, nearSoon]),
    };

    const batchRepo = {
      createQueryBuilder: vi.fn().mockReturnValue(qb),
    } as unknown as Repository<BiologicBatch>;
    const hospitalRepo = {
      findOne: vi.fn().mockResolvedValue({ id: 'hosp-mayo', lat: 31.5714, lng: 74.3168 }),
    } as unknown as Repository<Hospital>;

    const service = new BatchesService(
      createMockDataSource({}),
      batchRepo,
      hospitalRepo,
      noopAuditWriter,
    );

    const { results } = await service.networkSearch({ drugId: 'drug-1', units: 2 }, mayoPharma);
    expect(results.map((r) => r.id)).toEqual(['b-near-soon', 'b-near-late', 'b-far-soon']);
    expect(results[0].distanceKm).toBeLessThan(results[2].distanceKm!);
  });
});
