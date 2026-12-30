import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import type { PaginatedResponse } from '../common/dto/pagination-query.dto.js';
import { Hospital } from '../database/entities/hospital.entity.js';
import { User } from '../database/entities/user.entity.js';
import { UserRole } from '../database/enums/domain.enums.js';
import type { CreateUserDto, QueryUsersDto, UpdateUserDto } from './dto/user.dto.js';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Hospital)
    private readonly hospitalRepository: Repository<Hospital>,
  ) {}

  private sanitize(user: User): User {
    const clean = Object.assign(new User(), user);
    clean.passwordHash = undefined as unknown as string;
    clean.refreshTokenHash = null;
    return clean;
  }

  async findAll(query: QueryUsersDto): Promise<PaginatedResponse<User>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.hospital', 'hospital');

    if (query.q?.trim()) {
      const pattern = `%${query.q.trim().toLowerCase()}%`;
      qb.andWhere('(LOWER(user.fullName) LIKE :pattern OR LOWER(user.email) LIKE :pattern)', {
        pattern,
      });
    }

    if (query.role) {
      qb.andWhere('user.role = :role', { role: query.role });
    }

    if (query.hospitalId) {
      qb.andWhere('user.hospitalId = :hospitalId', { hospitalId: query.hospitalId });
    }

    qb.orderBy('user.fullName', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [rows, total] = await qb.getManyAndCount();
    return {
      data: rows.map((u) => this.sanitize(u)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async create(dto: CreateUserDto): Promise<User> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.userRepository.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException(`User with email ${email} already exists`);
    }

    if (dto.role === UserRole.PHARMACIST && !dto.hospitalId) {
      throw new BadRequestException('PHARMACIST accounts must be assigned to a hospital');
    }

    if (dto.hospitalId) {
      const hospital = await this.hospitalRepository.findOne({ where: { id: dto.hospitalId } });
      if (!hospital) {
        throw new NotFoundException(`Hospital ${dto.hospitalId} not found`);
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = this.userRepository.create({
      fullName: dto.fullName.trim(),
      email,
      passwordHash,
      role: dto.role,
      hospitalId: dto.role === UserRole.NETWORK_ADMIN ? (dto.hospitalId ?? null) : dto.hospitalId!,
      isActive: true,
    });
    const saved = await this.userRepository.save(user);
    return this.sanitize(saved);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: { hospital: true },
    });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }

    const nextRole = dto.role ?? user.role;
    const nextHospitalId = dto.hospitalId !== undefined ? dto.hospitalId : user.hospitalId;

    if (user.role === UserRole.NETWORK_ADMIN && dto.isActive === false) {
      throw new ForbiddenException('NETWORK_ADMIN accounts cannot be deactivated');
    }

    if (user.role === UserRole.NETWORK_ADMIN && nextRole !== UserRole.NETWORK_ADMIN) {
      throw new ForbiddenException('NETWORK_ADMIN accounts cannot be demoted');
    }

    if (nextRole === UserRole.PHARMACIST && !nextHospitalId) {
      throw new BadRequestException('PHARMACIST accounts must be assigned to a hospital');
    }

    if (dto.hospitalId) {
      const hospital = await this.hospitalRepository.findOne({ where: { id: dto.hospitalId } });
      if (!hospital) {
        throw new NotFoundException(`Hospital ${dto.hospitalId} not found`);
      }
      user.hospital = hospital;
    }

    if (dto.fullName !== undefined) user.fullName = dto.fullName.trim();
    user.role = nextRole;
    user.hospitalId = nextHospitalId ?? null;
    if (dto.isActive !== undefined) {
      user.isActive = dto.isActive;
      if (!dto.isActive) {
        user.refreshTokenHash = null;
      }
    }
    if (dto.password) {
      user.passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
      user.refreshTokenHash = null;
    }

    const saved = await this.userRepository.save(user);
    return this.sanitize(saved);
  }
}
