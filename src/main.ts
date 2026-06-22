import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global pipe for DTO validation and query transformation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true, // Enables automatic transformation of query parameters to their DTO class structures and types
    })
  );

  // Configure Swagger OpenAPI Document Options
  const config = new DocumentBuilder()
    .setTitle('E-Commerce API')
    .setDescription(
      'A production-grade, highly performant NestJS E-Commerce Backend API ' +
      'complete with PostgreSQL, TypeORM migrations, Category/Product catalogs, ' +
      'pessimistic lock inventory checkouts, shopping cart management, user address listings, ' +
      'wishlists, order fulfillment tracking, and role-based access controls.'
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter your JWT access token to authenticate request operations.',
        in: 'header',
      },
      'JWT-auth', // Identifier reference utilized by @ApiBearerAuth() decorator
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();

