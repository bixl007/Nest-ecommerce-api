import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Category } from '../categories/entities/category.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { GetProductsQueryDto, ProductSortBy } from './dto/get-products-query.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  /**
   * Creates a new product along with its variants and their corresponding inventory ledgers.
   * Leverages TypeORM cascade options to save the complete graph atomically.
   */
  async create(dto: CreateProductDto): Promise<Product> {
    const slug = dto.slug || this.generateSlug(dto.name);

    // Verify slug uniqueness.
    const existingProduct = await this.productRepository.findOne({ where: { slug } });
    if (existingProduct) {
      throw new ConflictException(`Product slug '${slug}' is already in use`);
    }

    // Verify category exists if categoryId is provided.
    let category: Category | null = null;
    if (dto.categoryId) {
      category = await this.categoryRepository.findOne({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new NotFoundException(`Category with ID '${dto.categoryId}' not found`);
      }
    }

    // A product must have at least one variant.
    if (!dto.variants || dto.variants.length === 0) {
      throw new BadRequestException('A product must contain at least one variant');
    }

    const variants: ProductVariant[] = [];

    // Enforce SKU uniqueness across the database before creating records.
    for (const vDto of dto.variants) {
      const existingVariant = await this.variantRepository.findOne({
        where: { sku: vDto.sku },
      });
      if (existingVariant) {
        throw new ConflictException(`SKU '${vDto.sku}' is already in use by another variant`);
      }

      // Check for SKU duplicates within the incoming payload itself.
      const payloadDuplicate = dto.variants.filter((v) => v.sku === vDto.sku).length > 1;
      if (payloadDuplicate) {
        throw new BadRequestException(`Duplicate SKU '${vDto.sku}' detected in payload`);
      }

      // Instantiate the variant entity.
      const variant = new ProductVariant();
      variant.sku = vDto.sku;
      variant.name = vDto.name;
      variant.price = vDto.price;

      // Instantiate and link the corresponding inventory ledger.
      const inventory = new Inventory();
      inventory.quantity = vDto.stock || 0;
      inventory.reservedQuantity = 0;
      
      variant.inventory = inventory;
      variants.push(variant);
    }

    const product = this.productRepository.create({
      name: dto.name,
      slug,
      description: dto.description || null,
      category,
      variants,
    });

    return this.productRepository.save(product);
  }

  /**
   * Retrieves products dynamically using search terms, price boundaries, category subtree scoping,
   * pagination boundaries, and specific sort strategies.
   */
  async findAll(query: GetProductsQueryDto): Promise<{ data: Product[]; meta: any }> {
    const qb = this.productRepository.createQueryBuilder('product');

    // Load necessary relationships. We use leftJoinAndSelect so we can retrieve category
    // information and all variants with their inventory states in a single payload.
    qb.leftJoinAndSelect('product.category', 'category');
    qb.leftJoinAndSelect('product.variants', 'variant');
    qb.leftJoinAndSelect('variant.inventory', 'inventory');

    // Only display active products in public searches.
    qb.andWhere('product.isActive = :isActive', { isActive: true });

    // 1. Text Search Filter (Case-insensitive keyword matches on product name or description)
    if (query.search) {
      qb.andWhere(
        '(product.name ILIKE :search OR product.description ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    // 2. Category Hierarchy Filter
    // Resolves the category scope dynamically to include all child subcategories.
    if (query.categoryId) {
      const categoryIds = await this.getCategorySubtreeIds(query.categoryId);
      qb.andWhere('product.categoryId IN (:...categoryIds)', { categoryIds });
    }

    // 3. Price Range Filter
    // Enforces price boundary logic using subqueries. Checkingpv.price ensures
    // that a product qualifies if AT LEAST ONE variant satisfies the range,
    // while keeping all variants in the loaded relationship intact.
    if (query.minPrice !== undefined) {
      qb.andWhere(
        `EXISTS (SELECT 1 FROM product_variants pv WHERE pv.productId = product.id AND pv.price >= :minPrice)`,
        { minPrice: query.minPrice },
      );
    }
    if (query.maxPrice !== undefined) {
      qb.andWhere(
        `EXISTS (SELECT 1 FROM product_variants pv WHERE pv.productId = product.id AND pv.price <= :maxPrice)`,
        { maxPrice: query.maxPrice },
      );
    }

    // 4. Sorting Strategy
    if (query.sortBy === ProductSortBy.PRICE) {
      // Sort by the cheapest variant price of each product.
      qb.addSelect(
        '(SELECT MIN(pv.price) FROM product_variants pv WHERE pv.productId = product.id)',
        'min_price',
      );
      qb.orderBy('min_price', query.sortOrder);
    } else {
      qb.orderBy(`product.${query.sortBy}`, query.sortOrder);
    }

    // 5. Pagination
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    // take and skip handle correct row count splits when joining One-to-Many relations.
    qb.skip(skip);
    qb.take(limit);

    const [products, totalItems] = await qb.getManyAndCount();
    const totalPages = Math.ceil(totalItems / limit);

    return {
      data: products,
      meta: {
        totalItems,
        itemCount: products.length,
        itemsPerPage: limit,
        totalPages,
        currentPage: page,
      },
    };
  }

  /**
   * Finds a product by its ID.
   */
  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: {
        category: true,
        variants: {
          inventory: true,
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }

    return product;
  }

  /**
   * Finds a product by its SEO slug.
   */
  async findBySlug(slug: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { slug },
      relations: {
        category: true,
        variants: {
          inventory: true,
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with slug '${slug}' not found`);
    }

    return product;
  }

  /**
   * Updates general product attributes.
   * (Variant updates are managed separately via variant/inventory endpoints).
   */
  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);

    if (dto.name) {
      product.name = dto.name;
      if (!dto.slug) {
        product.slug = this.generateSlug(dto.name);
      }
    }

    if (dto.slug) {
      product.slug = dto.slug;
    }

    // Verify slug uniqueness if changed.
    if (dto.name || dto.slug) {
      const duplicate = await this.productRepository.findOne({
        where: { slug: product.slug },
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(`Product slug '${product.slug}' is already in use`);
      }
    }

    if (dto.description !== undefined) {
      product.description = dto.description || null;
    }

    if (dto.isActive !== undefined) {
      product.isActive = dto.isActive;
    }

    if (dto.categoryId !== undefined) {
      if (dto.categoryId === null) {
        product.category = null;
        product.categoryId = null;
      } else {
        const category = await this.categoryRepository.findOne({
          where: { id: dto.categoryId },
        });
        if (!category) {
          throw new NotFoundException(`Category with ID '${dto.categoryId}' not found`);
        }
        product.category = category;
        product.categoryId = dto.categoryId;
      }
    }

    return this.productRepository.save(product);
  }

  /**
   * Deletes a product by ID. Cascade deletion deletes variants and inventory automatically.
   */
  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
  }

  /**
   * Helper function to convert a standard string into a URL-friendly slug.
   */
  private generateSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Helper function to query all subcategories under a specific parent ID recursively.
   * Walks the tree to create a flat list of matching category IDs.
   */
  private async getCategorySubtreeIds(categoryId: string): Promise<string[]> {
    const categoryIds = [categoryId];
    const queue = [categoryId];

    while (queue.length > 0) {
      const currentId = queue.shift();
      const children = await this.categoryRepository.find({
        where: { parentId: currentId },
        select: { id: true },
      });

      for (const child of children) {
        categoryIds.push(child.id);
        queue.push(child.id);
      }
    }

    return categoryIds;
  }
}
