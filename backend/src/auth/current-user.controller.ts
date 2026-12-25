import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtUser } from './current-user.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

// The frontend calls this on page load to check if the user is logged in.
@Controller('api/user')
export class CurrentUserController {
  @Get()
  @UseGuards(JwtAuthGuard)
  getCurrentUser(@CurrentUser() user: JwtUser) {
    return { user };
  }
}
