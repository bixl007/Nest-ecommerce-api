import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WishlistService } from './wishlist.service';
import { WishlistItem } from './entities/wishlist-item.entity';
import { Product } from '../products/entities/product.entity';
import { NotFoundException } from '@nestjs/common';

describe('WishlistService', () => {
  let service: WishlistService;
  let wishlistRepo: Repository<WishlistItem>;
  let productRepo: Repository<Product>;

  const mockWishlistRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const mockProductRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WishlistService,
        {
          provide: getRepositoryToken(WishlistItem),
          useValue: mockWishlistRepository,
        },
        {
          provide: getRepositoryToken(Product),
          useValue: mockProductRepository,
        },
      ],
    }).compile();

    service = module.get<WishlistService>(WishlistService);
    wishlistRepo = module.get<Repository<WishlistItem>>(getRepositoryToken(WishlistItem));
    productRepo = module.get<Repository<Product>>(getRepositoryToken(Product));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('add', () => {
    it('should throw NotFoundException if product does not exist in catalog', async () => {
      mockProductRepository.findOne.mockResolvedValue(null);

      await expect(service.add('user-uuid', 'prod-uuid')).rejects.toThrow(NotFoundException);
    });

    it('should save a new wishlist item if it is not already bookmarked', async () => {
      const product = new Product();
      mockProductRepository.findOne.mockResolvedValue(product);
      mockWishlistRepository.findOne.mockResolvedValue(null); // not yet bookmarked
      mockWishlistRepository.create.mockImplementation((val) => val);
      mockWishlistRepository.save.mockImplementation((val) => Promise.resolve({ id: 'wish-uuid', ...val }));

      const result = await service.add('user-uuid', 'prod-uuid');

      expect(result.productId).toBe('prod-uuid');
      expect(result.userId).toBe('user-uuid');
      expect(mockWishlistRepository.save).toHaveBeenCalled();
    });
  });
});
