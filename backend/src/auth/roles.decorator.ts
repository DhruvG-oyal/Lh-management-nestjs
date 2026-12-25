import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

// @Roles('gsec') only puts a label on the route. RolesGuard reads the label.
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
