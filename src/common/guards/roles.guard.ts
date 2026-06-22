import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../../modules/users/enums/role.enum';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  /**
   * canActivate checks if the user possesses the authorization roles required for the handler/controller.
   * Runs after JwtAuthGuard has validated the token and attached the user to request.user.
   */
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(), // Check the endpoint method metadata
      context.getClass(),   // Check the controller class metadata
    ]);

    // If no roles are specified, the endpoint is accessible to any authenticated user
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Guard against requests that are not authenticated
    if (!user || !user.role) {
      throw new ForbiddenException('User authentication details are missing in context');
    }

    // Match required roles against user role
    const hasRole = requiredRoles.includes(user.role);
    if (!hasRole) {
      throw new ForbiddenException('Access denied: You do not have the required permissions');
    }

    return true;
  }
}
