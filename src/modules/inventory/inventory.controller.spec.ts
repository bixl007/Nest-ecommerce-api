import { Test, TestingModule } from '@nestjs/testing';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

describe('InventoryController', () => {
  let controller: InventoryController;
  let service: InventoryService;

  const mockInventoryService = {
    findByVariantId: jest.fn(),
    updateStock: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InventoryController],
      providers: [
        {
          provide: InventoryService,
          useValue: mockInventoryService,
        },
      ],
    }).compile();

    controller = module.get<InventoryController>(InventoryController);
    service = module.get<InventoryService>(InventoryService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('updateStock', () => {
    it('should delegate stock update request to the service', async () => {
      const dto = { quantity: 10 };
      const expectedResult = { id: 'inv-123', variantId: 'var-1', quantity: 10, reservedQuantity: 0 };
      mockInventoryService.updateStock.mockResolvedValue(expectedResult);

      const result = await controller.updateStock('var-1', dto);

      expect(mockInventoryService.updateStock).toHaveBeenCalledWith('var-1', dto);
      expect(result).toEqual(expectedResult);
    });
  });
});
