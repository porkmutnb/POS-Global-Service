import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateMerchantDto {
  @IsString({ message: 'Store name must be a string' })
  @IsNotEmpty({ message: 'Store name is required' })
  storeName: string;

  @IsString({ message: 'Business type must be a string' })
  @IsNotEmpty({ message: 'Business type is required' })
  businessType: string;

  @IsString({ message: 'Tax ID must be a string' })
  @IsOptional()
  taxId?: string;
}
