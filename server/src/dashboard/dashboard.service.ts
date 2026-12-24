import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { computeExpiryMetrics } from '../batches/utils/batch-metrics.js';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator.js';
import { AuditLog } from '../database/entities/audit-log.entity.js';
import { BiologicBatch } from '../database/entities/biologic-batch.entity.js';
import { Drug } from '../database/entities/drug.entity.js';
import { EmergencyLoan } from '../database/entities/emergency-loan.entity.js';
import { Hospital } from '../database/entities/hospital.entity.js';
import { LoanStatus, UserRole } from '../database/enums/domain.enums.js';
import { computeDisplayStatus } from '../loans/loan-state-machine.js';

const ESTIMATED_VALUE_PER_VIAL_USD = 1200;

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Hospital)
    private readonly hospitalRepository: Repository<Hospital>,
    @InjectRepository(Drug)
    private readonly drugRepository: Repository<Drug>,
    @InjectRepository(BiologicBatch)
    private readonly batchRepository: Repository<BiologicBatch>,
    @InjectRepository(EmergencyLoan)
    private readonly loanRepository: Repository<EmergencyLoan>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async getPublicImpact() {
    const [hospitalsConnected, biologicsTracked, activeBatches, loans] = await Promise.all([
      this.hospitalRepository.count({ where: { isActive: true } }),
      this.drugRepository.count({ where: { isActive: true } }),
      this.batchRepository.find({ select: { unitsAvailable: true } }),
      this.loanRepository.find({ select: { units: true, status: true } }),
    ]);

    const settledLoans = loans.filter((l) => l.status === LoanStatus.SETTLED);
    const relayedLoans = loans.filter((l) =>
      [LoanStatus.IN_TRANSIT, LoanStatus.OUTSTANDING, LoanStatus.SETTLED].includes(l.status),
    );
    const unitsRelayed = relayedLoans.reduce((sum, l) => sum + l.units, 0);
    const totalAvailableUnits = activeBatches.reduce((sum, b) => sum + b.unitsAvailable, 0);

    return {
      hospitalsConnected,
      biologicsTracked,
      totalAvailableUnits,
      loansSettled: settledLoans.length,
      unitsRelayed,
      estimatedValueSavedUsd: unitsRelayed * ESTIMATED_VALUE_PER_VIAL_USD,
    };
  }

  async getSummary(user: AuthenticatedUser) {
    const now = new Date();
    const isAdmin = user.role === UserRole.NETWORK_ADMIN;
    const hospitalId = user.hospitalId;

    const batchWhere = !isAdmin && hospitalId ? { hospitalId } : {};
    const batches = await this.batchRepository.find({
      where: batchWhere,
      relations: { drug: true, hospital: true },
    });

    const loanQb = this.loanRepository
      .createQueryBuilder('loan')
      .leftJoinAndSelect('loan.borrowerHospital', 'borrowerHospital')
      .leftJoinAndSelect('loan.lenderHospital', 'lenderHospital')
      .leftJoinAndSelect('loan.sourceBatch', 'sourceBatch')
      .leftJoinAndSelect('sourceBatch.drug', 'drug')
      .orderBy('loan.createdAt', 'DESC');

    if (!isAdmin && hospitalId) {
      loanQb.where('(loan.borrowerHospitalId = :hid OR loan.lenderHospitalId = :hid)', {
        hid: hospitalId,
      });
    }

    const loans = await loanQb.getMany();

    let incomingRequests = 0;
    let activeInTransit = 0;
    let outstandingIous = 0;
    let overdueIous = 0;
    let settledLoans = 0;

    for (const loan of loans) {
      const isLenderParty = isAdmin || loan.lenderHospitalId === hospitalId;
      if (loan.status === LoanStatus.REQUESTED && isLenderParty) {
        incomingRequests += 1;
      }
      if (loan.status === LoanStatus.IN_TRANSIT) {
        activeInTransit += 1;
      }
      if (loan.status === LoanStatus.OUTSTANDING) {
        outstandingIous += 1;
        if (computeDisplayStatus(loan.status, loan.dueDate, now).isOverdue) {
          overdueIous += 1;
        }
      }
      if (loan.status === LoanStatus.SETTLED) {
        settledLoans += 1;
      }
    }

    let expiringIn14Days = 0;
    let expiringUnits14 = 0;
    let expiringIn30Days = 0;
    let expiringUnits30 = 0;
    let totalAvailableUnits = 0;

    const buckets = {
      critical14: { label: '0–14d', batches: 0, units: 0 },
      urgent30: { label: '15–30d', batches: 0, units: 0 },
      watch60: { label: '31–60d', batches: 0, units: 0 },
      stable: { label: '>60d', batches: 0, units: 0 },
    };

    for (const batch of batches) {
      const { daysUntilExpiry } = computeExpiryMetrics(batch.expiryDate, now);
      if (daysUntilExpiry < 0) continue;

      totalAvailableUnits += batch.unitsAvailable;

      if (daysUntilExpiry <= 14) {
        expiringIn14Days += 1;
        expiringUnits14 += batch.unitsAvailable;
        buckets.critical14.batches += 1;
        buckets.critical14.units += batch.unitsAvailable;
      } else if (daysUntilExpiry <= 30) {
        expiringIn30Days += 1;
        expiringUnits30 += batch.unitsAvailable;
        buckets.urgent30.batches += 1;
        buckets.urgent30.units += batch.unitsAvailable;
      } else if (daysUntilExpiry <= 60) {
        buckets.watch60.batches += 1;
        buckets.watch60.units += batch.unitsAvailable;
      } else {
        buckets.stable.batches += 1;
        buckets.stable.units += batch.unitsAvailable;
      }
    }

    const actionQueue = loans
      .filter((loan) => {
        const { isOverdue } = computeDisplayStatus(loan.status, loan.dueDate, now);
        return (
          loan.status === LoanStatus.REQUESTED ||
          loan.status === LoanStatus.ACCEPTED ||
          loan.status === LoanStatus.IN_TRANSIT ||
          isOverdue
        );
      })
      .slice(0, 6)
      .map((loan) => {
        const { isOverdue, displayStatus } = computeDisplayStatus(loan.status, loan.dueDate, now);
        return {
          id: loan.id,
          refCode: loan.refCode,
          drugName: loan.sourceBatch?.drug?.genericName ?? 'Biologic',
          units: loan.units,
          status: loan.status,
          displayStatus,
          isOverdue,
          urgency: loan.urgency,
          dueDate: loan.dueDate,
          borrowerName: loan.borrowerHospital?.name ?? 'Unknown',
          lenderName: loan.lenderHospital?.name ?? 'Unknown',
        };
      });

    const recentAuditActivity = isAdmin
      ? await this.auditLogRepository.find({
          relations: { actor: true },
          order: { createdAt: 'DESC' },
          take: 6,
        })
      : [];

    return {
      scope: isAdmin ? 'NETWORK' : 'HOSPITAL',
      kpis: {
        incomingRequests,
        activeInTransit,
        outstandingIous,
        overdueIous,
        settledLoans,
        expiringIn14Days,
        expiringUnits14,
        expiringIn30Days,
        expiringUnits30,
        totalAvailableUnits,
        totalBatches: batches.length,
      },
      expiryDistribution: [buckets.critical14, buckets.urgent30, buckets.watch60, buckets.stable],
      actionQueue,
      recentAuditActivity,
    };
  }
}
