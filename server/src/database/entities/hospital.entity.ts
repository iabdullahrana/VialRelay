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
import { BiologicBatch } from './biologic-batch.entity.js';
import { EmergencyLoan } from './emergency-loan.entity.js';
import { User } from './user.entity.js';

@Entity({ name: 'hospitals' })
@Unique('UQ_hospitals_license_no', ['licenseNo'])
export class Hospital {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'name', type: 'varchar', length: 160 })
  name!: string;

  @Column({ name: 'license_no', type: 'varchar', length: 64 })
  licenseNo!: string;

  @Column({ name: 'city', type: 'varchar', length: 80 })
  city!: string;

  @Column({ name: 'address', type: 'varchar', length: 255 })
  address!: string;

  @Column({ name: 'lat', type: 'double precision' })
  lat!: number;

  @Column({ name: 'lng', type: 'double precision' })
  lng!: number;

  @Column({ name: 'phone', type: 'varchar', length: 32 })
  phone!: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(() => User, (user) => user.hospital)
  users!: Relation<User[]>;

  @OneToMany(() => BiologicBatch, (batch) => batch.hospital)
  batches!: Relation<BiologicBatch[]>;

  @OneToMany(() => EmergencyLoan, (loan) => loan.borrowerHospital)
  borrowedLoans!: Relation<EmergencyLoan[]>;

  @OneToMany(() => EmergencyLoan, (loan) => loan.lenderHospital)
  lentLoans!: Relation<EmergencyLoan[]>;
}
