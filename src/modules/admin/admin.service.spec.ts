import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminService } from './admin.service';
import { User } from '../users/entities/user.entity';
import { Order } from '../orders/entities/order.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { UserRole } from '../users/enums/role.enum';
import { NotFoundException } from '@nestjs/common';

describe('AdminService', () => {
  let service: AdminService;
  let userRepo: Repository<User>;
  let orderRepo: Repository<Order>;
  let inventoryRepo: Repository<Inventory>;

  const mockQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    getRawOne: jest.fn().mockResolvedValue({ sum: 250 }),
    getMany: jest.fn().mockResolvedValue([]),
  };

  const mockUserRepository = {
    count: jest.fn().mockResolvedValue(10),
    findAndCount: jest.fn().mockResolvedValue([[], 0]),
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockOrderRepository = {
    count: jest.fn().mockResolvedValue(5),
    findAndCount: jest.fn().mockResolvedValue([[], 0]),
    createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  };

  const mockInventoryRepository = {
    createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Order),
          useValue: mockOrderRepository,
        },
        {
          provide: getRepositoryToken(Inventory),
          useValue: mockInventoryRepository,
        },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
    userRepo = module.get<Repository<User>>(getRepositoryToken(User));
    orderRepo = module.get<Repository<Order>>(getRepositoryToken(Order));
    inventoryRepo = module.get<Repository<Inventory>>(getRepositoryToken(Inventory));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getDashboardStats', () => {
    it('should aggregate counts, compute revenue, and compile alerts list', async () => {
      const result = await service.getDashboardStats();

      expect(mockUserRepository.count).toHaveBeenCalled();
      expect(mockOrderRepository.count).toHaveBeenCalled();
      expect(result.totalUsers).toBe(10);
      expect(result.totalOrders).toBe(5);
      expect(result.totalRevenue).toBe(250);
    });
  });

  describe('updateUserRole', () => {
    it('should successfully update role if user exists', async () => {
      const user = new User();
      user.id = 'user-uuid';
      user.role = UserRole.USER;

      mockUserRepository.findOne.mockResolvedValue(user);
      mockUserRepository.save.mockImplementation((val) => Promise.resolve(val));

      const result = await service.updateUserRole('user-uuid', UserRole.ADMIN);

      expect(result.role).toBe(UserRole.ADMIN);
      expect(mockUserRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if user is missing', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.updateUserRole('non-existent', UserRole.ADMIN)).rejects.toThrow(NotFoundException);
    });
  });
});
