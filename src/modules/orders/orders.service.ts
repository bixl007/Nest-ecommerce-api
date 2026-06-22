import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { Cart } from '../cart/entities/cart.entity';
import { CartItem } from '../cart/entities/cart-item.entity';
import { Address } from '../addresses/entities/address.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { ProductVariant } from '../products/entities/product-variant.entity';
import { CheckoutDto, UpdateStatusDto } from './dto/order.dto';
import { OrderStatus, PaymentStatus } from './enums/order.enum';

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Address)
    private readonly addressRepository: Repository<Address>,
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
  ) {}

  /**
   * Processes a checkout transaction.
   * Converts the user's active cart into a confirmed order.
   * Utilizes database locks and TypeORM transaction wrappers to ensure stock integrity.
   */
  async checkout(userId: string, dto: CheckoutDto): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      // 1. Load active cart with items and variant pricing details.
      const cart = await manager.findOne(Cart, {
        where: { userId },
        relations: {
          items: {
            variant: true,
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        throw new BadRequestException('Your shopping cart is empty');
      }

      // 2. Validate and load shipping address, verifying user ownership.
      const address = await manager.findOne(Address, {
        where: { id: dto.addressId, userId },
      });
      if (!address) {
        throw new NotFoundException(`Shipping address with ID '${dto.addressId}' not found`);
      }

      // 3. Snapshot address details to prevent future modifications from corrupting history.
      const addressSnapshot = {
        fullName: address.fullName,
        phone: address.phone,
        streetAddress: address.streetAddress,
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
        country: address.country,
      };

      let totalPrice = 0;
      const variantIds = cart.items.map((i) => i.variantId);

      // 4. Pessimistic Write Lock: Load and lock inventory records for all variants in the cart.
      // This blocks concurrent checkout requests on the same variants, preventing double-selling.
      const inventoryRecords = await manager
        .createQueryBuilder(Inventory, 'inventory')
        .setLock('pessimistic_write')
        .where('inventory.variantId IN (:...variantIds)', { variantIds })
        .getMany();

      // Convert to a quick lookup map
      const inventoryMap = new Map(inventoryRecords.map((r) => [r.variantId, r]));

      // 5. Verify stock availability and deduct quantities.
      for (const item of cart.items) {
        const inventory = inventoryMap.get(item.variantId);
        if (!inventory) {
          throw new BadRequestException(`Inventory ledger for variant '${item.variantId}' is missing`);
        }

        const availableStock = inventory.quantity - inventory.reservedQuantity;
        if (availableStock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for item '${item.variant.name}'. Requested ${item.quantity}, only ${availableStock} available.`,
          );
        }

        // Deduct physical stock
        inventory.quantity -= item.quantity;
        await manager.save(Inventory, inventory);

        // Sum checkout total
        totalPrice += Number(item.variant.price) * item.quantity;
      }

      // 6. Create the Order entity.
      const order = manager.create(Order, {
        userId,
        totalPrice,
        shippingAddress: addressSnapshot,
        status: OrderStatus.PENDING,
        paymentMethod: dto.paymentMethod || 'COD',
        paymentStatus: PaymentStatus.UNPAID,
      });

      const savedOrder = await manager.save(Order, order);

      // 7. Create and bind OrderItems with snapshot prices.
      const orderItems = cart.items.map((cartItem) => {
        return manager.create(OrderItem, {
          orderId: savedOrder.id,
          variantId: cartItem.variantId,
          quantity: cartItem.quantity,
          price: cartItem.variant.price,
        });
      });

      await manager.save(OrderItem, orderItems);

      // 8. Clear the shopping cart.
      await manager.delete(CartItem, { cartId: cart.id });

      // Return the saved order with relations populated.
      const result = await manager.findOne(Order, {
        where: { id: savedOrder.id },
        relations: { items: { variant: { product: true } } },
      });
      return result!;
    });
  }

  /**
   * Lists the order history for the specified user.
   */
  async findAll(userId: string): Promise<Order[]> {
    return this.orderRepository.find({
      where: { userId },
      relations: { items: { variant: { product: true } } },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Retrieves details of a specific order, verifying ownership.
   */
  async findOne(userId: string, id: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id, userId },
      relations: { items: { variant: { product: true } } },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID '${id}' not found`);
    }

    return order;
  }

  /**
   * Cancels a pending order and replenishes stock levels.
   */
  async cancelOrder(userId: string, id: string): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id, userId },
        relations: { items: true },
      });

      if (!order) {
        throw new NotFoundException(`Order with ID '${id}' not found`);
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new BadRequestException(`Cannot cancel order. Only PENDING orders can be cancelled (current status: ${order.status})`);
      }

      order.status = OrderStatus.CANCELLED;
      await manager.save(Order, order);

      // Replenish variant inventory stocks
      for (const item of order.items) {
        if (item.variantId) {
          const inventory = await manager
            .createQueryBuilder(Inventory, 'inventory')
            .setLock('pessimistic_write')
            .where('inventory.variantId = :variantId', { variantId: item.variantId })
            .getOne();

          if (inventory) {
            inventory.quantity += item.quantity;
            await manager.save(Inventory, inventory);
          }
        }
      }

      const result = await manager.findOne(Order, {
        where: { id: order.id },
        relations: { items: { variant: { product: true } } },
      });
      return result!;
    });
  }

  /**
   * Admin-only endpoint to update order status.
   */
  async updateStatus(id: string, dto: UpdateStatusDto): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: { items: true },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID '${id}' not found`);
    }

    order.status = dto.status;

    // Automatically mark payment as PAID if order is marked as DELIVERED in COD scenario
    if (order.status === OrderStatus.DELIVERED && order.paymentMethod === 'COD') {
      order.paymentStatus = PaymentStatus.PAID;
    }

    return this.orderRepository.save(order);
  }
}
