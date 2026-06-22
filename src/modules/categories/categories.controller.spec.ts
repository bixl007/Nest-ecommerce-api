import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  let service: CategoriesService;

  // Mock service representation
  const mockCategoriesService = {
    create: jest.fn(),
    findTree: jest.fn(),
    findOne: jest.fn(),
    findBySlug: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: CategoriesService,
          useValue: mockCategoriesService,
        },
      ],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
    service = module.get<CategoriesService>(CategoriesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call service.create with dto', async () => {
      const dto = { name: 'Electronics' };
      const expectedResult = { id: 'uuid', name: 'Electronics', slug: 'electronics' };
      mockCategoriesService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(dto);

      expect(mockCategoriesService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findTree', () => {
    it('should call service.findTree', async () => {
      const expectedTree = [{ id: '1', name: 'Root', children: [] }];
      mockCategoriesService.findTree.mockResolvedValue(expectedTree);

      const result = await controller.findTree();

      expect(mockCategoriesService.findTree).toHaveBeenCalled();
      expect(result).toEqual(expectedTree);
    });
  });
});
