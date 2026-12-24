import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { PaginatedResponse } from '../common/dto/pagination-query.dto.js';
import { Drug } from '../database/entities/drug.entity.js';
import type { CreateDrugDto, QueryDrugsDto, UpdateDrugDto } from './dto/drug.dto.js';

@Injectable()
export class DrugsService {
  constructor(
    @InjectRepository(Drug)
    private readonly drugRepository: Repository<Drug>,
  ) {}

  async findAll(query: QueryDrugsDto): Promise<PaginatedResponse<Drug>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.drugRepository.createQueryBuilder('drug');

    if (query.q?.trim()) {
      const pattern = `%${query.q.trim().toLowerCase()}%`;
      qb.andWhere('(LOWER(drug.genericName) LIKE :pattern OR LOWER(drug.code) LIKE :pattern)', {
        pattern,
      });
    }

    if (query.category) {
      qb.andWhere('drug.category = :category', { category: query.category });
    }

    if (typeof query.isActive === 'boolean') {
      qb.andWhere('drug.isActive = :isActive', { isActive: query.isActive });
    }

    qb.orderBy('drug.genericName', 'ASC')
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

  async findOne(id: string): Promise<Drug> {
    const drug = await this.drugRepository.findOne({ where: { id } });
    if (!drug) {
      throw new NotFoundException(`Drug ${id} not found`);
    }
    return drug;
  }

  async create(dto: CreateDrugDto): Promise<Drug> {
    const code = dto.code.trim().toUpperCase();
    const genericName = dto.genericName.trim();

    const duplicate = await this.drugRepository.findOne({
      where: [{ code }, { genericName }],
    });
    if (duplicate) {
      throw new ConflictException('A biologic with this code or generic name already exists');
    }

    const drug = this.drugRepository.create({
      code,
      genericName,
      category: dto.category,
      storageTemp: dto.storageTemp.trim(),
      unitLabel: dto.unitLabel?.trim() || 'vial',
      description: dto.description?.trim() ?? null,
      isActive: true,
    });
    return this.drugRepository.save(drug);
  }

  async update(id: string, dto: UpdateDrugDto): Promise<Drug> {
    const drug = await this.findOne(id);

    if (dto.code !== undefined) drug.code = dto.code.trim().toUpperCase();
    if (dto.genericName !== undefined) drug.genericName = dto.genericName.trim();
    if (dto.category !== undefined) drug.category = dto.category;
    if (dto.storageTemp !== undefined) drug.storageTemp = dto.storageTemp.trim();
    if (dto.unitLabel !== undefined) drug.unitLabel = dto.unitLabel.trim();
    if (dto.description !== undefined) drug.description = dto.description?.trim() ?? null;
    if (dto.isActive !== undefined) drug.isActive = dto.isActive;

    return this.drugRepository.save(drug);
  }
}
