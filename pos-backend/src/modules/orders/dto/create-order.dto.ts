import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateOrderDto {
  @IsUUID('4', { message: 'Merchant ID must be a valid UUID v4' })
  @IsNotEmpty({ message: 'Merchant ID is required' })
  merchantId: string;

  @IsUUID('4', { message: 'Customer ID must be a valid UUID v4' })
  @IsOptional()
  customerId?: string;

  @IsString({ message: 'Guest name must be a string' })
  @IsOptional()
  guestName?: string;

  @IsString({ message: 'Guest phone must be a string' })
  @IsOptional()
  guestPhone?: string;
}
