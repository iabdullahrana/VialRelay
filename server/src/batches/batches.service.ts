import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuditWriterService } from '../audit/audit-writer.service.js';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator.js';
import type { PaginatedResponse } from '../common/dto/pagination-query.dto.js';
import { assertHospitalAccess } from '../common/guards/hospital-scope.guard.js';
import { BiologicBatch } from '../database/entities/biologic-batch.entity.js';
import { Drug } from '../database/entities/drug.entity.js';
import { EmergencyLoan } from '../database/entities/emergency-loan.entity.js';
import { Hospital } from '../database/entities/hospital.entity.js';
import { UserRole } from '../database/enums/domain.enums.js';
import type { CreateBatchDto, UpdateBatchDto } from './dto/batch.dto.js';
import type { NetworkSearchDto, QueryBatchesDto } from './dto/query-batches.dto.js';
import {
  computeExpiryMetrics,
  type ExpiryStatus,
  haversineDistanceKm,
  isIsoDateInPast,
} from './utils/batch-metrics.js';

export interface EnrichedBatch {
  id: string;
  drugId: string;
  hospitalId: string;
  lotNumber: string;
  expiryDate: string;
  unitsAvailable: number;
  unitsReserved: number;
  storageBay: string | null;
  createdAt: Date;
  updatedAt: Date;
  drug?: Drug;
  hospital?: Hospital;
  daysUntilExpiry: number;
  expiryStatus: ExpiryStatus;
}

export interface NetworkSearchResult extends EnrichedBatch {
  distanceKm: number | null;
}

@Injectable()
export class BatchesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(BiologicBatch)
    private readonly batchRepository: Repository<BiologicBatch>,
    @InjectRepository(Hospital)
    private readonly hospitalRepository: Repository<Hospital>,
    private readonly auditWriter: AuditWriterService,
  ) {}

  private toEnriched(batch: BiologicBatch, now: Date = new Date()): EnrichedBatch {
    const { daysUntilExpiry, expiryStatus } = computeExpiryMetrics(batch.expiryDate, now);
    return {
      id: batch.id,
      drugId: batch.drugId,
      hospitalId: batch.hospitalId,
      lotNumber: batch.lotNumber,
      expiryDate: batch.expiryDate,
      unitsAvailable: batch.unitsAvailable,
      unitsReserved: batch.unitsReserved,
      storageBay: batch.storageBay,
      createdAt: batch.createdAt,
      updatedAt: batch.updatedAt,
      drug: batch.drug,
      hospital: batch.hospital,
      daysUntilExpiry,
      expiryStatus,
    };
  }

  async findAll(query: QueryBatchesDto): Promise<PaginatedResponse<EnrichedBatch>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.batchRepository
      .createQueryBuilder('batch')
      .leftJoinAndSelect('batch.drug', 'drug')
      .leftJoinAndSelect('batch.hospital', 'hospital');

    if (query.q?.trim()) {
      const pattern = `%${query.q.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(batch.lotNumber) LIKE :pattern OR LOWER(drug.genericName) LIKE :pattern OR LOWER(drug.code) LIKE :pattern OR LOWER(hospital.name) LIKE :pattern)',
        { pattern },
      );
    }

    if (query.drugId) {
      qb.andWhere('batch.drugId = :drugId', { drugId: query.drugId });
    }

    if (query.hospitalId) {
      qb.andWhere('batch.hospitalId = :hospitalId', { hospitalId: query.hospitalId });
    }

    if (query.expiresWithinDays !== undefined) {
      const today = new Date();
      const cutoff = new Date(today);
      cutoff.setUTCDate(cutoff.getUTCDate() + query.expiresWithinDays);
      qb.andWhere('batch.expiryDate >= :today AND batch.expiryDate <= :cutoff', {
        today: today.toISOString().slice(0, 10),
        cutoff: cutoff.toISOString().slice(0, 10),
      });
    }

    switch (query.sort) {
      case 'expiry_desc':
        qb.orderBy('batch.expiryDate', 'DESC');
        break;
      case 'units_desc':
        qb.orderBy('batch.unitsAvailable', 'DESC').addOrderBy('batch.expiryDate', 'ASC');
        break;
      case 'lot_asc':
        qb.orderBy('batch.lotNumber', 'ASC');
        break;
      case 'expiry_asc':
      default:
        qb.orderBy('batch.expiryDate', 'ASC');
        break;
    }

    qb.skip((page - 1) * limit).take(limit);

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

  async networkSearch(
    query: NetworkSearchDto,
    user: AuthenticatedUser,
  ): Promise<{ origin: { lat: number; lng: number } | null; results: NetworkSearchResult[] }> {
    const minUnits = query.units ?? 1;
    const todayIso = new Date().toISOString().slice(0, 10);

    const excludeHospitalId =
      query.excludeHospitalId ??
      (user.role === UserRole.PHARMACIST ? (user.hospitalId ?? undefined) : undefined);

    let origin: { lat: number; lng: number } | null = null;
    if (query.lat !== undefined && query.lng !== undefined) {
      origin = { lat: query.lat, lng: query.lng };
    } else if (user.hospitalId) {
      const callerHospital = await this.hospitalRepository.findOne({
        where: { id: user.hospitalId },
      });
      if (callerHospital) {
        origin = { lat: callerHospital.lat, lng: callerHospital.lng };
      }
    }

    const qb = this.batchRepository
      .createQueryBuilder('batch')
      .innerJoinAndSelect('batch.drug', 'drug')
      .innerJoinAndSelect('batch.hospital', 'hospital')
      .where('batch.drugId = :drugId', { drugId: query.drugId })
      .andWhere('batch.unitsAvailable >= :minUnits', { minUnits })
      .andWhere('batch.expiryDate >= :todayIso', { todayIso })
      .andWhere('hospital.isActive = true');

    if (excludeHospitalId) {
      qb.andWhere('batch.hospitalId <> :excludeHospitalId', { excludeHospitalId });
    }

    const candidates = await qb.getMany();
    const now = new Date();

    const ranked: NetworkSearchResult[] = candidates.map((batch) => {
      const enriched = this.toEnriched(batch, now);
      const distanceKm = origin
        ? haversineDistanceKm(origin.lat, origin.lng, batch.hospital.lat, batch.hospital.lng)
        : null;
      return {
        ...enriched,
        distanceKm,
      };
    });

    ranked.sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null && a.distanceKm !== b.distanceKm) {
        return a.distanceKm - b.distanceKm;
      }
      return a.daysUntilExpiry - b.daysUntilExpiry;
    });

    return { origin, results: ranked };
  }

  async findOne(id: string): Promise<EnrichedBatch> {
    const batch = await this.batchRepository.findOne({
      where: { id },
      relations: { drug: true, hospital: true },
    });
    if (!batch) {
      throw new NotFoundException(`Biologic batch ${id} not found`);
    }
    return this.toEnriched(batch);
  }

  async create(
    dto: CreateBatchDto,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<EnrichedBatch> {
    const targetHospitalId = dto.hospitalId ?? user.hospitalId;
    if (!targetHospitalId) {
      throw new BadRequestException(
        'hospitalId is required when creating a batch as NETWORK_ADMIN',
      );
    }
    assertHospitalAccess(user, targetHospitalId, 'batch');

    if (isIsoDateInPast(dto.expiryDate)) {
      throw new BadRequestException('expiryDate cannot be in the past');
    }

    const savedId = await this.dataSource.transaction(async (manager) => {
      const [drug, hospital] = await Promise.all([
        manager.findOne(Drug, { where: { id: dto.drugId } }),
        manager.findOne(Hospital, { where: { id: targetHospitalId } }),
      ]);
      if (!drug) {
        throw new NotFoundException(`Drug ${dto.drugId} not found`);
      }
      if (!hospital) {
        throw new NotFoundException(`Hospital ${targetHospitalId} not found`);
      }

      const lotNumber = dto.lotNumber.trim().toUpperCase();
      const duplicate = await manager.findOne(BiologicBatch, {
        where: { drugId: dto.drugId, lotNumber, hospitalId: targetHospitalId },
      });
      if (duplicate) {
        throw new ConflictException(
          `Lot ${lotNumber} already exists for this biologic at the selected hospital`,
        );
      }

      const batch = manager.create(BiologicBatch, {
        drugId: dto.drugId,
        hospitalId: targetHospitalId,
        lotNumber,
        expiryDate: dto.expiryDate.slice(0, 10),
        unitsAvailable: dto.unitsAvailable,
        unitsReserved: 0,
        storageBay: dto.storageBay?.trim() ?? null,
      });
      const saved = await manager.save(BiologicBatch, batch);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'BATCH_CREATED',
        entityType: 'BiologicBatch',
        entityId: saved.id,
        metadata: {
          after: {
            lotNumber: saved.lotNumber,
            drugCode: drug.code,
            expiryDate: saved.expiryDate,
            unitsAvailable: saved.unitsAvailable,
            storageBay: saved.storageBay,
          },
        },
        ip,
      });

      return saved.id;
    });

    return this.findOne(savedId);
  }

  async update(
    id: string,
    dto: UpdateBatchDto,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<EnrichedBatch> {
    await this.dataSource.transaction(async (manager) => {
      const batch = await manager.findOne(BiologicBatch, { where: { id } });
      if (!batch) {
        throw new NotFoundException(`Biologic batch ${id} not found`);
      }
      assertHospitalAccess(user, batch.hospitalId, 'batch');

      const before = {
        lotNumber: batch.lotNumber,
        expiryDate: batch.expiryDate,
        unitsAvailable: batch.unitsAvailable,
        storageBay: batch.storageBay,
      };

      if (dto.expiryDate !== undefined) {
        if (isIsoDateInPast(dto.expiryDate)) {
          throw new BadRequestException('expiryDate cannot be in the past');
        }
        batch.expiryDate = dto.expiryDate.slice(0, 10);
      }

      if (dto.lotNumber !== undefined) {
        const nextLot = dto.lotNumber.trim().toUpperCase();
        if (nextLot !== batch.lotNumber) {
          const duplicate = await manager.findOne(BiologicBatch, {
            where: { drugId: batch.drugId, lotNumber: nextLot, hospitalId: batch.hospitalId },
          });
          if (duplicate) {
            throw new ConflictException(
              `Lot ${nextLot} already exists for this biologic at this hospital`,
            );
          }
          batch.lotNumber = nextLot;
        }
      }

      if (dto.unitsAvailable !== undefined) batch.unitsAvailable = dto.unitsAvailable;
      if (dto.storageBay !== undefined) batch.storageBay = dto.storageBay?.trim() ?? null;

      await manager.save(BiologicBatch, batch);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'BATCH_UPDATED',
        entityType: 'BiologicBatch',
        entityId: batch.id,
        metadata: {
          before,
          after: {
            lotNumber: batch.lotNumber,
            expiryDate: batch.expiryDate,
            unitsAvailable: batch.unitsAvailable,
            storageBay: batch.storageBay,
          },
        },
        ip,
      });
    });

    return this.findOne(id);
  }

  async remove(
    id: string,
    user: AuthenticatedUser,
    ip?: string | null,
  ): Promise<{ deleted: true; id: string }> {
    await this.dataSource.transaction(async (manager) => {
      const batch = await manager.findOne(BiologicBatch, { where: { id } });
      if (!batch) {
        throw new NotFoundException(`Biologic batch ${id} not found`);
      }
      assertHospitalAccess(user, batch.hospitalId, 'batch');

      if (batch.unitsReserved > 0) {
        throw new ConflictException(
          `Cannot delete batch while ${batch.unitsReserved} unit(s) are reserved for an active loan`,
        );
      }

      const linkedLoans = await manager.count(EmergencyLoan, { where: { sourceBatchId: id } });
      if (linkedLoans > 0) {
        throw new ConflictException(
          `Cannot delete batch because ${linkedLoans} emergency loan record(s) reference this lot`,
        );
      }

      const before = {
        lotNumber: batch.lotNumber,
        expiryDate: batch.expiryDate,
        unitsAvailable: batch.unitsAvailable,
        storageBay: batch.storageBay,
      };

      await manager.remove(BiologicBatch, batch);

      await this.auditWriter.record(manager, {
        actor: user,
        action: 'BATCH_DELETED',
        entityType: 'BiologicBatch',
        entityId: id,
        metadata: { before },
        ip,
      });
    });

    return { deleted: true, id };
  }
}
