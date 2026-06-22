import { Test, TestingModule } from '@nestjs/testing';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { UserRole } from '../users/enums/role.enum';

describe('AdminController', () => {
  let controller: AdminController;
  let service: AdminService;

  const mockAdminService = {
    getDashboardStats: jest.fn(),
    listAllUsers: jest.fn(),
    updateUserRole: jest.fn(),
    listAllOrders: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        {
          provide: AdminService,
          useValue: mockAdminService,
        },
      ],
    }).compile();

    controller = module.get<AdminController>(AdminController);
    service = module.get<AdminService>(AdminService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getStats', () => {
    it('should delegate dashboard statistics fetch to service', async () => {
      mockAdminService.getDashboardStats.mockResolvedValue({ totalRevenue: 100 });

      const result = await controller.getStats();

      expect(mockAdminService.getDashboardStats).toHaveBeenCalled();
      expect(result).toEqual({ totalRevenue: 100 });
    });
  });

  describe('updateUserRole', () => {
    it('should delegate user role promotion to service', async () => {
      mockAdminService.updateUserRole.mockResolvedValue({ id: 'user-uuid', role: UserRole.ADMIN });

      const result = await controller.updateUserRole('user-uuid', { role: UserRole.ADMIN });

      expect(mockAdminService.updateUserRole).toHaveBeenCalledWith('user-uuid', UserRole.ADMIN);
      expect(result).toEqual({ id: 'user-uuid', role: UserRole.ADMIN });
    });
  });
});
