import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export type BatchSortOption = 'expiry_asc' | 'expiry_desc' | 'units_desc' | 'lot_asc';

export class QueryBatchesDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsUUID()
  drugId?: string;

  @IsOptional()
  @IsUUID()
  hospitalId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(730)
  expiresWithinDays?: number;

  @IsOptional()
  @IsIn(['expiry_asc', 'expiry_desc', 'units_desc', 'lot_asc'])
  sort?: BatchSortOption = 'expiry_asc';
}

export class NetworkSearchDto {
  @IsUUID()
  drugId!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  units?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  lng?: number;

  @IsOptional()
  @IsUUID()
  excludeHospitalId?: string;
}
