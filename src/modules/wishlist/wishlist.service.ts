import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WishlistItem } from './entities/wishlist-item.entity';
import { Product } from '../products/entities/product.entity';

@Injectable()
export class WishlistService {
  constructor(
    @InjectRepository(WishlistItem)
    private readonly wishlistRepository: Repository<WishlistItem>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  /**
   * Adds a product to the user's wishlist.
   * Idiomatic handling: returns existing record if product is already bookmarked.
   */
  async add(userId: string, productId: string): Promise<WishlistItem> {
    // 1. Confirm product exists in the catalog.
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });
    if (!product) {
      throw new NotFoundException(`Product with ID '${productId}' not found`);
    }

    // 2. Check for duplicate bookmarks.
    const existing = await this.wishlistRepository.findOne({
      where: { userId, productId },
    });
    if (existing) {
      return existing; // Idempotent success
    }

    const item = this.wishlistRepository.create({
      userId,
      productId,
    });

    return this.wishlistRepository.save(item);
  }

  /**
   * Retrieves all bookmarked items for the specified user.
   */
  async findAll(userId: string): Promise<WishlistItem[]> {
    return this.wishlistRepository.find({
      where: { userId },
      relations: { product: true },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Removes a product from the user's wishlist.
   */
  async remove(userId: string, productId: string): Promise<void> {
    const item = await this.wishlistRepository.findOne({
      where: { userId, productId },
    });

    if (!item) {
      throw new NotFoundException('Product is not present in your wishlist');
    }

    await this.wishlistRepository.remove(item);
  }
}
