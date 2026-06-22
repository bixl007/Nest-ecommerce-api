import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  Index,
  JoinColumn,
} from 'typeorm';
import { Product } from '../../products/entities/product.entity';

// We index 'slug' since e-commerce routing relies heavily on SEO-friendly URL slugs,
// and searching by slug is a very frequent read operation.
@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  // The unique slug is generated from the name (e.g. "Home Appliances" -> "home-appliances")
  // to ensure SEO-friendly URL matching and avoid database lookup via numeric IDs.
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  // Hierarchical categories are implemented using an adjacency list model.
  // This self-referencing relationship allows categories to have nested subcategories.
  // If parentId is null, the category is a top-level root category.
  @Column({ type: 'uuid', nullable: true })
  parentId: string | null;

  // The parent category (e.g. "Laptops" parent is "Computers").
  // onDelete: 'SET NULL' ensures that if a parent category is deleted,
  // its child subcategories are not cascade deleted, but rather promoted to top-level.
  @ManyToOne(() => Category, (category) => category.children, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'parentId' })
  parent: Category | null;

  // The collection of child subcategories nested under this category.
  @OneToMany(() => Category, (category) => category.parent)
  children: Category[];

  // Bi-directional relationship to Products. A category can contain multiple products.
  @OneToMany(() => Product, (product) => product.category)
  products: Product[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
