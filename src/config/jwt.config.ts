import { registerAs } from '@nestjs/config';

// Namespace JWT configuration options under 'jwt' to avoid conflicts with database or app keys.
// Short expiration is set for the Access Token (15m) to reduce window of exposure if a token is leaked,
// while a longer expiration (7d) is set for the Refresh Token to allow smooth sessions.
export default registerAs('jwt', () => ({
  accessTokenSecret: process.env.JWT_ACCESS_SECRET || 'super-secret-access-key-12345!',
  accessTokenExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  refreshTokenSecret: process.env.JWT_REFRESH_SECRET || 'super-secret-refresh-key-67890!',
  refreshTokenExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
}));
