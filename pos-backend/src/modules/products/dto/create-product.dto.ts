import { IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateProductDto {
  @IsUUID('4', { message: 'Merchant ID must be a valid UUID v4' })
  @IsNotEmpty({ message: 'Merchant ID is required' })
  merchantId: string;

  @IsString({ message: 'Product name must be a string' })
  @IsNotEmpty({ message: 'Product name is required' })
  name: string;

  @IsString({ message: 'Unit type must be a string' })
  @IsOptional()
  unitType?: string;

  @IsNumber({}, { message: 'Base price must be a number' })
  @Min(0, { message: 'Base price cannot be negative' })
  @IsNotEmpty({ message: 'Base price is required' })
  basePrice: number;

  @IsNumber({}, { message: 'Sale price must be a number' })
  @Min(0, { message: 'Sale price cannot be negative' })
  @IsNotEmpty({ message: 'Sale price is required' })
  salePrice: number;

  @IsNumber({}, { message: 'Wholesale price must be a number' })
  @Min(0, { message: 'Wholesale price cannot be negative' })
  @IsNotEmpty({ message: 'Wholesale price is required' })
  wholesalePrice: number;
}
