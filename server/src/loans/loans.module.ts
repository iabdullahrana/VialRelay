import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditWriterService } from '../audit/audit-writer.service.js';
import { AuditLog } from '../database/entities/audit-log.entity.js';
import { EmergencyLoan } from '../database/entities/emergency-loan.entity.js';
import { LoansController } from './loans.controller.js';
import { LoansService } from './loans.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([EmergencyLoan, AuditLog])],
  controllers: [LoansController],
  providers: [LoansService, AuditWriterService],
  exports: [LoansService, AuditWriterService],
})
export class LoansModule {}
