import { IsNotEmpty, IsNumber, IsPositive } from 'class-validator';

export class UpdateOrderItemDto {
  @IsNumber({}, { message: 'Quantity must be a number' })
  @IsPositive({ message: 'Quantity must be greater than zero' })
  @IsNotEmpty({ message: 'Quantity is required' })
  quantity: number;
}
