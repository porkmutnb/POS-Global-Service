import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, IsUUID, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateCustomerDto {
  @IsUUID('4', { message: 'Merchant ID must be a valid UUID v4' })
  @IsNotEmpty({ message: 'Merchant ID is required' })
  merchantId: string;

  @IsString({ message: 'Name must be a string' })
  @IsNotEmpty({ message: 'Name is required' })
  name: string;

  @IsString({ message: 'Phone number must be a string' })
  @IsNotEmpty({ message: 'Phone number is required' })
  @Matches(/^[0-9]{9,15}$/, { message: 'Phone number must be between 9 and 15 digits' })
  phone: string;

  @IsEmail({}, { message: 'Invalid email format' })
  @IsOptional()
  email?: string;

  @Transform(({ value }) => value ?? true)
  @IsBoolean({ message: 'isMember must be a boolean' })
  @IsOptional()
  isMember?: boolean;

  @Transform(({ value }) => value ?? 'RETAIL')
  @IsString({ message: 'Customer Type is required'})
  customerType?: string;
}
