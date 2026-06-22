import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Custom decorator to mark endpoints as public.
 * When applied to a route or a controller, the JwtAuthGuard will skip validation.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
