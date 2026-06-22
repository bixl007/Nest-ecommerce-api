import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CheckoutDto, UpdateStatusDto } from './dto/order.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../users/enums/role.enum';
import { User } from '../users/entities/user.entity';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /**
   * Place an order from the items currently in the user's shopping cart.
   */
  @Post('checkout')
  @HttpCode(HttpStatus.CREATED)
  checkout(@CurrentUser() user: User, @Body() dto: CheckoutDto) {
    return this.ordersService.checkout(user.id, dto);
  }

  /**
   * Retrieves the order history for the authenticated user.
   */
  @Get()
  findAll(@CurrentUser() user: User) {
    return this.ordersService.findAll(user.id);
  }

  /**
   * Retrieves details of a specific order (verifies user ownership).
   */
  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id') id: string) {
    return this.ordersService.findOne(user.id, id);
  }

  /**
   * Cancels a pending order and replenishes inventory stock levels.
   */
  @Patch(':id/cancel')
  cancel(@CurrentUser() user: User, @Param('id') id: string) {
    return this.ordersService.cancelOrder(user.id, id);
  }

  /**
   * Admin-only endpoint to update order and payment statuses.
   */
  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateStatusDto) {
    return this.ordersService.updateStatus(id, dto);
  }
}
