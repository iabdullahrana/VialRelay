import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator.js';
import { AuditLog } from '../database/entities/audit-log.entity.js';
import { sanitizeAuditMetadata } from './audit-sanitizer.js';

export interface AuditEntryInput {
  actor: AuthenticatedUser;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}

@Injectable()
export class AuditWriterService {
  /**
   * Must be invoked with the caller's transactional EntityManager so that if the
   * business mutation rolls back, the corresponding audit record rolls back too.
   */
  async record(manager: EntityManager, entry: AuditEntryInput): Promise<AuditLog> {
    const auditLog = manager.create(AuditLog, {
      actorId: entry.actor.id,
      actorRole: entry.actor.role,
      actorHospitalId: entry.actor.hospitalId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      metadata: sanitizeAuditMetadata(entry.metadata),
      ip: entry.ip ?? null,
    });
    return manager.save(AuditLog, auditLog);
  }
}
