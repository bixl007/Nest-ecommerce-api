import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { ProductVariant } from '../products/entities/product-variant.entity';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepository: Repository<CartItem>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
  ) {}

  /**
   * Fetches the user's active shopping cart. If no cart exists, automatically initializes one.
   */
  async getOrCreateCart(userId: string): Promise<Cart> {
    let cart = await this.cartRepository.findOne({
      where: { userId },
      relations: {
        items: {
          variant: {
            product: true,
            inventory: true,
          },
        },
      },
    });

    if (!cart) {
      cart = this.cartRepository.create({ userId, items: [] });
      cart = await this.cartRepository.save(cart);
    }

    return cart;
  }

  /**
   * Adds a variant item to the user's cart.
   * Performs real-time inventory validation to ensure requested quantity is in stock.
   */
  async addItem(userId: string, dto: AddCartItemDto): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const { variantId, quantity } = dto;

    // Load the product variant and its inventory records.
    const variant = await this.variantRepository.findOne({
      where: { id: variantId },
      relations: { inventory: true, product: true },
    });

    if (!variant) {
      throw new NotFoundException(`Product variant '${variantId}' not found`);
    }

    if (!variant.inventory) {
      throw new BadRequestException('Inventory details for this variant are missing');
    }

    // Check if the item already exists in the cart.
    const existingItem = cart.items.find((item) => item.variantId === variantId);
    const newQuantity = existingItem ? existingItem.quantity + quantity : quantity;

    // Real-time stock verification. Available stock = quantity - reservedQuantity.
    const availableStock = variant.inventory.quantity - variant.inventory.reservedQuantity;
    if (availableStock < newQuantity) {
      throw new BadRequestException(
        `Cannot add ${quantity} item(s) of variant '${variant.name}' to cart. Only ${availableStock} item(s) are available in stock.`,
      );
    }

    if (existingItem) {
      existingItem.quantity = newQuantity;
      await this.cartItemRepository.save(existingItem);
    } else {
      const newItem = this.cartItemRepository.create({
        cartId: cart.id,
        variantId,
        quantity,
      });
      await this.cartItemRepository.save(newItem);
    }

    // Return the refreshed cart entity.
    return this.getOrCreateCart(userId);
  }

  /**
   * Updates the quantity of an item already in the cart (verifies stock limits).
   */
  async updateItem(
    userId: string,
    itemId: string,
    dto: UpdateCartItemDto,
  ): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items.find((i) => i.id === itemId);

    if (!item) {
      throw new NotFoundException(`Cart item '${itemId}' not found in your cart`);
    }

    // Load current inventory levels.
    const variant = await this.variantRepository.findOne({
      where: { id: item.variantId },
      relations: { inventory: true },
    });

    if (!variant || !variant.inventory) {
      throw new BadRequestException('Inventory validation details are missing');
    }

    const availableStock = variant.inventory.quantity - variant.inventory.reservedQuantity;
    if (availableStock < dto.quantity) {
      throw new BadRequestException(
        `Cannot update quantity to ${dto.quantity}. Only ${availableStock} item(s) are available in stock.`,
      );
    }

    item.quantity = dto.quantity;
    await this.cartItemRepository.save(item);

    return this.getOrCreateCart(userId);
  }

  /**
   * Removes a specific item from the cart.
   */
  async removeItem(userId: string, itemId: string): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items.find((i) => i.id === itemId);

    if (!item) {
      throw new NotFoundException(`Cart item '${itemId}' not found in your cart`);
    }

    await this.cartItemRepository.remove(item);
    return this.getOrCreateCart(userId);
  }

  /**
   * Purges all items from the user's cart.
   */
  async clearCart(userId: string): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    if (cart.items.length > 0) {
      await this.cartItemRepository.remove(cart.items);
    }
    return this.getOrCreateCart(userId);
  }
}
