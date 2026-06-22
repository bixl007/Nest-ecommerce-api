import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  /**
   * Creates a new category.
   * If a slug is not explicitly provided, it automatically generates one from the category name.
   */
  async create(dto: CreateCategoryDto): Promise<Category> {
    const slug = dto.slug || this.generateSlug(dto.name);
    
    // Ensure the slug is unique across the entire database to avoid router path collisions.
    const existing = await this.categoryRepository.findOne({ where: { slug } });
    if (existing) {
      throw new ConflictException(`Category slug '${slug}' is already in use`);
    }

    const category = this.categoryRepository.create({
      name: dto.name,
      slug,
      description: dto.description || null,
      parentId: dto.parentId || null,
    });

    // Verify parent category exists if parentId is supplied.
    if (dto.parentId) {
      const parent = await this.categoryRepository.findOne({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException(`Parent category with ID '${dto.parentId}' not found`);
      }
      category.parent = parent;
    }

    return this.categoryRepository.save(category);
  }

  /**
   * Retrieves all categories structured in a hierarchical tree.
   * Root categories (parentId is null) are returned, with their subcategories recursively loaded in 'children'.
   */
  async findTree(): Promise<Category[]> {
    // We load all categories from the database. Since e-commerce categories
    // are typically small in count (hundreds at most), loading them all and
    // building the tree in-memory is significantly more performant than making
    // multiple recursive SQL queries.
    const categories = await this.categoryRepository.find({
      relations: { children: true },
      order: { name: 'ASC' },
    });

    // Filter to return only root categories. Their nested subcategories are pre-loaded
    // via TypeORM's 'children' relation.
    return categories.filter((c) => c.parentId === null);
  }

  /**
   * Finds a single category by ID, including its parent and child categories.
   */
  async findOne(id: string): Promise<Category> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: { parent: true, children: true },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID '${id}' not found`);
    }

    return category;
  }

  /**
   * Finds a single category by its slug. Used for SEO-friendly frontend pages.
   */
  async findBySlug(slug: string): Promise<Category> {
    const category = await this.categoryRepository.findOne({
      where: { slug },
      relations: { parent: true, children: true },
    });

    if (!category) {
      throw new NotFoundException(`Category with slug '${slug}' not found`);
    }

    return category;
  }

  /**
   * Updates an existing category. Includes validation to prevent circular trees.
   */
  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);

    if (dto.name) {
      category.name = dto.name;
      // Auto-update slug if name changed but slug wasn't explicitly supplied in update.
      if (!dto.slug) {
        category.slug = this.generateSlug(dto.name);
      }
    }

    if (dto.slug) {
      category.slug = dto.slug;
    }

    // Verify slug uniqueness if it has changed.
    if (dto.name || dto.slug) {
      const duplicate = await this.categoryRepository.findOne({
        where: { slug: category.slug },
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(`Category slug '${category.slug}' is already in use`);
      }
    }

    if (dto.description !== undefined) {
      category.description = dto.description || null;
    }

    // Handle changing the parent category.
    if (dto.parentId !== undefined) {
      if (dto.parentId === null) {
        category.parentId = null;
        category.parent = null;
      } else {
        // Enforce constraint: category cannot be its own parent.
        if (dto.parentId === id) {
          throw new BadRequestException('A category cannot be its own parent');
        }

        // Enforce constraint: parent category must exist.
        const parent = await this.categoryRepository.findOne({
          where: { id: dto.parentId },
        });
        if (!parent) {
          throw new NotFoundException(`Parent category with ID '${dto.parentId}' not found`);
        }

        // Enforce constraint: parent category cannot be a subcategory of the current category.
        // Doing so would disconnect the branch from the tree, causing an infinite loop / orphan tree.
        const isDescendant = await this.isDescendantOf(dto.parentId, id);
        if (isDescendant) {
          throw new BadRequestException(
            'Circular dependency: The selected parent category is a subcategory of the current category',
          );
        }

        category.parentId = dto.parentId;
        category.parent = parent;
      }
    }

    return this.categoryRepository.save(category);
  }

  /**
   * Deletes a category. Subcategories are automatically promoted to root level
   * (since parentId is SET NULL in DB constraints).
   */
  async remove(id: string): Promise<void> {
    const category = await this.findOne(id);
    await this.categoryRepository.remove(category);
  }

  /**
   * In-memory helper to check if a potential parent ID is a descendant of a target category ID.
   * Walks up the hierarchy starting from the potential parent.
   */
  private async isDescendantOf(childId: string, parentIdToFind: string): Promise<boolean> {
    let currentId: string | null = childId;

    while (currentId) {
      const current = await this.categoryRepository.findOne({
        where: { id: currentId },
        select: { id: true, parentId: true },
      });

      if (!current) {
        break;
      }

      if (current.parentId === parentIdToFind) {
        return true;
      }

      currentId = current.parentId;
    }

    return false;
  }

  /**
   * Helper function to convert a standard string into a URL-friendly slug.
   * E.g. "Smart Home Devices & Kits!" -> "smart-home-devices-kits"
   */
  private generateSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // remove all non-word characters except hyphens and spaces
      .replace(/[\s_]+/g, '-')  // replace spaces/underscores with a single hyphen
      .replace(/^-+|-+$/g, ''); // remove leading/trailing hyphens
  }
}
