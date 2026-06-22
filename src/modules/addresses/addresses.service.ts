import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address } from './entities/address.entity';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

@Injectable()
export class AddressesService {
  constructor(
    @InjectRepository(Address)
    private readonly addressRepository: Repository<Address>,
  ) {}

  /**
   * Adds a shipping address for a user.
   * If isDefault is true, resets all other addresses for this user to isDefault = false.
   */
  async create(userId: string, dto: CreateAddressDto): Promise<Address> {
    const address = this.addressRepository.create({
      ...dto,
      userId,
    });

    if (dto.isDefault) {
      await this.resetDefaultsForUser(userId);
    } else {
      // If this is the user's first address, force it to be default
      const count = await this.addressRepository.count({ where: { userId } });
      if (count === 0) {
        address.isDefault = true;
      }
    }

    return this.addressRepository.save(address);
  }

  /**
   * Lists all addresses belonging to the specified user.
   */
  async findAll(userId: string): Promise<Address[]> {
    return this.addressRepository.find({
      where: { userId },
      order: { isDefault: 'DESC', createdAt: 'DESC' }, // Show default address first
    });
  }

  /**
   * Finds a single address record, verifying user ownership.
   */
  async findOne(userId: string, id: string): Promise<Address> {
    const address = await this.addressRepository.findOne({
      where: { id, userId },
    });

    if (!address) {
      throw new NotFoundException(`Address with ID '${id}' not found`);
    }

    return address;
  }

  /**
   * Edits address details. If marked as default, resets other addresses.
   */
  async update(userId: string, id: string, dto: UpdateAddressDto): Promise<Address> {
    const address = await this.findOne(userId, id);

    if (dto.isDefault) {
      await this.resetDefaultsForUser(userId);
    }

    Object.assign(address, dto);

    return this.addressRepository.save(address);
  }

  /**
   * Removes an address. If the deleted address was default, promotes another address if available.
   */
  async remove(userId: string, id: string): Promise<void> {
    const address = await this.findOne(userId, id);
    const wasDefault = address.isDefault;

    await this.addressRepository.remove(address);

    // If we deleted the default address, promote the most recently created one to default
    if (wasDefault) {
      const remaining = await this.addressRepository.findOne({
        where: { userId },
        order: { createdAt: 'DESC' },
      });
      if (remaining) {
        remaining.isDefault = true;
        await this.addressRepository.save(remaining);
      }
    }
  }

  /**
   * Sets isDefault = false for all addresses belonging to the specified user.
   */
  private async resetDefaultsForUser(userId: string): Promise<void> {
    await this.addressRepository.update(
      { userId, isDefault: true },
      { isDefault: false },
    );
  }
}
