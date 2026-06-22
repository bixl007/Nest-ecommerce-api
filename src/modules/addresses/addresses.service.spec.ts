import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AddressesService } from './addresses.service';
import { Address } from './entities/address.entity';
import { NotFoundException } from '@nestjs/common';

describe('AddressesService', () => {
  let service: AddressesService;
  let repo: Repository<Address>;

  const mockAddressRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AddressesService,
        {
          provide: getRepositoryToken(Address),
          useValue: mockAddressRepository,
        },
      ],
    }).compile();

    service = module.get<AddressesService>(AddressesService);
    repo = module.get<Repository<Address>>(getRepositoryToken(Address));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should save a new address and set as default if first address', async () => {
      const dto = {
        fullName: 'John Doe',
        phone: '123456',
        streetAddress: '123 St',
        city: 'City',
        state: 'State',
        postalCode: '12345',
        country: 'Country',
      };

      mockAddressRepository.create.mockImplementation((val) => val);
      mockAddressRepository.count.mockResolvedValue(0); // first address
      mockAddressRepository.save.mockImplementation((val) => Promise.resolve({ id: 'addr-uuid', ...val }));

      const result = await service.create('user-uuid', dto);

      expect(result.isDefault).toBe(true);
      expect(result.userId).toBe('user-uuid');
      expect(mockAddressRepository.save).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException if address does not exist or user does not own it', async () => {
      mockAddressRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('user-uuid', 'addr-uuid')).rejects.toThrow(NotFoundException);
    });
  });
});
