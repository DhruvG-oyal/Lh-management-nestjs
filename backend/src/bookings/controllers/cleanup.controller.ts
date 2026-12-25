import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { CleanupService } from '../cleanup.service';

@Controller('deleteUnwanted')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('systemAdministrator')
export class CleanupController {
  constructor(private readonly cleanupService: CleanupService) {}

  // Lets an admin run the daily cleanup by hand.
  @Get()
  async deleteUnwanted() {
    const count = await this.cleanupService.deleteExpiredBookings();
    return {
      message: count === 0 ? 'No bookings found to delete.' : `${count} bookings deleted`,
    };
  }
}
