import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
} from 'typeorm';
import { BiologicBatch } from './biologic-batch.entity.js';
import { EmergencyLoan } from './emergency-loan.entity.js';
import { User } from './user.entity.js';

@Entity({ name: 'loan_settlements' })
@Unique('UQ_settlements_loan_id', ['loanId'])
@Check('CHK_settlements_positive_units', `"units_returned" > 0`)
export class LoanSettlement {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'loan_id', type: 'uuid' })
  loanId!: string;

  @Column({ name: 'replacement_batch_id', type: 'uuid', nullable: true })
  replacementBatchId!: string | null;

  @Column({ name: 'replacement_lot', type: 'varchar', length: 64 })
  replacementLot!: string;

  @Column({ name: 'replacement_expiry', type: 'date' })
  replacementExpiry!: string;

  @Column({ name: 'units_returned', type: 'int' })
  unitsReturned!: number;

  @Column({ name: 'submitted_by_id', type: 'uuid' })
  submittedById!: string;

  @Column({ name: 'received_by_id', type: 'uuid', nullable: true })
  receivedById!: string | null;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @Column({ name: 'settled_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  settledAt!: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @OneToOne(() => EmergencyLoan, (loan) => loan.settlement, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'loan_id' })
  loan!: Relation<EmergencyLoan>;

  @ManyToOne(() => BiologicBatch, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'replacement_batch_id' })
  replacementBatch!: Relation<BiologicBatch> | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'submitted_by_id' })
  submittedBy!: Relation<User>;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'received_by_id' })
  receivedBy!: Relation<User> | null;
}
