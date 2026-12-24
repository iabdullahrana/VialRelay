import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BiologicBatch } from '../database/entities/biologic-batch.entity.js';
import { Drug } from '../database/entities/drug.entity.js';
import { EmergencyLoan } from '../database/entities/emergency-loan.entity.js';
import { Hospital } from '../database/entities/hospital.entity.js';
import { BatchesController } from './batches.controller.js';
import { BatchesService } from './batches.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([BiologicBatch, Drug, Hospital, EmergencyLoan])],
  controllers: [BatchesController],
  providers: [BatchesService],
  exports: [BatchesService],
})
export class BatchesModule {}
