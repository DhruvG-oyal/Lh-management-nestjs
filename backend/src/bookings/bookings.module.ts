import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { BookingsService } from './bookings.service';
import { CleanupService } from './cleanup.service';
import { AssistantRegistrarController } from './controllers/assistant-registrar.controller';
import { CleanupController } from './controllers/cleanup.controller';
import { FacultyMentorController } from './controllers/faculty-mentor.controller';
import { GsecController } from './controllers/gsec.controller';
import { GuardController } from './controllers/guard.controller';
import { SystemAdministratorController } from './controllers/system-administrator.controller';
import { ReviewService } from './review.service';

@Module({
  imports: [AuthModule], // gives JwtAuthGuard its JwtService
  controllers: [
    GsecController,
    FacultyMentorController,
    AssistantRegistrarController,
    SystemAdministratorController,
    GuardController,
    CleanupController,
  ],
  providers: [BookingsService, ReviewService, CleanupService],
})
export class BookingsModule {}
