import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from '../database/entities/audit-log.entity.js';
import { BiologicBatch } from '../database/entities/biologic-batch.entity.js';
import { Drug } from '../database/entities/drug.entity.js';
import { EmergencyLoan } from '../database/entities/emergency-loan.entity.js';
import { Hospital } from '../database/entities/hospital.entity.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Hospital, Drug, BiologicBatch, EmergencyLoan, AuditLog])],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
