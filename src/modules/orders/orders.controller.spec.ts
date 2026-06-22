import { Test, TestingModule } from '@nestjs/testing';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { User } from '../users/entities/user.entity';

describe('OrdersController', () => {
  let controller: OrdersController;
  let service: OrdersService;

  const mockOrdersService = {
    checkout: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    cancelOrder: jest.fn(),
    updateStatus: jest.fn(),
  };

  const mockUser = { id: 'user-uuid' } as User;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        {
          provide: OrdersService,
          useValue: mockOrdersService,
        },
      ],
    }).compile();

    controller = module.get<OrdersController>(OrdersController);
    service = module.get<OrdersService>(OrdersService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should call ordersService.findAll with user.id', async () => {
      mockOrdersService.findAll.mockResolvedValue([]);

      const result = await controller.findAll(mockUser);

      expect(mockOrdersService.findAll).toHaveBeenCalledWith(mockUser.id);
      expect(result).toEqual([]);
    });
  });
});
