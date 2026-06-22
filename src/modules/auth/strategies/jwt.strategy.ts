import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      // Extract token from 'Authorization: Bearer <JWT_TOKEN>' header
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      // Ensure passport checks expiration; expired tokens will be automatically rejected (401)
      ignoreExpiration: false,
      // Provide the secret key mapped from our namespaced configuration
      secretOrKey: configService.get<string>('jwt.accessTokenSecret')!,
    });
  }

  /**
   * Passport automatically decodes the JWT signature.
   * If signature and expiration are valid, this validate() method runs.
   * Whatever object is returned from here will be attached to Request.user.
   */
  async validate(payload: { sub: string; email: string }) {
    // Find the user in the database to ensure the account is active and has not been deleted
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Session invalid or user not found');
    }
    // Returning the user object makes it accessible to later guards and controllers
    return user;
  }
}
