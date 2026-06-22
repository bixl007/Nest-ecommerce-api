import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Order } from '../orders/entities/order.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { UserRole } from '../users/enums/role.enum';
import { OrderStatus } from '../orders/enums/order.enum';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
  ) {}

  /**
   * Compiles dashboard statistics for admin review.
   */
  async getDashboardStats(): Promise<any> {
    const totalUsers = await this.userRepository.count();
    const totalOrders = await this.orderRepository.count();

    // Sum total price of all completed/delivered orders
    const revenueResult = await this.orderRepository
      .createQueryBuilder('order')
      .select('SUM(order.totalPrice)', 'sum')
      .where('order.status = :status', { status: OrderStatus.DELIVERED })
      .getRawOne();
    
    const totalRevenue = Number(revenueResult?.sum || 0);

    // Identify variants running low on stock (net stock < 5)
    const lowStockAlerts = await this.inventoryRepository
      .createQueryBuilder('inventory')
      .leftJoinAndSelect('inventory.variant', 'variant')
      .leftJoinAndSelect('variant.product', 'product')
      .where('inventory.quantity - inventory.reservedQuantity < :threshold', { threshold: 5 })
      .getMany();

    return {
      totalUsers,
      totalOrders,
      totalRevenue,
      lowStockCount: lowStockAlerts.length,
      lowStockAlerts: lowStockAlerts.map((i) => ({
        variantId: i.variantId,
        productName: i.variant?.product?.name,
        variantName: i.variant?.name,
        sku: i.variant?.sku,
        availableStock: i.quantity - i.reservedQuantity,
      })),
    };
  }

  /**
   * Returns a paginated list of all users.
   */
  async listAllUsers(page = 1, limit = 10): Promise<any> {
    const skip = (page - 1) * limit;

    const [users, totalItems] = await this.userRepository.findAndCount({
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
      },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      data: users,
      meta: {
        totalItems,
        itemCount: users.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(totalItems / limit),
        currentPage: page,
      },
    };
  }

  /**
   * Promotes or demotes user authorization levels.
   */
  async updateUserRole(targetUserId: string, role: UserRole): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: targetUserId },
    });

    if (!user) {
      throw new NotFoundException(`User with ID '${targetUserId}' not found`);
    }

    user.role = role;
    return this.userRepository.save(user);
  }

  /**
   * Returns a paginated list of all orders.
   */
  async listAllOrders(page = 1, limit = 10): Promise<any> {
    const skip = (page - 1) * limit;

    const [orders, totalItems] = await this.orderRepository.findAndCount({
      relations: { items: { variant: true } },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      data: orders,
      meta: {
        totalItems,
        itemCount: orders.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(totalItems / limit),
        currentPage: page,
      },
    };
  }
}
