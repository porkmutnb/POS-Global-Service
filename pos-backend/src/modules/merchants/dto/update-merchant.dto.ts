import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateMerchantDto {
  @IsString({ message: 'Store name must be a string' })
  @IsNotEmpty({ message: 'Store name cannot be empty' })
  @IsOptional()
  storeName?: string;

  @IsString({ message: 'Business type must be a string' })
  @IsNotEmpty({ message: 'Business type cannot be empty' })
  @IsOptional()
  businessType?: string;

  @IsString({ message: 'Tax ID must be a string' })
  @IsOptional()
  taxId?: string;
}
