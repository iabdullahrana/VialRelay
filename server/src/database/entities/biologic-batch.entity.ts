import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Drug } from './drug.entity.js';
import { EmergencyLoan } from './emergency-loan.entity.js';
import { Hospital } from './hospital.entity.js';

@Entity({ name: 'biologic_batches' })
@Unique('UQ_batches_drug_lot_hospital', ['drugId', 'lotNumber', 'hospitalId'])
@Check('CHK_batches_non_negative_stock', `"units_available" >= 0 AND "units_reserved" >= 0`)
@Index('IDX_batches_drug_expiry', ['drugId', 'expiryDate'])
export class BiologicBatch {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'drug_id', type: 'uuid' })
  drugId!: string;

  @Column({ name: 'hospital_id', type: 'uuid' })
  hospitalId!: string;

  @Column({ name: 'lot_number', type: 'varchar', length: 64 })
  lotNumber!: string;

  @Column({ name: 'expiry_date', type: 'date' })
  expiryDate!: string;

  @Column({ name: 'units_available', type: 'int', default: 0 })
  unitsAvailable!: number;

  @Column({ name: 'units_reserved', type: 'int', default: 0 })
  unitsReserved!: number;

  @Column({ name: 'storage_bay', type: 'varchar', length: 64, nullable: true })
  storageBay!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Drug, (drug) => drug.batches, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'drug_id' })
  drug!: Relation<Drug>;

  @ManyToOne(() => Hospital, (hospital) => hospital.batches, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'hospital_id' })
  hospital!: Relation<Hospital>;

  @OneToMany(() => EmergencyLoan, (loan) => loan.sourceBatch)
  loans!: Relation<EmergencyLoan[]>;
}
