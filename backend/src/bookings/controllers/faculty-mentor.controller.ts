import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtUser } from '../../auth/current-user.decorator';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { ReviewBookingDto } from '../bookings.dto';
import { BookingsService } from '../bookings.service';
import { ReviewService } from '../review.service';

@Controller('facultyMentor')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('facultyMentor')
export class FacultyMentorController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly reviewService: ReviewService,
  ) {}

  @Get('allrequests')
  getAllRequests(@CurrentUser() user: JwtUser) {
    return this.bookingsService.getRequestsForFacultyMentor(user.email);
  }

  @Put('reviewed')
  review(@Body() body: ReviewBookingDto, @CurrentUser() user: JwtUser) {
    return this.reviewService.review('faculty_status', body, user.email);
  }
}
