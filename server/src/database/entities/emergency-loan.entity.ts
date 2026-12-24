import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { LoanStatus, LoanUrgency } from '../enums/domain.enums.js';
import { BiologicBatch } from './biologic-batch.entity.js';
import { Hospital } from './hospital.entity.js';
import { LoanSettlement } from './loan-settlement.entity.js';
import { User } from './user.entity.js';

@Entity({ name: 'emergency_loans' })
@Unique('UQ_loans_ref_code', ['refCode'])
@Check('CHK_loans_distinct_hospitals', `"borrower_hospital_id" <> "lender_hospital_id"`)
@Check('CHK_loans_positive_units', `"units" > 0`)
@Index('IDX_loans_borrower_status', ['borrowerHospitalId', 'status'])
@Index('IDX_loans_lender_status', ['lenderHospitalId', 'status'])
export class EmergencyLoan {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'ref_code', type: 'varchar', length: 24 })
  refCode!: string;

  @Column({ name: 'borrower_hospital_id', type: 'uuid' })
  borrowerHospitalId!: string;

  @Column({ name: 'lender_hospital_id', type: 'uuid' })
  lenderHospitalId!: string;

  @Column({ name: 'source_batch_id', type: 'uuid' })
  sourceBatchId!: string;

  @Column({ name: 'requested_by_id', type: 'uuid' })
  requestedById!: string;

  @Column({ name: 'approved_by_id', type: 'uuid', nullable: true })
  approvedById!: string | null;

  @Column({ name: 'units', type: 'int' })
  units!: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: LoanStatus,
    enumName: 'loan_status_enum',
    default: LoanStatus.REQUESTED,
  })
  status!: LoanStatus;

  @Column({
    name: 'urgency',
    type: 'enum',
    enum: LoanUrgency,
    enumName: 'loan_urgency_enum',
    default: LoanUrgency.HIGH,
  })
  urgency!: LoanUrgency;

  @Column({ name: 'clinical_note', type: 'text', nullable: true })
  clinicalNote!: string | null;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason!: string | null;

  @Column({ name: 'due_date', type: 'timestamptz' })
  dueDate!: Date;

  @Column({ name: 'requested_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  requestedAt!: Date;

  @Column({ name: 'accepted_at', type: 'timestamptz', nullable: true })
  acceptedAt!: Date | null;

  @Column({ name: 'dispatched_at', type: 'timestamptz', nullable: true })
  dispatchedAt!: Date | null;

  @Column({ name: 'received_at', type: 'timestamptz', nullable: true })
  receivedAt!: Date | null;

  @Column({ name: 'settled_at', type: 'timestamptz', nullable: true })
  settledAt!: Date | null;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt!: Date | null;

  @Column({ name: 'rejected_at', type: 'timestamptz', nullable: true })
  rejectedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Hospital, (hospital) => hospital.borrowedLoans, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'borrower_hospital_id' })
  borrowerHospital!: Relation<Hospital>;

  @ManyToOne(() => Hospital, (hospital) => hospital.lentLoans, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'lender_hospital_id' })
  lenderHospital!: Relation<Hospital>;

  @ManyToOne(() => BiologicBatch, (batch) => batch.loans, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'source_batch_id' })
  sourceBatch!: Relation<BiologicBatch>;

  @ManyToOne(() => User, (user) => user.requestedLoans, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'requested_by_id' })
  requestedBy!: Relation<User>;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'approved_by_id' })
  approvedBy!: Relation<User> | null;

  @OneToOne(() => LoanSettlement, (settlement) => settlement.loan)
  settlement!: Relation<LoanSettlement> | null;
}
