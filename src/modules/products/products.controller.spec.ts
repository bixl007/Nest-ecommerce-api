import { Test, TestingModule } from '@nestjs/testing';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { ProductSortBy, SortOrder } from './dto/get-products-query.dto';

describe('ProductsController', () => {
  let controller: ProductsController;
  let service: ProductsService;

  const mockProductsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    findBySlug: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        {
          provide: ProductsService,
          useValue: mockProductsService,
        },
      ],
    }).compile();

    controller = module.get<ProductsController>(ProductsController);
    service = module.get<ProductsService>(ProductsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should successfully delegate creation to the service', async () => {
      const dto = {
        name: 'Keyboard',
        variants: [{ sku: 'KEY-1', name: 'Mechanical', price: 99.99 }],
      };
      const expectedResult = { id: 'prod-123', name: 'Keyboard', slug: 'keyboard', variants: [] };
      mockProductsService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(dto);

      expect(mockProductsService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findAll', () => {
    it('should pass query parameters DTO to productsService.findAll', async () => {
      const query = {
        search: 'Mouse',
        page: 1,
        limit: 10,
        sortBy: ProductSortBy.CREATED_AT,
        sortOrder: SortOrder.DESC,
      };

      const expectedResponse = { data: [], meta: { totalItems: 0, itemCount: 0, itemsPerPage: 10, totalPages: 0, currentPage: 1 } };
      mockProductsService.findAll.mockResolvedValue(expectedResponse);

      const result = await controller.findAll(query);

      expect(mockProductsService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(expectedResponse);
    });
  });
});
