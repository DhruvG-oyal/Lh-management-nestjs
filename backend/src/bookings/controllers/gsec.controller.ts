import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtUser } from '../../auth/current-user.decorator';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { CreateBookingDto } from '../bookings.dto';
import { BookingsService } from '../bookings.service';

@Controller('gsec')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('gsec')
export class GsecController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('makerequest')
  @HttpCode(200) // the booking form only accepts 200, not Nest's default 201
  makeRequest(@Body() body: CreateBookingDto, @CurrentUser() user: JwtUser) {
    return this.bookingsService.createRequest(body, user.email);
  }

  @Get('myapprovedrequests')
  getMyRequests(@CurrentUser() user: JwtUser) {
    return this.bookingsService.getRequestsByGsec(user.email);
  }
}
