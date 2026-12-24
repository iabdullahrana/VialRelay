import { Exclude } from 'class-transformer';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole } from '../enums/domain.enums.js';
import { AuditLog } from './audit-log.entity.js';
import { EmergencyLoan } from './emergency-loan.entity.js';
import { Hospital } from './hospital.entity.js';

@Entity({ name: 'users' })
@Unique('UQ_users_email', ['email'])
@Check('CHK_users_role_hospital', `"role" = 'NETWORK_ADMIN' OR "hospital_id" IS NOT NULL`)
export class User {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 120 })
  fullName!: string;

  @Column({ name: 'email', type: 'varchar', length: 160 })
  email!: string;

  @Exclude()
  @Column({ name: 'password_hash', type: 'varchar', length: 255, select: false })
  passwordHash!: string;

  @Exclude()
  @Column({
    name: 'refresh_token_hash',
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  refreshTokenHash!: string | null;

  @Column({
    name: 'role',
    type: 'enum',
    enum: UserRole,
    enumName: 'user_role_enum',
    default: UserRole.PHARMACIST,
  })
  role!: UserRole;

  @Column({ name: 'hospital_id', type: 'uuid', nullable: true })
  hospitalId!: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Hospital, (hospital) => hospital.users, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'hospital_id' })
  hospital!: Relation<Hospital> | null;

  @OneToMany(() => EmergencyLoan, (loan) => loan.requestedBy)
  requestedLoans!: Relation<EmergencyLoan[]>;

  @OneToMany(() => AuditLog, (log) => log.actor)
  auditLogs!: Relation<AuditLog[]>;
}
