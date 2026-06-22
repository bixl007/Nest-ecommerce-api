import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Custom parameter decorator to extract the logged-in User from the request context.
 * In a guarded route, the Passport JWT strategy attaches the user to request.user.
 * Usage in a controller: @Get('profile') getProfile(@CurrentUser() user: User)
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
