import { IsNotEmpty, IsNumber, IsPositive, IsUUID } from 'class-validator';

export class AddSingleOrderItemDto {
  @IsUUID('4', { message: 'Product ID must be a valid UUID v4' })
  @IsNotEmpty({ message: 'Product ID is required' })
  productId: string;

  @IsNumber({}, { message: 'Quantity must be a number' })
  @IsPositive({ message: 'Quantity must be greater than zero' })
  @IsNotEmpty({ message: 'Quantity is required' })
  quantity: number;
}
