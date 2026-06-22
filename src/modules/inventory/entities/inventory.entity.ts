import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { ProductVariant } from '../../products/entities/product-variant.entity';

@Entity('inventory')
export class Inventory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  variantId: string;

  // The total physical stock available for sale.
  @Column({ type: 'int', default: 0 })
  quantity: number;

  // Stock that is reserved in active checkouts or unpaid orders.
  // Net available stock is calculated as: quantity - reservedQuantity.
  @Column({ type: 'int', default: 0 })
  reservedQuantity: number;

  // One-to-One connection back to the ProductVariant.
  // onDelete: 'CASCADE' ensures deleting a variant deletes its inventory ledger.
  @OneToOne(() => ProductVariant, (variant) => variant.inventory, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'variantId' })
  variant: ProductVariant;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
