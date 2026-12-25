import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { BookingsService } from '../bookings.service';

// "Guard" here means the security guard role, not a NestJS guard.
// Every role can see this list, because the home page shows it.
@Controller('guard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('systemAdministrator', 'assistantRegistrar', 'guard', 'facultyMentor', 'gsec')
export class GuardController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('approvedrequests')
  getApprovedRequests() {
    return this.bookingsService.getFullyApprovedRequests();
  }
}
