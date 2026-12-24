import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { LoanStatus, LoanUrgency } from '../../database/enums/domain.enums.js';

export class CreateLoanDto {
  @IsUUID()
  sourceBatchId!: string;

  /**
   * Optional for PHARMACIST (always uses caller's hospital);
   * required for NETWORK_ADMIN if creating on behalf of a hospital.
   */
  @IsOptional()
  @IsUUID()
  borrowerHospitalId?: string;

  @IsInt()
  @Min(1, { message: 'units must be at least 1' })
  units!: number;

  @IsOptional()
  @IsEnum(LoanUrgency)
  urgency?: LoanUrgency = LoanUrgency.HIGH;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(90)
  dueInDays?: number = 14;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  clinicalNote?: string;
}

export class RejectLoanDto {
  @IsString()
  @IsNotEmpty({ message: 'Rejection reason is required' })
  @MaxLength(1000)
  reason!: string;
}

export class SettleLoanDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  replacementLot!: string;

  @IsDateString({}, { message: 'replacementExpiry must be a valid ISO date (YYYY-MM-DD)' })
  replacementExpiry!: string;

  @IsInt()
  @Min(1)
  unitsReturned!: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  storageBay?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class QueryLoansDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(LoanStatus)
  status?: LoanStatus;

  @IsOptional()
  @IsIn(['incoming', 'outgoing', 'all'])
  direction?: 'incoming' | 'outgoing' | 'all' = 'all';

  @IsOptional()
  @IsUUID()
  hospitalId?: string;
}
