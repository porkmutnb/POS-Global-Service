import { IsArray, IsNotEmpty, IsNumber, IsPositive, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class OrderItemDto {
  @IsUUID('4', { message: 'Product ID must be a valid UUID v4' })
  @IsNotEmpty({ message: 'Product ID is required' })
  productId: string;

  @IsNumber({}, { message: 'Quantity must be a number' })
  @IsPositive({ message: 'Quantity must be greater than zero' })
  @IsNotEmpty({ message: 'Quantity is required' })
  quantity: number;
}

export class AddOrderItemsDto {
  @IsUUID('4', { message: 'Order ID must be a valid UUID v4' })
  @IsNotEmpty({ message: 'Order ID is required' })
  orderId: string;

  @IsArray({ message: 'Items must be an array' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  @IsNotEmpty({ message: 'Items list cannot be empty' })
  items: OrderItemDto[];
}
