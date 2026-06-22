import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductsService } from './products.service';
import { Product } from './entities/product.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Category } from '../categories/entities/category.entity';
import { ConflictException, BadRequestException } from '@nestjs/common';
import { ProductSortBy, SortOrder } from './dto/get-products-query.dto';

describe('ProductsService', () => {
  let service: ProductsService;
  let productRepo: Repository<Product>;
  let variantRepo: Repository<ProductVariant>;
  let categoryRepo: Repository<Category>;

  // Mock QueryBuilder setup for mockProductRepository.
  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
  };

  const mockProductRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  };

  const mockVariantRepository = {
    findOne: jest.fn(),
  };

  const mockCategoryRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: getRepositoryToken(Product),
          useValue: mockProductRepository,
        },
        {
          provide: getRepositoryToken(ProductVariant),
          useValue: mockVariantRepository,
        },
        {
          provide: getRepositoryToken(Category),
          useValue: mockCategoryRepository,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
    productRepo = module.get<Repository<Product>>(getRepositoryToken(Product));
    variantRepo = module.get<Repository<ProductVariant>>(getRepositoryToken(ProductVariant));
    categoryRepo = module.get<Repository<Category>>(getRepositoryToken(Category));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should successfully create a product, auto-slugify name, and cascade-save variants with stock', async () => {
      const dto = {
        name: 'Gaming Mouse',
        variants: [
          { sku: 'MOUSE-GM1', name: 'Standard Edition', price: 49.99, stock: 10 },
        ],
      };

      mockProductRepository.findOne.mockResolvedValue(null);
      mockVariantRepository.findOne.mockResolvedValue(null);
      mockProductRepository.create.mockImplementation((val) => val);
      mockProductRepository.save.mockImplementation((val) => Promise.resolve({ id: 'prod-uuid', ...val }));

      const result = await service.create(dto);

      expect(result.name).toBe(dto.name);
      expect(result.slug).toBe('gaming-mouse');
      expect(result.variants.length).toBe(1);
      expect(result.variants[0].sku).toBe('MOUSE-GM1');
      expect(result.variants[0].inventory.quantity).toBe(10);
    });

    it('should throw ConflictException if product slug is already taken', async () => {
      const dto = {
        name: 'Gaming Mouse',
        variants: [{ sku: 'MOUSE-GM1', name: 'Standard', price: 49.99 }],
      };
      mockProductRepository.findOne.mockResolvedValue(new Product());

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should build a query and return paginated data with correct defaults', async () => {
      const queryDto = {
        page: 1,
        limit: 10,
        sortBy: ProductSortBy.CREATED_AT,
        sortOrder: SortOrder.DESC,
      };

      const mockProducts = [new Product(), new Product()];
      mockQueryBuilder.getManyAndCount.mockResolvedValue([mockProducts, 2]);

      const result = await service.findAll(queryDto);

      expect(mockProductRepository.createQueryBuilder).toHaveBeenCalledWith('product');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('product.category', 'category');
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result.data).toEqual(mockProducts);
      expect(result.meta.totalItems).toBe(2);
      expect(result.meta.currentPage).toBe(1);
    });

    it('should apply search criteria if search query is provided', async () => {
      const queryDto = {
        search: 'Keyboard',
      };

      await service.findAll(queryDto);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(product.name ILIKE :search OR product.description ILIKE :search)',
        { search: '%Keyboard%' },
      );
    });
  });
});
