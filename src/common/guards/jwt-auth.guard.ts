import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  /**
   * canActivate determines if a route can be processed.
   * If the route or its controller class is decorated with @Public(), we return true immediately.
   * Otherwise, we fall back to Passport's default JWT validation strategy.
   */
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(), // Check the controller route handler method metadata
      context.getClass(),   // Check the controller class metadata
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }
}
