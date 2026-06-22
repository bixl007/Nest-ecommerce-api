import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Inventory } from './entities/inventory.entity';
import { UpdateStockDto } from './dto/inventory.dto';

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
  ) {}

  /**
   * Retrieves the inventory record for a specific variant.
   */
  async findByVariantId(variantId: string): Promise<Inventory> {
    const inventory = await this.inventoryRepository.findOne({
      where: { variantId },
    });

    if (!inventory) {
      throw new NotFoundException(`Inventory ledger for variant '${variantId}' not found`);
    }

    return inventory;
  }

  /**
   * Updates stock level for a variant using absolute assignment or relative adjustment.
   */
  async updateStock(variantId: string, dto: UpdateStockDto): Promise<Inventory> {
    const inventory = await this.findByVariantId(variantId);

    if (dto.quantity !== undefined && dto.adjustment !== undefined) {
      throw new BadRequestException('Cannot provide both quantity and adjustment simultaneously');
    }

    if (dto.quantity === undefined && dto.adjustment === undefined) {
      throw new BadRequestException('Must provide either quantity or adjustment');
    }

    if (dto.quantity !== undefined) {
      // Set absolute quantity.
      // Ensure we don't set physical quantity lower than current reservations.
      if (dto.quantity < inventory.reservedQuantity) {
        throw new BadRequestException(
          `Cannot set quantity to ${dto.quantity} because ${inventory.reservedQuantity} items are currently reserved for pending checkouts`,
        );
      }
      inventory.quantity = dto.quantity;
    }

    if (dto.adjustment !== undefined) {
      const newQuantity = inventory.quantity + dto.adjustment;
      
      // Prevent negative inventory.
      if (newQuantity < 0) {
        throw new BadRequestException(
          `Deduction failed: Stock cannot go below zero (current stock: ${inventory.quantity})`,
        );
      }

      // Ensure we don't reduce physical quantity below reserved quantity.
      if (newQuantity < inventory.reservedQuantity) {
        throw new BadRequestException(
          `Deduction failed: Cannot reduce stock below active reservations (current reservations: ${inventory.reservedQuantity})`,
        );
      }

      inventory.quantity = newQuantity;
    }

    return this.inventoryRepository.save(inventory);
  }

  /**
   * Reserves stock for a variant when it is added to checkout.
   * Decrements available stock but keeps physical quantity intact until payment confirmation.
   */
  async reserveStock(variantId: string, quantityToReserve: number): Promise<Inventory> {
    const inventory = await this.findByVariantId(variantId);

    const availableStock = inventory.quantity - inventory.reservedQuantity;
    if (availableStock < quantityToReserve) {
      throw new BadRequestException(
        `Insufficient stock: requested ${quantityToReserve}, only ${availableStock} available`,
      );
    }

    inventory.reservedQuantity += quantityToReserve;
    return this.inventoryRepository.save(inventory);
  }

  /**
   * Releases reserved stock when an order is cancelled or a checkout expires.
   */
  async releaseReservation(variantId: string, quantityToRelease: number): Promise<Inventory> {
    const inventory = await this.findByVariantId(variantId);

    if (inventory.reservedQuantity < quantityToRelease) {
      inventory.reservedQuantity = 0;
    } else {
      inventory.reservedQuantity -= quantityToRelease;
    }

    return this.inventoryRepository.save(inventory);
  }

  /**
   * Confirms a sale: reduces physical quantity and releases reservation.
   */
  async commitSale(variantId: string, quantityToCommit: number): Promise<Inventory> {
    const inventory = await this.findByVariantId(variantId);

    if (inventory.quantity < quantityToCommit) {
      throw new BadRequestException(
        `Failed to commit sale: requested ${quantityToCommit} but physical quantity is only ${inventory.quantity}`,
      );
    }

    // Deduct from physical stock
    inventory.quantity -= quantityToCommit;
    
    // Deduct from reservations since this is now a completed transaction
    if (inventory.reservedQuantity >= quantityToCommit) {
      inventory.reservedQuantity -= quantityToCommit;
    } else {
      inventory.reservedQuantity = 0;
    }

    return this.inventoryRepository.save(inventory);
  }
}
