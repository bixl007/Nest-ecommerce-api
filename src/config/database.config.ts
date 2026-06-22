import { registerAs } from '@nestjs/config';

// registerAs allows us to group and namespace our configuration options under 'database'.
// This enforces structural type safety and lets us inject the config using ConfigService.
export default registerAs('database', () => ({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: process.env.DATABASE_PORT ? parseInt(process.env.DATABASE_PORT, 10) : 5432,
  username: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'yourpassword',
  database: process.env.DATABASE_NAME || 'ecommerce_db',
}));
