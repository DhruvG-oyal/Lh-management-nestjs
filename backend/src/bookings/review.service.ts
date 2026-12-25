import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';
import { ReviewBookingDto } from './bookings.dto';
import { rowToCamelCase } from './case-converter';

// Only these three column names are allowed, so it is safe to put the
// column name directly into the SQL below.
type StatusColumn =
  | 'faculty_status'
  | 'assistant_registrar_status'
  | 'system_administrator_status';

// All three reviewers do the same thing. Only the column they update differs.
@Injectable()
export class ReviewService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  // mentorEmail is passed only for faculty mentors, because each booking
  // belongs to one mentor. The other two roles can review every booking.
  async review(
    statusColumn: StatusColumn,
    { id, action }: ReviewBookingDto,
    mentorEmail?: string,
  ) {
    const bookingResult = await this.pool.query('SELECT * FROM bookings WHERE id = $1', [id]);
    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new NotFoundException({ message: 'Booking not found' });
    }

    if (mentorEmail && booking.faculty_mentor_email !== mentorEmail) {
      throw new ForbiddenException({ message: 'This booking is assigned to another mentor' });
    }

    if (action !== 'approve' && action !== 'reject') {
      throw new BadRequestException({ message: 'Invalid action' });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';
    try {
      const updated = await this.pool.query(
        `UPDATE bookings SET ${statusColumn} = $1 WHERE id = $2 RETURNING *`,
        [newStatus, id],
      );
      return {
        message: `Booking ${newStatus} successfully`,
        booking: rowToCamelCase(updated.rows[0]),
      };
    } catch (error: any) {
      // 23P01: a rejected booking is being approved again, but someone else
      // has taken the hall for that time since then.
      if (error.code === '23P01') {
        throw new ConflictException({ message: 'This hall is already taken for that time' });
      }
      throw error;
    }
  }
}
