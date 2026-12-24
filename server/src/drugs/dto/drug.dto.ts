import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { DrugCategory } from '../../database/enums/domain.enums.js';

export class CreateDrugDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  code!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  genericName!: string;

  @IsEnum(DrugCategory)
  category!: DrugCategory;

  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  storageTemp!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  unitLabel?: string;

  @IsOptional()
  @IsString()
  description?: string | null;
}

export class UpdateDrugDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  code?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  genericName?: string;

  @IsOptional()
  @IsEnum(DrugCategory)
  category?: DrugCategory;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  storageTemp?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  unitLabel?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class QueryDrugsDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsEnum(DrugCategory)
  category?: DrugCategory;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  isActive?: boolean;
}
