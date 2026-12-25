import { Module } from '@nestjs/common';
import { DemoUsersService } from './demo-users.service';
import { UsersService } from './users.service';

@Module({
  providers: [UsersService, DemoUsersService],
  exports: [UsersService], // AuthService needs it
})
export class UsersModule {}
