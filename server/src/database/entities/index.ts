import { AuditLog } from './audit-log.entity.js';
import { BiologicBatch } from './biologic-batch.entity.js';
import { Drug } from './drug.entity.js';
import { EmergencyLoan } from './emergency-loan.entity.js';
import { Hospital } from './hospital.entity.js';
import { LoanSettlement } from './loan-settlement.entity.js';
import { User } from './user.entity.js';

export { AuditLog, BiologicBatch, Drug, EmergencyLoan, Hospital, LoanSettlement, User };

export const VIALRELAY_ENTITIES = [
  Hospital,
  User,
  Drug,
  BiologicBatch,
  EmergencyLoan,
  LoanSettlement,
  AuditLog,
];
