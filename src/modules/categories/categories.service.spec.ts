import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';
import { ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let repository: Repository<Category>;

  // Define a mock repository mapping to capture database interactions.
  const mockCategoryRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: getRepositoryToken(Category),
          useValue: mockCategoryRepository,
        },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
    repository = module.get<Repository<Category>>(getRepositoryToken(Category));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should successfully create a category and auto-generate slug if omitted', async () => {
      const dto = { name: 'Home Electronics' };
      const expectedSlug = 'home-electronics';

      mockCategoryRepository.findOne.mockResolvedValue(null);
      mockCategoryRepository.create.mockImplementation((val) => val);
      mockCategoryRepository.save.mockImplementation((val) => Promise.resolve({ id: 'uuid', ...val }));

      const result = await service.create(dto);

      expect(mockCategoryRepository.findOne).toHaveBeenCalledWith({ where: { slug: expectedSlug } });
      expect(result.slug).toBe(expectedSlug);
      expect(result.name).toBe(dto.name);
    });

    it('should throw ConflictException if slug is already in use', async () => {
      const dto = { name: 'Electronics', slug: 'electronics' };
      mockCategoryRepository.findOne.mockResolvedValue(new Category());

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException if parent category ID does not exist', async () => {
      const dto = { name: 'Laptops', parentId: 'non-existent-id' };
      mockCategoryRepository.findOne.mockResolvedValueOnce(null); // No slug conflict
      mockCategoryRepository.findOne.mockResolvedValueOnce(null); // Parent not found

      await expect(service.create(dto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findTree', () => {
    it('should return only root categories with children pre-loaded', async () => {
      const parent = new Category();
      parent.id = 'parent-1';
      parent.parentId = null;

      const child = new Category();
      child.id = 'child-1';
      child.parentId = 'parent-1';

      parent.children = [child];

      mockCategoryRepository.find.mockResolvedValue([parent, child]);

      const result = await service.findTree();

      expect(result.length).toBe(1);
      expect(result[0].id).toBe('parent-1');
    });
  });

  describe('update', () => {
    it('should throw BadRequestException if setting a category as its own parent', async () => {
      const categoryId = 'cat-1';
      const dto = { parentId: categoryId };

      const existingCategory = new Category();
      existingCategory.id = categoryId;

      mockCategoryRepository.findOne.mockResolvedValueOnce(existingCategory);

      await expect(service.update(categoryId, dto)).rejects.toThrow(BadRequestException);
    });
  });
});
