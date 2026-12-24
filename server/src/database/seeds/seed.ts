import 'dotenv/config';
import 'reflect-metadata';
import bcrypt from 'bcrypt';
import { type DataSource, type EntityManager } from 'typeorm';
import { AppDataSource } from '../data-source.js';
import {
  AuditLog,
  BiologicBatch,
  Drug,
  EmergencyLoan,
  Hospital,
  LoanSettlement,
  User,
} from '../entities/index.js';
import { LoanStatus } from '../enums/domain.enums.js';
import {
  BATCH_SEEDS,
  DEMO_DEFAULT_PASSWORD,
  DRUG_SEEDS,
  HOSPITAL_SEEDS,
  LOAN_SEEDS,
  USER_SEEDS,
} from './seed-data.js';

const BCRYPT_ROUNDS = 12;

function addDays(base: Date, days: number): Date {
  const result = new Date(base);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function ensureAuditEntry(
  manager: EntityManager,
  entry: {
    actorId: string | null;
    actorRole: string;
    actorHospitalId: string | null;
    action: string;
    entityType: string;
    entityId: string;
    metadata: Record<string, unknown>;
  },
): Promise<void> {
  const existing = await manager.findOne(AuditLog, {
    where: {
      entityType: entry.entityType,
      entityId: entry.entityId,
      action: entry.action,
    },
  });

  if (!existing) {
    await manager.save(
      manager.create(AuditLog, {
        ...entry,
        ip: '127.0.0.1',
      }),
    );
  }
}

export interface SeedSummary {
  hospitals: number;
  users: number;
  drugs: number;
  batches: number;
  loans: number;
  settlements: number;
  auditLogs: number;
}

export async function seedDatabase(dataSource: DataSource): Promise<SeedSummary> {
  const now = new Date();
  const passwordHash = await bcrypt.hash(DEMO_DEFAULT_PASSWORD, BCRYPT_ROUNDS);

  return dataSource.transaction(async (manager) => {
    const hospitalByKey = new Map<string, Hospital>();
    for (const hSeed of HOSPITAL_SEEDS) {
      let hospital = await manager.findOne(Hospital, {
        where: { licenseNo: hSeed.licenseNo },
      });
      if (!hospital) {
        hospital = manager.create(Hospital, {
          name: hSeed.name,
          licenseNo: hSeed.licenseNo,
          city: hSeed.city,
          address: hSeed.address,
          lat: hSeed.lat,
          lng: hSeed.lng,
          phone: hSeed.phone,
          isActive: true,
        });
      } else {
        hospital.name = hSeed.name;
        hospital.city = hSeed.city;
        hospital.address = hSeed.address;
        hospital.lat = hSeed.lat;
        hospital.lng = hSeed.lng;
        hospital.phone = hSeed.phone;
      }
      hospital = await manager.save(Hospital, hospital);
      hospitalByKey.set(hSeed.key, hospital);
    }

    const userByKey = new Map<string, User>();
    for (const uSeed of USER_SEEDS) {
      const hospital = uSeed.hospitalKey ? hospitalByKey.get(uSeed.hospitalKey) : null;
      let user = await manager.findOne(User, { where: { email: uSeed.email } });
      if (!user) {
        user = manager.create(User, {
          fullName: uSeed.fullName,
          email: uSeed.email,
          passwordHash,
          role: uSeed.role,
          hospitalId: hospital?.id ?? null,
          isActive: true,
        });
      } else {
        user.fullName = uSeed.fullName;
        user.role = uSeed.role;
        user.hospitalId = hospital?.id ?? null;
      }
      user = await manager.save(User, user);
      userByKey.set(uSeed.key, user);
    }

    const drugByCode = new Map<string, Drug>();
    for (const dSeed of DRUG_SEEDS) {
      let drug = await manager.findOne(Drug, { where: { code: dSeed.code } });
      if (!drug) {
        drug = manager.create(Drug, {
          code: dSeed.code,
          genericName: dSeed.genericName,
          category: dSeed.category,
          storageTemp: dSeed.storageTemp,
          unitLabel: dSeed.unitLabel,
          description: dSeed.description,
          isActive: true,
        });
      } else {
        drug.genericName = dSeed.genericName;
        drug.category = dSeed.category;
        drug.storageTemp = dSeed.storageTemp;
        drug.unitLabel = dSeed.unitLabel;
        drug.description = dSeed.description;
      }
      drug = await manager.save(Drug, drug);
      drugByCode.set(dSeed.code, drug);
    }

    const savedBatches: BiologicBatch[] = [];
    for (const bSeed of BATCH_SEEDS) {
      const hospital = hospitalByKey.get(bSeed.hospitalKey)!;
      const drug = drugByCode.get(bSeed.drugCode)!;
      const expiryDate = toIsoDate(addDays(now, bSeed.expiresInDays));

      let batch = await manager.findOne(BiologicBatch, {
        where: {
          drugId: drug.id,
          lotNumber: bSeed.lotNumber,
          hospitalId: hospital.id,
        },
      });

      if (!batch) {
        batch = manager.create(BiologicBatch, {
          drugId: drug.id,
          hospitalId: hospital.id,
          lotNumber: bSeed.lotNumber,
          expiryDate,
          unitsAvailable: bSeed.unitsAvailable,
          unitsReserved: bSeed.unitsReserved,
          storageBay: bSeed.storageBay,
        });
      } else {
        batch.expiryDate = expiryDate;
        batch.storageBay = bSeed.storageBay;
      }
      batch = await manager.save(BiologicBatch, batch);
      savedBatches.push(batch);
    }

    for (const lSeed of LOAN_SEEDS) {
      const borrower = hospitalByKey.get(lSeed.borrowerKey)!;
      const lender = hospitalByKey.get(lSeed.lenderKey)!;
      const sourceBatch = savedBatches[lSeed.batchIndex];
      const requester = userByKey.get(lSeed.requesterUserKey)!;
      const approver = lSeed.approverUserKey ? userByKey.get(lSeed.approverUserKey)! : null;

      const requestedAt = addDays(now, -4);
      const acceptedAt = [
        LoanStatus.ACCEPTED,
        LoanStatus.IN_TRANSIT,
        LoanStatus.OUTSTANDING,
        LoanStatus.SETTLED,
      ].includes(lSeed.status)
        ? addDays(now, -3)
        : null;
      const dispatchedAt = [
        LoanStatus.IN_TRANSIT,
        LoanStatus.OUTSTANDING,
        LoanStatus.SETTLED,
      ].includes(lSeed.status)
        ? addDays(now, -2)
        : null;
      const receivedAt = [LoanStatus.OUTSTANDING, LoanStatus.SETTLED].includes(lSeed.status)
        ? addDays(now, -2)
        : null;
      const settledAt = lSeed.status === LoanStatus.SETTLED ? addDays(now, -1) : null;
      const rejectedAt = lSeed.status === LoanStatus.REJECTED ? addDays(now, -3) : null;
      const cancelledAt = lSeed.status === LoanStatus.CANCELLED ? addDays(now, -3) : null;

      let loan = await manager.findOne(EmergencyLoan, {
        where: { refCode: lSeed.refCode },
      });

      if (!loan) {
        loan = manager.create(EmergencyLoan, {
          refCode: lSeed.refCode,
          borrowerHospitalId: borrower.id,
          lenderHospitalId: lender.id,
          sourceBatchId: sourceBatch.id,
          requestedById: requester.id,
          approvedById: approver?.id ?? null,
          units: lSeed.units,
          status: lSeed.status,
          urgency: lSeed.urgency,
          clinicalNote: lSeed.clinicalNote,
          rejectionReason: lSeed.rejectionReason ?? null,
          dueDate: addDays(now, lSeed.dueInDays),
          requestedAt,
          acceptedAt,
          dispatchedAt,
          receivedAt,
          settledAt,
          rejectedAt,
          cancelledAt,
        });
        loan = await manager.save(EmergencyLoan, loan);
      }

      await ensureAuditEntry(manager, {
        actorId: requester.id,
        actorRole: requester.role,
        actorHospitalId: borrower.id,
        action: 'LOAN_REQUESTED',
        entityType: 'EmergencyLoan',
        entityId: loan.id,
        metadata: {
          refCode: loan.refCode,
          units: loan.units,
          urgency: loan.urgency,
          sourceLot: sourceBatch.lotNumber,
        },
      });

      if (acceptedAt && approver) {
        await ensureAuditEntry(manager, {
          actorId: approver.id,
          actorRole: approver.role,
          actorHospitalId: lender.id,
          action: 'LOAN_ACCEPTED',
          entityType: 'EmergencyLoan',
          entityId: loan.id,
          metadata: { refCode: loan.refCode, reservedUnits: loan.units },
        });
      }

      if (dispatchedAt && approver) {
        await ensureAuditEntry(manager, {
          actorId: approver.id,
          actorRole: approver.role,
          actorHospitalId: lender.id,
          action: 'LOAN_DISPATCHED',
          entityType: 'EmergencyLoan',
          entityId: loan.id,
          metadata: { refCode: loan.refCode, lotNumber: sourceBatch.lotNumber },
        });
      }

      if (receivedAt) {
        await ensureAuditEntry(manager, {
          actorId: requester.id,
          actorRole: requester.role,
          actorHospitalId: borrower.id,
          action: 'LOAN_RECEIVED',
          entityType: 'EmergencyLoan',
          entityId: loan.id,
          metadata: { refCode: loan.refCode, status: LoanStatus.OUTSTANDING },
        });
      }

      if (lSeed.status === LoanStatus.REJECTED && approver) {
        await ensureAuditEntry(manager, {
          actorId: approver.id,
          actorRole: approver.role,
          actorHospitalId: lender.id,
          action: 'LOAN_REJECTED',
          entityType: 'EmergencyLoan',
          entityId: loan.id,
          metadata: { refCode: loan.refCode, reason: lSeed.rejectionReason ?? null },
        });
      }

      if (lSeed.status === LoanStatus.CANCELLED) {
        await ensureAuditEntry(manager, {
          actorId: requester.id,
          actorRole: requester.role,
          actorHospitalId: borrower.id,
          action: 'LOAN_CANCELLED',
          entityType: 'EmergencyLoan',
          entityId: loan.id,
          metadata: { refCode: loan.refCode },
        });
      }

      if (lSeed.status === LoanStatus.SETTLED && lSeed.settlement && approver) {
        const replacementExpiry = toIsoDate(
          addDays(now, lSeed.settlement.replacementExpiresInDays),
        );

        let replacementBatch = await manager.findOne(BiologicBatch, {
          where: {
            drugId: sourceBatch.drugId,
            lotNumber: lSeed.settlement.replacementLot,
            hospitalId: lender.id,
          },
        });

        if (!replacementBatch) {
          replacementBatch = await manager.save(
            BiologicBatch,
            manager.create(BiologicBatch, {
              drugId: sourceBatch.drugId,
              hospitalId: lender.id,
              lotNumber: lSeed.settlement.replacementLot,
              expiryDate: replacementExpiry,
              unitsAvailable: lSeed.units,
              unitsReserved: 0,
              storageBay: 'COLD-REPL-1',
            }),
          );
        }

        const existingSettlement = await manager.findOne(LoanSettlement, {
          where: { loanId: loan.id },
        });

        if (!existingSettlement) {
          await manager.save(
            LoanSettlement,
            manager.create(LoanSettlement, {
              loanId: loan.id,
              replacementBatchId: replacementBatch.id,
              replacementLot: lSeed.settlement.replacementLot,
              replacementExpiry,
              unitsReturned: lSeed.units,
              submittedById: requester.id,
              receivedById: approver.id,
              notes: lSeed.settlement.notes,
              settledAt: settledAt ?? now,
            }),
          );
        }

        await ensureAuditEntry(manager, {
          actorId: approver.id,
          actorRole: approver.role,
          actorHospitalId: lender.id,
          action: 'LOAN_SETTLED',
          entityType: 'EmergencyLoan',
          entityId: loan.id,
          metadata: {
            refCode: loan.refCode,
            replacementLot: lSeed.settlement.replacementLot,
            unitsReturned: lSeed.units,
          },
        });
      }
    }

    return {
      hospitals: await manager.count(Hospital),
      users: await manager.count(User),
      drugs: await manager.count(Drug),
      batches: await manager.count(BiologicBatch),
      loans: await manager.count(EmergencyLoan),
      settlements: await manager.count(LoanSettlement),
      auditLogs: await manager.count(AuditLog),
    };
  });
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  try {
    const summary = await seedDatabase(AppDataSource);
    console.info('[VialRelay Seed] Database seeded idempotently:', summary);
  } finally {
    await AppDataSource.destroy();
  }
}

const isDirectExecution =
  process.argv[1] !== undefined &&
  (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js'));

if (isDirectExecution) {
  await main();
}
