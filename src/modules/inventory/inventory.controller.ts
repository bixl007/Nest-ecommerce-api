import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { UpdateStockDto } from './dto/inventory.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../users/enums/role.enum';

@Controller('inventory')
@Roles(UserRole.ADMIN) // Restrict all endpoints in this controller to Admin role by default
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  /**
   * Admin-only endpoint to check the inventory status of a product variant.
   */
  @Get(':variantId')
  findOne(@Param('variantId') variantId: string) {
    return this.inventoryService.findByVariantId(variantId);
  }

  /**
   * Admin-only endpoint to replenish or deduct stock of a product variant.
   */
  @Patch(':variantId/stock')
  updateStock(
    @Param('variantId') variantId: string,
    @Body() dto: UpdateStockDto,
  ) {
    return this.inventoryService.updateStock(variantId, dto);
  }
}
