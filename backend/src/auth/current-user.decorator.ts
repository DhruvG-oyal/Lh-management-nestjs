import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// The data stored inside our JWT.
export interface JwtUser {
  userId: number;
  email: string;
  role: string;
}

// @CurrentUser() is a short way to write req.user inside a controller.
// JwtAuthGuard is what puts the user there.
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): JwtUser =>
    context.switchToHttp().getRequest().user,
);
