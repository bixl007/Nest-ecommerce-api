import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
  Index,
  JoinColumn,
} from 'typeorm';
import { Product } from './product.entity';
import { Inventory } from '../../inventory/entities/inventory.entity';

@Entity('product_variants')
export class ProductVariant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  productId: string;

  // SKU (Stock Keeping Unit) must be unique system-wide to prevent tracking errors.
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100, unique: true })
  sku: string;

  // The variant name, e.g. "Midnight Black / 256GB"
  @Column({ type: 'varchar', length: 255 })
  name: string;

  // We use PostgreSQL numeric(10, 2) to store monetary figures precisely.
  // Floating point values (like float/double) suffer from rounding errors in calculations.
  @Column({ type: 'numeric', precision: 10, scale: 2 })
  price: number;

  // Many-to-One connection back to the parent Product.
  // onDelete: 'CASCADE' ensures that if a parent product is deleted, all its variants are also deleted.
  @ManyToOne(() => Product, (product) => product.variants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productId' })
  product: Product;

  // One-to-One relationship to physical Inventory.
  // cascade: true ensures that creating/saving a variant automatically creates/updates its inventory.
  @OneToOne(() => Inventory, (inventory) => inventory.variant, {
    cascade: true,
  })
  inventory: Inventory;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
