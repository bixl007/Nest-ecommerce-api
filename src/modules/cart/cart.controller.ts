import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  /**
   * Retrieves the authenticated user's current shopping cart.
   * Creates a new empty cart record if none exists.
   */
  @Get()
  getCart(@CurrentUser() user: User) {
    return this.cartService.getOrCreateCart(user.id);
  }

  /**
   * Adds an item to the shopping cart (performs stock checks).
   */
  @Post('items')
  @HttpCode(HttpStatus.OK)
  addItem(@CurrentUser() user: User, @Body() dto: AddCartItemDto) {
    return this.cartService.addItem(user.id, dto);
  }

  /**
   * Updates the quantity of a specific item in the cart (performs stock checks).
   */
  @Patch('items/:id')
  updateItem(
    @CurrentUser() user: User,
    @Param('id') itemId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cartService.updateItem(user.id, itemId, dto);
  }

  /**
   * Removes a specific item from the shopping cart.
   */
  @Delete('items/:id')
  removeItem(@CurrentUser() user: User, @Param('id') itemId: string) {
    return this.cartService.removeItem(user.id, itemId);
  }

  /**
   * Empties the user's cart.
   */
  @Delete()
  @HttpCode(HttpStatus.OK)
  clearCart(@CurrentUser() user: User) {
    return this.cartService.clearCart(user.id);
  }
}
