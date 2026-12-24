import { Controller, Get, Param, Query } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../database/enums/domain.enums.js';
import { AuditService } from './audit.service.js';
import { QueryAuditLogsDto } from './dto/query-audit-logs.dto.js';

/**
 * Append-only audit review API. Intentionally exposes NO update or delete endpoints.
 */
@Roles(UserRole.NETWORK_ADMIN)
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  findAll(@Query() query: QueryAuditLogsDto) {
    return this.auditService.findAll(query);
  }

  @Get('entity/:type/:id')
  findByEntity(@Param('type') entityType: string, @Param('id') entityId: string) {
    return this.auditService.findByEntity(entityType, entityId);
  }
}
