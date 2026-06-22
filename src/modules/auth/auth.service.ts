import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Registers a new user. Throws a ConflictException if the email is already registered.
   */
  async register(dto: RegisterDto) {
    const userExists = await this.usersService.findByEmail(dto.email);
    if (userExists) {
      throw new ConflictException('A user with this email address already exists');
    }

    return this.usersService.create(dto);
  }

  /**
   * Log in an existing user.
   * Compares the password using bcrypt, generates new token pairs, hashes and saves the refresh token.
   */
  async login(dto: LoginDto) {
    // Find the user, explicitly including the password column for authentication
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Compare input password with DB hash
    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Generate tokens
    const tokens = await this.generateTokens(user.id, user.email);

    // Securely hash the refresh token before saving to database
    const hashedRefreshToken = await bcrypt.hash(tokens.refreshToken, 10);
    await this.usersService.updateRefreshToken(user.id, hashedRefreshToken);

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      ...tokens,
    };
  }

  /**
   * Refreshes the short-lived access token using a valid, active refresh token.
   */
  async refresh(refreshToken: string) {
    try {
      // Decode and verify the refresh token. If expired/tampered, this will throw.
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get<string>('jwt.refreshTokenSecret'),
      });

      // Find the user with their refresh token hash
      const user = await this.usersService.findByIdWithRefreshToken(payload.sub);
      if (!user || !user.refreshTokenHash) {
        throw new UnauthorizedException('Access denied: Invalid session or user');
      }

      // Match the provided refresh token against the stored hash
      const isTokenMatch = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!isTokenMatch) {
        throw new UnauthorizedException('Access denied: Token verification failed');
      }

      // Generate a new token pair
      const tokens = await this.generateTokens(user.id, user.email);

      // Update the stored refresh token hash with the new one
      const hashedRefreshToken = await bcrypt.hash(tokens.refreshToken, 10);
      await this.usersService.updateRefreshToken(user.id, hashedRefreshToken);

      return tokens;
    } catch (error) {
      // Any JWT signature or expiration verification error defaults to 401 Unauthorized
      throw new UnauthorizedException('Session expired or invalid refresh token');
    }
  }

  /**
   * Log out a user by invalidating their refresh token hash in the database.
   */
  async logout(userId: string): Promise<void> {
    await this.usersService.updateRefreshToken(userId, null);
  }

  /**
   * Helper utility to sign an Access Token and a Refresh Token in parallel.
   */
  private async generateTokens(userId: string, email: string) {
    const payload = { sub: userId, email };

    const [accessToken, refreshToken] = await Promise.all([
      // Access token (short-lived)
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.accessTokenSecret')!,
        expiresIn: this.configService.get<string>('jwt.accessTokenExpiresIn') as any,
      }),
      // Refresh token (long-lived)
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.refreshTokenSecret')!,
        expiresIn: this.configService.get<string>('jwt.refreshTokenExpiresIn') as any,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }
}
