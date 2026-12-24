import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateBatchDto {
  @IsUUID()
  drugId!: string;

  /**
   * Required for NETWORK_ADMIN; optional for PHARMACIST (defaults to caller's hospital).
   * If a PHARMACIST passes another hospitalId, `assertHospitalAccess` rejects with 403.
   */
  @IsOptional()
  @IsUUID()
  hospitalId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  lotNumber!: string;

  @IsDateString({}, { message: 'expiryDate must be a valid ISO date string (YYYY-MM-DD)' })
  expiryDate!: string;

  @IsInt()
  @Min(0, { message: 'unitsAvailable cannot be negative' })
  unitsAvailable!: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  storageBay?: string | null;
}

export class UpdateBatchDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  lotNumber?: string;

  @IsOptional()
  @IsDateString({}, { message: 'expiryDate must be a valid ISO date string (YYYY-MM-DD)' })
  expiryDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0, { message: 'unitsAvailable cannot be negative' })
  unitsAvailable?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  storageBay?: string | null;
}
