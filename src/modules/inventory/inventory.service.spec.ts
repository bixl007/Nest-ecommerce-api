import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryService } from './inventory.service';
import { Inventory } from './entities/inventory.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('InventoryService', () => {
  let service: InventoryService;
  let repo: Repository<Inventory>;

  const mockInventoryRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        {
          provide: getRepositoryToken(Inventory),
          useValue: mockInventoryRepository,
        },
      ],
    }).compile();

    service = module.get<InventoryService>(InventoryService);
    repo = module.get<Repository<Inventory>>(getRepositoryToken(Inventory));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('updateStock', () => {
    it('should set absolute quantity correctly', async () => {
      const inventory = new Inventory();
      inventory.variantId = 'var-1';
      inventory.quantity = 5;
      inventory.reservedQuantity = 2;

      mockInventoryRepository.findOne.mockResolvedValue(inventory);
      mockInventoryRepository.save.mockImplementation((val) => Promise.resolve(val));

      const result = await service.updateStock('var-1', { quantity: 10 });

      expect(result.quantity).toBe(10);
      expect(mockInventoryRepository.save).toHaveBeenCalled();
    });

    it('should adjust quantity relatively', async () => {
      const inventory = new Inventory();
      inventory.variantId = 'var-1';
      inventory.quantity = 5;
      inventory.reservedQuantity = 0;

      mockInventoryRepository.findOne.mockResolvedValue(inventory);
      mockInventoryRepository.save.mockImplementation((val) => Promise.resolve(val));

      const result = await service.updateStock('var-1', { adjustment: 5 });

      expect(result.quantity).toBe(10);
    });

    it('should throw BadRequestException if adjustment reduces stock below zero', async () => {
      const inventory = new Inventory();
      inventory.variantId = 'var-1';
      inventory.quantity = 5;
      inventory.reservedQuantity = 0;

      mockInventoryRepository.findOne.mockResolvedValue(inventory);

      await expect(service.updateStock('var-1', { adjustment: -10 })).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if adjustment reduces stock below reserved quantities', async () => {
      const inventory = new Inventory();
      inventory.variantId = 'var-1';
      inventory.quantity = 5;
      inventory.reservedQuantity = 4;

      mockInventoryRepository.findOne.mockResolvedValue(inventory);

      await expect(service.updateStock('var-1', { adjustment: -2 })).rejects.toThrow(BadRequestException);
    });
  });

  describe('reserveStock', () => {
    it('should reserve stock successfully when available', async () => {
      const inventory = new Inventory();
      inventory.quantity = 10;
      inventory.reservedQuantity = 2; // 8 available

      mockInventoryRepository.findOne.mockResolvedValue(inventory);
      mockInventoryRepository.save.mockImplementation((val) => Promise.resolve(val));

      const result = await service.reserveStock('var-1', 5);

      expect(result.reservedQuantity).toBe(7);
    });

    it('should throw BadRequestException if requested stock exceeds available stock', async () => {
      const inventory = new Inventory();
      inventory.quantity = 10;
      inventory.reservedQuantity = 8; // 2 available

      mockInventoryRepository.findOne.mockResolvedValue(inventory);

      await expect(service.reserveStock('var-1', 3)).rejects.toThrow(BadRequestException);
    });
  });
});
