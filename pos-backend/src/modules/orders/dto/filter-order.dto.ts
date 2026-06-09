import { IsDateString, IsOptional, IsString } from 'class-validator';

export class FilterOrderDto {
  @IsString({ message: 'SKU must be a string' })
  @IsOptional()
  sku?: string;

  @IsString({ message: 'Status must be a string' })
  @IsOptional()
  status?: string;

  @IsDateString({}, { message: 'Start date must be a valid ISO date string' })
  @IsOptional()
  startDate?: string;

  @IsDateString({}, { message: 'End date must be a valid ISO date string' })
  @IsOptional()
  endDate?: string;
}
