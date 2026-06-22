import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environmental variables manually for the CLI context, since NestJS dependency injection
// is not running when executing TypeORM CLI commands directly in the shell.
dotenv.config({ path: path.join(__dirname, '../../.env') });

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'yourpassword',
  database: process.env.DATABASE_NAME || 'ecommerce_db',
  // Look for all entities dynamically inside the project
  entities: [path.join(__dirname, '../**/*.entity.{ts,js}')],
  // Look for migration files inside the src/database/migrations folder
  migrations: [path.join(__dirname, '/migrations/*.{ts,js}')],
  synchronize: false, // Must be false for production-grade databases
});
