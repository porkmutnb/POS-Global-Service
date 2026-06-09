import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class UpdateProductDto {
  @IsString({ message: 'Product name must be a string' })
  @IsOptional()
  name?: string;

  @IsString({ message: 'Unit type must be a string' })
  @IsOptional()
  unitType?: string;

  @IsNumber({}, { message: 'Base price must be a number' })
  @Min(0, { message: 'Base price cannot be negative' })
  @IsOptional()
  basePrice?: number;

  @IsNumber({}, { message: 'Sale price must be a number' })
  @Min(0, { message: 'Sale price cannot be negative' })
  @IsOptional()
  salePrice?: number;

  @IsNumber({}, { message: 'Wholesale price must be a number' })
  @Min(0, { message: 'Wholesale price cannot be negative' })
  @IsOptional()
  wholesalePrice?: number;
}
