import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CartService } from './cart.service';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { ProductVariant } from '../products/entities/product-variant.entity';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('CartService', () => {
  let service: CartService;
  let cartRepo: Repository<Cart>;
  let cartItemRepo: Repository<CartItem>;
  let variantRepo: Repository<ProductVariant>;

  const mockCartRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockCartItemRepository = {
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const mockVariantRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        {
          provide: getRepositoryToken(Cart),
          useValue: mockCartRepository,
        },
        {
          provide: getRepositoryToken(CartItem),
          useValue: mockCartItemRepository,
        },
        {
          provide: getRepositoryToken(ProductVariant),
          useValue: mockVariantRepository,
        },
      ],
    }).compile();

    service = module.get<CartService>(CartService);
    cartRepo = module.get<Repository<Cart>>(getRepositoryToken(Cart));
    cartItemRepo = module.get<Repository<CartItem>>(getRepositoryToken(CartItem));
    variantRepo = module.get<Repository<ProductVariant>>(getRepositoryToken(ProductVariant));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getOrCreateCart', () => {
    it('should return existing cart if it exists', async () => {
      const cart = new Cart();
      cart.id = 'cart-uuid';
      mockCartRepository.findOne.mockResolvedValue(cart);

      const result = await service.getOrCreateCart('user-uuid');

      expect(result).toBe(cart);
      expect(mockCartRepository.findOne).toHaveBeenCalledWith({
        where: { userId: 'user-uuid' },
        relations: {
          items: {
            variant: {
              product: true,
              inventory: true,
            },
          },
        },
      });
    });

    it('should create and save a new cart if none exists', async () => {
      mockCartRepository.findOne.mockResolvedValue(null);
      mockCartRepository.create.mockImplementation((val) => val);
      mockCartRepository.save.mockImplementation((val) => Promise.resolve({ id: 'new-cart-uuid', ...val }));

      const result = await service.getOrCreateCart('user-uuid');

      expect(result.id).toBe('new-cart-uuid');
      expect(result.userId).toBe('user-uuid');
      expect(mockCartRepository.save).toHaveBeenCalled();
    });
  });

  describe('addItem', () => {
    it('should throw NotFoundException if variant does not exist', async () => {
      mockCartRepository.findOne.mockResolvedValue(new Cart());
      mockVariantRepository.findOne.mockResolvedValue(null);

      await expect(
        service.addItem('user-uuid', { variantId: 'var-uuid', quantity: 2 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if stock is insufficient', async () => {
      const cart = new Cart();
      cart.items = [];

      const variant = new ProductVariant();
      variant.id = 'var-uuid';
      variant.name = 'Test Variant';
      variant.inventory = {
        id: 'inv-uuid',
        variantId: 'var-uuid',
        quantity: 5,
        reservedQuantity: 4, // only 1 available!
        variant,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockCartRepository.findOne.mockResolvedValue(cart);
      mockVariantRepository.findOne.mockResolvedValue(variant);

      await expect(
        service.addItem('user-uuid', { variantId: 'var-uuid', quantity: 2 }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
