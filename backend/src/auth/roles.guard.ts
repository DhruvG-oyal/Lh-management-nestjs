import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';

// Replaces the old `authorize([...])` middleware: "Is your role allowed?"
// Must run after JwtAuthGuard, because it needs request.user.
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Look for @Roles(...) on the method first, then on the controller.
    const allowedRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const { user } = context.switchToHttp().getRequest();

    // If someone forgets @Roles(...), the route stays closed.
    if (!allowedRoles?.includes(user.role)) {
      throw new ForbiddenException({ message: 'Permission denied' });
    }
    return true;
  }
}
