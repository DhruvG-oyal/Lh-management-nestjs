import { Inject, Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';

@Injectable()
export class CleanupService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  // Runs every day at 21:22, and also when an admin calls /deleteUnwanted.
  @Cron('22 21 * * *')
  async deleteExpiredBookings(): Promise<number> {
    const result = await this.pool.query('DELETE FROM bookings WHERE end_date < $1', [
      new Date().toISOString(),
    ]);
    const deletedCount = result.rowCount ?? 0;
    console.log(`${deletedCount} bookings deleted`);
    return deletedCount;
  }
}
