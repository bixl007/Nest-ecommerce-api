import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
import { OrderStatus } from '../enums/order.enum';

export class CheckoutDto {
  @IsUUID('4', { message: 'Address ID must be a valid UUID v4' })
  @IsNotEmpty({ message: 'Address ID is required' })
  addressId: string;

  @IsOptional()
  @IsString()
  paymentMethod?: string = 'COD';
}

export class UpdateStatusDto {
  @IsEnum(OrderStatus, {
    message: 'Status must be one of: pending, shipped, delivered, cancelled',
  })
  @IsNotEmpty({ message: 'Status is required' })
  status: OrderStatus;
}
