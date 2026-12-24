import { getMetadataArgsStorage } from 'typeorm';
import { buildDataSourceOptions } from './data-source.options.js';
import { VIALRELAY_ENTITIES } from './entities/index.js';
import { LoanStatus } from './enums/domain.enums.js';
import {
  BATCH_SEEDS,
  DRUG_SEEDS,
  HOSPITAL_SEEDS,
  LOAN_SEEDS,
  USER_SEEDS,
} from './seeds/seed-data.js';

describe('VialRelay Data Model & Seed Invariants (Module M2)', () => {
  it('registers all 7 domain entities with synchronize strictly disabled', () => {
    const options = buildDataSourceOptions(
      'postgresql://vialrelay:secret@localhost:5433/vialrelay_db',
    );
    expect(options.type).toBe('postgres');
    expect(options.synchronize).toBe(false);
    expect(VIALRELAY_ENTITIES).toHaveLength(7);

    const storage = getMetadataArgsStorage();
    const registeredTableNames = VIALRELAY_ENTITIES.map(
      (entityCls) => storage.tables.find((t) => t.target === entityCls)?.name,
    );

    expect(registeredTableNames).toEqual([
      'hospitals',
      'users',
      'drugs',
      'biologic_batches',
      'emergency_loans',
      'loan_settlements',
      'audit_logs',
    ]);
  });

  it('defines database-level CHECK and UNIQUE constraints on core entities', () => {
    const storage = getMetadataArgsStorage();
    const checkNames = storage.checks.map((c) => c.name);
    const uniqueNames = storage.uniques.map((u) => u.name);

    expect(checkNames).toEqual(
      expect.arrayContaining([
        'CHK_users_role_hospital',
        'CHK_batches_non_negative_stock',
        'CHK_loans_distinct_hospitals',
        'CHK_loans_positive_units',
        'CHK_settlements_positive_units',
      ]),
    );

    expect(uniqueNames).toEqual(
      expect.arrayContaining([
        'UQ_hospitals_license_no',
        'UQ_users_email',
        'UQ_drugs_code',
        'UQ_batches_drug_lot_hospital',
        'UQ_loans_ref_code',
        'UQ_settlements_loan_id',
      ]),
    );
  });

  it('validates seed dataset cardinality and domain business rules', () => {
    expect(HOSPITAL_SEEDS).toHaveLength(6);
    expect(USER_SEEDS).toHaveLength(7);
    expect(DRUG_SEEDS).toHaveLength(8);
    expect(BATCH_SEEDS).toHaveLength(40);
    expect(LOAN_SEEDS).toHaveLength(12);

    for (const batch of BATCH_SEEDS) {
      expect(batch.expiresInDays).toBeGreaterThanOrEqual(7);
      expect(batch.expiresInDays).toBeLessThanOrEqual(400);
      expect(batch.unitsAvailable).toBeGreaterThanOrEqual(0);
      expect(batch.unitsReserved).toBeGreaterThanOrEqual(0);
    }

    const statuses = new Set(LOAN_SEEDS.map((l) => l.status));
    expect(statuses.has(LoanStatus.REQUESTED)).toBe(true);
    expect(statuses.has(LoanStatus.ACCEPTED)).toBe(true);
    expect(statuses.has(LoanStatus.IN_TRANSIT)).toBe(true);
    expect(statuses.has(LoanStatus.OUTSTANDING)).toBe(true);
    expect(statuses.has(LoanStatus.SETTLED)).toBe(true);
    expect(statuses.has(LoanStatus.REJECTED)).toBe(true);
    expect(statuses.has(LoanStatus.CANCELLED)).toBe(true);

    for (const loan of LOAN_SEEDS) {
      expect(loan.borrowerKey).not.toBe(loan.lenderKey);
      expect(loan.units).toBeGreaterThan(0);
    }
  });
});
