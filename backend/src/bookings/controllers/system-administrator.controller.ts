import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { ReviewBookingDto } from '../bookings.dto';
import { BookingsService } from '../bookings.service';
import { ReviewService } from '../review.service';

@Controller('systemAdministrator')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('systemAdministrator')
export class SystemAdministratorController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly reviewService: ReviewService,
  ) {}

  @Get('allrequests')
  getAllRequests() {
    return this.bookingsService.getRequestsForSystemAdministrator();
  }

  @Put('reviewed')
  review(@Body() body: ReviewBookingDto) {
    return this.reviewService.review('system_administrator_status', body);
  }
}
