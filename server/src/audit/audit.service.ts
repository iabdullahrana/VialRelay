import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { PaginatedResponse } from '../common/dto/pagination-query.dto.js';
import { AuditLog } from '../database/entities/audit-log.entity.js';
import type { QueryAuditLogsDto } from './dto/query-audit-logs.dto.js';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async findAll(query: QueryAuditLogsDto): Promise<PaginatedResponse<AuditLog>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const qb = this.auditLogRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.actor', 'actor');

    if (query.actor?.trim()) {
      const pattern = `%${query.actor.trim().toLowerCase()}%`;
      qb.andWhere('(LOWER(actor.email) LIKE :pattern OR LOWER(actor.fullName) LIKE :pattern)', {
        pattern,
      });
    }

    if (query.action?.trim()) {
      qb.andWhere('LOWER(log.action) = :action', { action: query.action.trim().toLowerCase() });
    }

    if (query.entityType?.trim()) {
      qb.andWhere('LOWER(log.entityType) = :entityType', {
        entityType: query.entityType.trim().toLowerCase(),
      });
    }

    if (query.from) {
      qb.andWhere('log.createdAt >= :from', { from: new Date(query.from).toISOString() });
    }

    if (query.to) {
      qb.andWhere('log.createdAt <= :to', { to: new Date(query.to).toISOString() });
    }

    qb.orderBy('log.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
    return this.auditLogRepository.find({
      where: { entityType, entityId },
      relations: { actor: true },
      order: { createdAt: 'ASC' },
    });
  }
}
