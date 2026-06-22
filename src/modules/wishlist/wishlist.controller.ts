import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { WishlistService } from './wishlist.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  /**
   * Adds a product to the authenticated user's wishlist.
   */
  @Post(':productId')
  @HttpCode(HttpStatus.OK)
  add(@CurrentUser() user: User, @Param('productId') productId: string) {
    return this.wishlistService.add(user.id, productId);
  }

  /**
   * Retrieves all bookmarked items in the user's wishlist.
   */
  @Get()
  findAll(@CurrentUser() user: User) {
    return this.wishlistService.findAll(user.id);
  }

  /**
   * Removes a product from the user's wishlist.
   */
  @Delete(':productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: User, @Param('productId') productId: string) {
    return this.wishlistService.remove(user.id, productId);
  }
}
