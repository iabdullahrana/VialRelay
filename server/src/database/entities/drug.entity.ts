import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { DrugCategory } from '../enums/domain.enums.js';
import { BiologicBatch } from './biologic-batch.entity.js';

@Entity({ name: 'drugs' })
@Unique('UQ_drugs_code', ['code'])
@Unique('UQ_drugs_generic_name', ['genericName'])
export class Drug {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'code', type: 'varchar', length: 32 })
  code!: string;

  @Column({ name: 'generic_name', type: 'varchar', length: 160 })
  genericName!: string;

  @Column({
    name: 'category',
    type: 'enum',
    enum: DrugCategory,
    enumName: 'drug_category_enum',
  })
  category!: DrugCategory;

  @Column({ name: 'storage_temp', type: 'varchar', length: 40 })
  storageTemp!: string;

  @Column({ name: 'unit_label', type: 'varchar', length: 32, default: 'vial' })
  unitLabel!: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(() => BiologicBatch, (batch) => batch.drug)
  batches!: Relation<BiologicBatch[]>;
}
