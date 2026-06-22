import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../modules/users/enums/role.enum';

export const ROLES_KEY = 'roles';

/**
 * Decorator to define roles permitted on a specific controller or method.
 * Usage: @Roles(UserRole.ADMIN)
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
