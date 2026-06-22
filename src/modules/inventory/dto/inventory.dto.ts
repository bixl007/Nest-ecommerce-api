import { IsInt, IsOptional, Min, NotEquals, ValidateIf } from 'class-validator';

export class UpdateStockDto {
  // Option 1: Set absolute stock quantity. Must be zero or positive.
  @IsOptional()
  @IsInt({ message: 'Quantity must be an integer' })
  @Min(0, { message: 'Quantity cannot be negative' })
  quantity?: number;

  // Option 2: Adjust stock relatively (e.g. +10 to add stock, -5 to subtract stock).
  // Cannot be zero since zero adjustment is a no-op.
  @IsOptional()
  @IsInt({ message: 'Adjustment must be an integer' })
  @NotEquals(0, { message: 'Adjustment cannot be zero' })
  adjustment?: number;
}
