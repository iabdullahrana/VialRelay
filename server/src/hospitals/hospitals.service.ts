import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { PaginatedResponse } from '../common/dto/pagination-query.dto.js';
import { EmergencyLoan } from '../database/entities/emergency-loan.entity.js';
import { Hospital } from '../database/entities/hospital.entity.js';
import { LoanStatus } from '../database/enums/domain.enums.js';
import type { CreateHospitalDto, UpdateHospitalDto } from './dto/hospital.dto.js';
import type { QueryHospitalsDto } from './dto/query-hospitals.dto.js';

const OPEN_LOAN_STATUSES: LoanStatus[] = [
  LoanStatus.REQUESTED,
  LoanStatus.ACCEPTED,
  LoanStatus.IN_TRANSIT,
  LoanStatus.OUTSTANDING,
];

@Injectable()
export class HospitalsService {
  constructor(
    @InjectRepository(Hospital)
    private readonly hospitalRepository: Repository<Hospital>,
    @InjectRepository(EmergencyLoan)
    private readonly loanRepository: Repository<EmergencyLoan>,
  ) {}

  async findAll(query: QueryHospitalsDto): Promise<PaginatedResponse<Hospital>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.hospitalRepository.createQueryBuilder('hospital');

    if (query.q?.trim()) {
      const pattern = `%${query.q.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(hospital.name) LIKE :pattern OR LOWER(hospital.licenseNo) LIKE :pattern OR LOWER(hospital.city) LIKE :pattern)',
        { pattern },
      );
    }

    if (query.city?.trim()) {
      qb.andWhere('LOWER(hospital.city) = :city', { city: query.city.trim().toLowerCase() });
    }

    if (typeof query.isActive === 'boolean') {
      qb.andWhere('hospital.isActive = :isActive', { isActive: query.isActive });
    }

    qb.orderBy('hospital.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOne(id: string): Promise<Hospital> {
    const hospital = await this.hospitalRepository.findOne({ where: { id } });
    if (!hospital) {
      throw new NotFoundException(`Hospital ${id} not found`);
    }
    return hospital;
  }

  async create(dto: CreateHospitalDto): Promise<Hospital> {
    const existing = await this.hospitalRepository.findOne({
      where: { licenseNo: dto.licenseNo.trim() },
    });
    if (existing) {
      throw new ConflictException(`Hospital with license ${dto.licenseNo} already exists`);
    }

    const hospital = this.hospitalRepository.create({
      name: dto.name.trim(),
      licenseNo: dto.licenseNo.trim(),
      city: dto.city.trim(),
      address: dto.address.trim(),
      lat: dto.lat,
      lng: dto.lng,
      phone: dto.phone.trim(),
      isActive: true,
    });
    return this.hospitalRepository.save(hospital);
  }

  async update(id: string, dto: UpdateHospitalDto): Promise<Hospital> {
    const hospital = await this.findOne(id);

    if (dto.licenseNo && dto.licenseNo.trim() !== hospital.licenseNo) {
      const duplicate = await this.hospitalRepository.findOne({
        where: { licenseNo: dto.licenseNo.trim() },
      });
      if (duplicate) {
        throw new ConflictException(`Hospital with license ${dto.licenseNo} already exists`);
      }
      hospital.licenseNo = dto.licenseNo.trim();
    }

    if (dto.name !== undefined) hospital.name = dto.name.trim();
    if (dto.city !== undefined) hospital.city = dto.city.trim();
    if (dto.address !== undefined) hospital.address = dto.address.trim();
    if (dto.lat !== undefined) hospital.lat = dto.lat;
    if (dto.lng !== undefined) hospital.lng = dto.lng;
    if (dto.phone !== undefined) hospital.phone = dto.phone.trim();
    if (dto.isActive !== undefined) hospital.isActive = dto.isActive;

    return this.hospitalRepository.save(hospital);
  }

  async remove(id: string): Promise<Hospital> {
    const hospital = await this.findOne(id);

    const openLoansCount = await this.loanRepository.count({
      where: [
        { borrowerHospitalId: id, status: In(OPEN_LOAN_STATUSES) },
        { lenderHospitalId: id, status: In(OPEN_LOAN_STATUSES) },
      ],
    });

    if (openLoansCount > 0) {
      throw new ConflictException(
        `Cannot deactivate hospital while it has ${openLoansCount} open emergency loan(s)`,
      );
    }

    hospital.isActive = false;
    return this.hospitalRepository.save(hospital);
  }
}
