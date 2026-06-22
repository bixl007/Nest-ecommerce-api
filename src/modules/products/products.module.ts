import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { Product } from './entities/product.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Category } from '../categories/entities/category.entity';
import { CategoriesModule } from '../categories/categories.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, ProductVariant, Category]),
    CategoriesModule, // Allow access to category features
  ],
  providers: [ProductsService],
  controllers: [ProductsController],
  exports: [ProductsService], // Export so Order or Cart modules can check variants/pricing
})
export class ProductsModule {}
