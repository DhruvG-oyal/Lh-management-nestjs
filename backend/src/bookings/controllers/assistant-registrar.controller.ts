import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { ReviewBookingDto } from '../bookings.dto';
import { BookingsService } from '../bookings.service';
import { ReviewService } from '../review.service';

@Controller('assistantRegistrar')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('assistantRegistrar')
export class AssistantRegistrarController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly reviewService: ReviewService,
  ) {}

  @Get('allrequests')
  getAllRequests() {
    return this.bookingsService.getRequestsForAssistantRegistrar();
  }

  @Put('reviewed')
  review(@Body() body: ReviewBookingDto) {
    return this.reviewService.review('assistant_registrar_status', body);
  }
}
