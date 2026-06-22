import { Test, TestingModule } from '@nestjs/testing';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { User } from '../users/entities/user.entity';

describe('CartController', () => {
  let controller: CartController;
  let service: CartService;

  const mockCartService = {
    getOrCreateCart: jest.fn(),
    addItem: jest.fn(),
    updateItem: jest.fn(),
    removeItem: jest.fn(),
    clearCart: jest.fn(),
  };

  const mockUser = { id: 'user-uuid' } as User;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CartController],
      providers: [
        {
          provide: CartService,
          useValue: mockCartService,
        },
      ],
    }).compile();

    controller = module.get<CartController>(CartController);
    service = module.get<CartService>(CartService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getCart', () => {
    it('should call cartService.getOrCreateCart with user.id', async () => {
      mockCartService.getOrCreateCart.mockResolvedValue({});

      const result = await controller.getCart(mockUser);

      expect(mockCartService.getOrCreateCart).toHaveBeenCalledWith(mockUser.id);
      expect(result).toEqual({});
    });
  });
});
