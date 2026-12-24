import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuditWriterService } from '../audit/audit-writer.service.js';
import { isIsoDateInPast } from '../batches/utils/batch-metrics.js';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator.js';
import type { PaginatedResponse } from '../common/dto/pagination-query.dto.js';
import { AuditLog } from '../database/entities/audit-log.entity.js';
import { BiologicBatch } from '../database/entities/biologic-batch.entity.js';
import { EmergencyLoan } from '../database/entities/emergency-loan.entity.js';
import { Hospital } from '../database/entities/hospital.entity.js';
import { LoanSettlement } from '../database/entities/loan-settlement.entity.js';
import { LoanStatus, LoanUrgency, UserRole } from '../database/enums/domain.enums.js';
import type { CreateLoanDto, QueryLoansDto, RejectLoanDto, SettleLoanDto } from './dto/loan.dto.js';
import {
  assertValidTransition,
  computeDisplayStatus,
  validateSettlementTerms,
} from './loan-state-machine.js';

export interface EnrichedLoan {
  id: string;
  refCode: string;
  borrowerHospitalId: string;
  lenderHospitalId: string;
  sourceBatchId: string;
  requestedById: string;
  approvedById: string | null;
  units: number;
  status: LoanStatus;
  displayStatus: LoanStatus | 'OVERDUE';
  isOverdue: boolean;
  urgency: LoanUrgency;
  clinicalNote: string | null;
  rejectionReason: string | null;
  dueDate: Date;
  requestedAt: Date;
  acceptedAt: Date | null;
  dispatchedAt: Date | null;
  receivedAt: Date | null;
  settledAt: Date | null;
  cancelledAt: Date | null;
  rejectedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  borrowerHospital?: Hospital;
  lenderHospital?: Hospital;
  sourceBatch?: BiologicBatch;
  settlement?: LoanSettlement | null;
}

export interface LoanDetailResponse extends EnrichedLoan {
  timeline: AuditLog[];
}

@Injectable()
export class LoansService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(EmergencyLoan)
    private readonly loanRepository: Repository<EmergencyLoan>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    private readonly auditWriter: AuditWriterService,
  ) {}

  private generateRefCode(): string {
    const year = new Date().getUTCFullYear();
    const suffix = randomBytes(3).toString('hex').toUpperCase();
    return `VR-${year}-${suffix}`;
  }

  private toEnriched(loan: EmergencyLoan, now: Date = new Date()): EnrichedLoan {
    const { isOverdue, displayStatus } = computeDisplayStatus(loan.status, loan.dueDate, now);
    return {
      id: loan.id,
      refCode: loan.refCode,
      borrowerHospitalId: loan.borrowerHospitalId,
      lenderHospitalId: loan.lenderHospitalId,
      sourceBatchId: loan.sourceBatchId,
      requestedById: loan.requestedById,
      approvedById: loan.approvedById,
      units: loan.units,
      status: loan.status,
      displayStatus,
      isOverdue,
      urgency: loan.urgency,
      clinicalNote: loan.clinicalNote,
      rejectionReason: loan.rejectionReason,
      dueDate: loan.dueDate,
      requestedAt: loan.requestedAt,
      acceptedAt: loan.acceptedAt,
      dispatchedAt: loan.dispatchedAt,
      receivedAt: loan.receivedAt,
      settledAt: loan.settledAt,
      cancelledAt: loan.cancelledAt,
      rejectedAt: loan.rejectedAt,
      createdAt: loan.createdAt,
      updatedAt: loan.updatedAt,
      borrowerHospital: loan.borrowerHospital,
      lenderHospital: loan.lenderHospital,
      sourceBatch: loan.sourceBatch,
      settlement: loan.settlement,
    };
  }

  private assertLoanParty(
    user: AuthenticatedUser,
    loan: EmergencyLoan,
    role: 'borrower' | 'lender' | 'either',
  ): void {
    if (user.role === UserRole.NETWORK_ADMIN) {
      return;
    }
    if (!user.hospitalId) {
      throw new ForbiddenException('Hospital assignment required');
    }
    const isBorrower = loan.borrowerHospitalId === user.hospitalId;
    const isLender = loan.lenderHospitalId === user.hospitalId;

    if (role === 'borrower' && !isBorrower) {
      throw new ForbiddenException('Only the borrowing hospital can perform this action');
    }
    if (role === 'lender' && !isLender) {
      throw new ForbiddenException('Only the lending hospital can perform this action');
    }
    if (role === 'either' && !isBorrower && !isLender) {
      throw new ForbiddenException('Not authorized to view this emergency loan');
    }
  }

  async findAll(
    query: QueryLoansDto,
    user: AuthenticatedUser,
  ): Promise<PaginatedResponse<EnrichedLoan>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.loanRepository
      .createQueryBuilder('loan')
      .leftJoinAndSelect('loan.borrowerHospital', 'borrowerHospital')
      .leftJoinAndSelect('loan.lenderHospital', 'lenderHospital')
      .leftJoinAndSelect('loan.sourceBatch', 'sourceBatch')
      .leftJoinAndSelect('sourceBatch.drug', 'drug')
      .leftJoinAndSelect('loan.settlement', 'settlement');

    if (user.role === UserRole.PHARMACIST) {
      if (!user.hospitalId) {
        throw new ForbiddenException('Hospital assignment required');
      }
      if (query.direction === 'incoming') {
        qb.andWhere('loan.lenderHospitalId = :myHospitalId', { myHospitalId: user.hospitalId });
      } else if (query.direction === 'outgoing') {
        qb.andWhere('loan.borrowerHospitalId = :myHospitalId', { myHospitalId: user.hospitalId });
      } else {
        qb.andWhere(
          '(loan.borrowerHospitalId = :myHospitalId OR loan.lenderHospitalId = :myHospitalId)',
          { myHospitalId: user.hospitalId },
        );
      }
    } else if (query.hospitalId) {
      if (query.direction === 'incoming') {
        qb.andWhere('loan.lenderHospitalId = :hid', { hid: query.hospitalId });
      } else if (query.direction === 'outgoing') {
        qb.andWhere('loan.borrowerHospitalId = :hid', { hid: query.hospitalId });
      } else {
        qb.andWhere('(loan.borrowerHospitalId = :hid OR loan.lenderHospitalId = :hid)', {
          hid: query.hospitalId,
        });
      }
    }

    if (query.status) {
      qb.andWhere('loan.status = :status', { status: query.status });
    }

    qb.orderBy('loan.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [rows, total] = await qb.getManyAndCount();
    const now = new Date();
    return {
      data: rows.map((row) => this.toEnriched(row, now)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOne(id: string, user: AuthenticatedUser): Promise<LoanDetailResponse> {
    const loan = await this.loanRepository.findOne({
      where: { id },
      relations: {
        borrowerHospital: true,
        lenderHospital: true,
        sourceBatch: { drug: true },
        settlement: true,
      },
    });
    if (!loan) {
      throw new NotFoundException(`Emergency loan ${id} not found`);
    }
    this.assertLoanParty(user, loan, 'either');

    const timeline = await this.auditLogRepository.find({
      where: { entityType: 'EmergencyLoan', entityId: loan.id },
      order: { createdAt: 'ASC' },
    });

    return {
      ...this.toEnriched(loan),
      timeline,
    };
  }

  async create(
    dto: CreateLoanDto,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<LoanDetailResponse> {
    const borrowerHospitalId =
      user.role === UserRole.PHARMACIST ? user.hospitalId : dto.borrowerHospitalId;
    if (!borrowerHospitalId) {
      throw new BadRequestException('borrowerHospitalId is required');
    }

    const loanId = await this.dataSource.transaction(async (manager) => {
      const batch = await manager.findOne(BiologicBatch, {
        where: { id: dto.sourceBatchId },
      });
      if (!batch) {
        throw new NotFoundException(`Source batch ${dto.sourceBatchId} not found`);
      }

      if (batch.hospitalId === borrowerHospitalId) {
        throw new BadRequestException('Cannot request an emergency loan from your own hospital');
      }

      if (isIsoDateInPast(batch.expiryDate)) {
        throw new ConflictException('Cannot request an expired biologic batch');
      }

      if (batch.unitsAvailable < dto.units) {
        throw new ConflictException(
          `Insufficient stock: requested ${dto.units} unit(s), only ${batch.unitsAvailable} available`,
        );
      }

      const dueDate = new Date();
      dueDate.setUTCDate(dueDate.getUTCDate() + (dto.dueInDays ?? 14));

      const loan = manager.create(EmergencyLoan, {
        refCode: this.generateRefCode(),
        borrowerHospitalId,
        lenderHospitalId: batch.hospitalId,
        sourceBatchId: batch.id,
        requestedById: user.id,
        approvedById: null,
        units: dto.units,
        status: LoanStatus.REQUESTED,
        urgency: dto.urgency ?? LoanUrgency.HIGH,
        clinicalNote: dto.clinicalNote?.trim() ?? null,
        rejectionReason: null,
        dueDate,
        requestedAt: new Date(),
      });
      const saved = await manager.save(EmergencyLoan, loan);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'LOAN_REQUESTED',
        entityType: 'EmergencyLoan',
        entityId: saved.id,
        metadata: {
          refCode: saved.refCode,
          units: saved.units,
          urgency: saved.urgency,
          sourceBatchId: batch.id,
          sourceLot: batch.lotNumber,
          lenderHospitalId: batch.hospitalId,
          borrowerHospitalId,
        },
        ip,
      });

      return saved.id;
    });

    return this.findOne(loanId, user);
  }

  async accept(
    id: string,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<LoanDetailResponse> {
    await this.dataSource.transaction(async (manager) => {
      const loan = await manager.findOne(EmergencyLoan, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!loan) {
        throw new NotFoundException(`Emergency loan ${id} not found`);
      }
      this.assertLoanParty(user, loan, 'lender');
      assertValidTransition(loan.status, 'accept');

      // Pessimistic row lock on the batch row prevents concurrent double-allocation.
      const batch = await manager.findOne(BiologicBatch, {
        where: { id: loan.sourceBatchId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!batch) {
        throw new NotFoundException('Source biologic batch not found');
      }

      if (isIsoDateInPast(batch.expiryDate)) {
        throw new ConflictException('Cannot accept loan: source batch has expired');
      }
      if (batch.unitsAvailable < loan.units) {
        throw new ConflictException(
          `Insufficient stock to fulfill loan: need ${loan.units}, only ${batch.unitsAvailable} available`,
        );
      }

      const previousAvailable = batch.unitsAvailable;
      batch.unitsAvailable -= loan.units;
      batch.unitsReserved += loan.units;
      await manager.save(BiologicBatch, batch);

      loan.status = LoanStatus.ACCEPTED;
      loan.acceptedAt = new Date();
      loan.approvedById = user.id;
      await manager.save(EmergencyLoan, loan);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'LOAN_ACCEPTED',
        entityType: 'EmergencyLoan',
        entityId: loan.id,
        metadata: {
          refCode: loan.refCode,
          unitsReserved: loan.units,
          batchAvailableBefore: previousAvailable,
          batchAvailableAfter: batch.unitsAvailable,
        },
        ip,
      });
    });

    return this.findOne(id, user);
  }

  async reject(
    id: string,
    dto: RejectLoanDto,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<LoanDetailResponse> {
    await this.dataSource.transaction(async (manager) => {
      const loan = await manager.findOne(EmergencyLoan, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!loan) {
        throw new NotFoundException(`Emergency loan ${id} not found`);
      }
      this.assertLoanParty(user, loan, 'lender');
      assertValidTransition(loan.status, 'reject');

      loan.status = LoanStatus.REJECTED;
      loan.rejectedAt = new Date();
      loan.rejectionReason = dto.reason.trim();
      loan.approvedById = user.id;
      await manager.save(EmergencyLoan, loan);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'LOAN_REJECTED',
        entityType: 'EmergencyLoan',
        entityId: loan.id,
        metadata: {
          refCode: loan.refCode,
          reason: loan.rejectionReason,
        },
        ip,
      });
    });

    return this.findOne(id, user);
  }

  async dispatch(
    id: string,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<LoanDetailResponse> {
    await this.dataSource.transaction(async (manager) => {
      const loan = await manager.findOne(EmergencyLoan, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!loan) {
        throw new NotFoundException(`Emergency loan ${id} not found`);
      }
      this.assertLoanParty(user, loan, 'lender');
      assertValidTransition(loan.status, 'dispatch');

      const batch = await manager.findOne(BiologicBatch, {
        where: { id: loan.sourceBatchId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!batch) {
        throw new NotFoundException('Source biologic batch not found');
      }
      if (batch.unitsReserved < loan.units) {
        throw new ConflictException('Reserved stock mismatch; cannot dispatch');
      }

      batch.unitsReserved -= loan.units;
      await manager.save(BiologicBatch, batch);

      loan.status = LoanStatus.IN_TRANSIT;
      loan.dispatchedAt = new Date();
      await manager.save(EmergencyLoan, loan);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'LOAN_DISPATCHED',
        entityType: 'EmergencyLoan',
        entityId: loan.id,
        metadata: {
          refCode: loan.refCode,
          unitsDispatched: loan.units,
          sourceLot: batch.lotNumber,
        },
        ip,
      });
    });

    return this.findOne(id, user);
  }

  async receive(
    id: string,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<LoanDetailResponse> {
    await this.dataSource.transaction(async (manager) => {
      const loan = await manager.findOne(EmergencyLoan, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!loan) {
        throw new NotFoundException(`Emergency loan ${id} not found`);
      }
      this.assertLoanParty(user, loan, 'borrower');
      assertValidTransition(loan.status, 'receive');

      loan.status = LoanStatus.OUTSTANDING;
      loan.receivedAt = new Date();
      await manager.save(EmergencyLoan, loan);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'LOAN_RECEIVED',
        entityType: 'EmergencyLoan',
        entityId: loan.id,
        metadata: {
          refCode: loan.refCode,
          status: LoanStatus.OUTSTANDING,
        },
        ip,
      });
    });

    return this.findOne(id, user);
  }

  async cancel(
    id: string,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<LoanDetailResponse> {
    await this.dataSource.transaction(async (manager) => {
      const loan = await manager.findOne(EmergencyLoan, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!loan) {
        throw new NotFoundException(`Emergency loan ${id} not found`);
      }
      this.assertLoanParty(user, loan, 'borrower');
      assertValidTransition(loan.status, 'cancel');

      let releasedUnits = 0;
      if (loan.status === LoanStatus.ACCEPTED) {
        const batch = await manager.findOne(BiologicBatch, {
          where: { id: loan.sourceBatchId },
          lock: { mode: 'pessimistic_write' },
        });
        if (batch && batch.unitsReserved >= loan.units) {
          batch.unitsReserved -= loan.units;
          batch.unitsAvailable += loan.units;
          releasedUnits = loan.units;
          await manager.save(BiologicBatch, batch);
        }
      }

      loan.status = LoanStatus.CANCELLED;
      loan.cancelledAt = new Date();
      await manager.save(EmergencyLoan, loan);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'LOAN_CANCELLED',
        entityType: 'EmergencyLoan',
        entityId: loan.id,
        metadata: {
          refCode: loan.refCode,
          releasedUnits,
        },
        ip,
      });
    });

    return this.findOne(id, user);
  }

  async settle(
    id: string,
    dto: SettleLoanDto,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<LoanDetailResponse> {
    await this.dataSource.transaction(async (manager) => {
      const loan = await manager.findOne(EmergencyLoan, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!loan) {
        throw new NotFoundException(`Emergency loan ${id} not found`);
      }
      this.assertLoanParty(user, loan, 'either');
      assertValidTransition(loan.status, 'settle');

      const sourceBatch = await manager.findOne(BiologicBatch, {
        where: { id: loan.sourceBatchId },
      });
      if (!sourceBatch) {
        throw new NotFoundException('Source biologic batch not found');
      }

      const validation = validateSettlementTerms({
        borrowedUnits: loan.units,
        sourceExpiryDate: sourceBatch.expiryDate,
        unitsReturned: dto.unitsReturned,
        replacementExpiry: dto.replacementExpiry,
      });
      if (!validation.valid) {
        throw new BadRequestException(validation.reason);
      }

      const replacementLot = dto.replacementLot.trim().toUpperCase();
      const replacementExpiry = dto.replacementExpiry.slice(0, 10);

      let replacementBatch = await manager.findOne(BiologicBatch, {
        where: {
          drugId: sourceBatch.drugId,
          lotNumber: replacementLot,
          hospitalId: loan.lenderHospitalId,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (replacementBatch) {
        replacementBatch.unitsAvailable += dto.unitsReturned;
        replacementBatch = await manager.save(BiologicBatch, replacementBatch);
      } else {
        replacementBatch = await manager.save(
          BiologicBatch,
          manager.create(BiologicBatch, {
            drugId: sourceBatch.drugId,
            hospitalId: loan.lenderHospitalId,
            lotNumber: replacementLot,
            expiryDate: replacementExpiry,
            unitsAvailable: dto.unitsReturned,
            unitsReserved: 0,
            storageBay: dto.storageBay?.trim() ?? 'COLD-REPL-1',
          }),
        );
      }

      const settledAt = new Date();
      await manager.save(
        LoanSettlement,
        manager.create(LoanSettlement, {
          loanId: loan.id,
          replacementBatchId: replacementBatch.id,
          replacementLot,
          replacementExpiry,
          unitsReturned: dto.unitsReturned,
          submittedById: loan.requestedById,
          receivedById: user.id,
          notes: dto.notes?.trim() ?? null,
          settledAt,
        }),
      );

      loan.status = LoanStatus.SETTLED;
      loan.settledAt = settledAt;
      await manager.save(EmergencyLoan, loan);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'LOAN_SETTLED',
        entityType: 'EmergencyLoan',
        entityId: loan.id,
        metadata: {
          refCode: loan.refCode,
          replacementLot,
          replacementExpiry,
          unitsReturned: dto.unitsReturned,
          replacementBatchId: replacementBatch.id,
        },
        ip,
      });
    });

    return this.findOne(id, user);
  }
}
