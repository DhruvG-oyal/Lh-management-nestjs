import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';
import { CreateBookingDto } from './bookings.dto';
import { rowsToCamelCase } from './case-converter';

@Injectable()
export class BookingsService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  // bookedBy comes from the JWT, never from the request body, so nobody can
  // make a booking in someone else's name.
  async createRequest(booking: CreateBookingDto, bookedBy: string) {
    const { ltNumber, startDate, endDate, startTime, endTime } = booking;
    const { reason, clubName, avSupport, facultyMentorEmail, pdf } = booking;

    if (!ltNumber || !startDate || !endDate || !reason || !clubName || !avSupport || !facultyMentorEmail) {
      throw new BadRequestException({ success: false, msg: 'Missing required booking fields' });
    }

    const parsedStart = new Date(startDate);
    const parsedEnd = new Date(endDate);
    if (Number.isNaN(parsedStart.getTime()) || Number.isNaN(parsedEnd.getTime())) {
      throw new BadRequestException({ success: false, msg: 'Invalid start or end date' });
    }
    if (parsedEnd <= parsedStart) {
      throw new BadRequestException({ success: false, msg: 'End time must be after start time' });
    }

    // Always send UTC to the database (see database.module.ts).
    const startUtc = parsedStart.toISOString();
    const endUtc = parsedEnd.toISOString();

    // A transaction needs one fixed connection, so take one from the pool.
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      // Find active bookings of the same hall that overlap, and lock those rows
      // until COMMIT or ROLLBACK. This gives a friendly message in the normal
      // case. A booking that anyone rejected is dead, so it doesn't block the
      // hall (same rule as the EXCLUDE constraint). If no row exists yet there is nothing to lock, so the EXCLUDE
      // constraint in the database is the final protection.
      const conflictResult = await client.query(
        `SELECT * FROM bookings
         WHERE lt_number = $1
           AND start_date <= $2
           AND end_date >= $3
           AND faculty_status <> 'rejected'
           AND assistant_registrar_status <> 'rejected'
           AND (av_support = 'no' OR system_administrator_status <> 'rejected')
         FOR UPDATE`,
        [ltNumber, endUtc, startUtc],
      );

      const existing = conflictResult.rows[0];
      if (existing) {
        await client.query('ROLLBACK');

        const fullyApproved =
          existing.faculty_status === 'approved' &&
          existing.assistant_registrar_status === 'approved' &&
          (existing.av_support === 'no' || existing.system_administrator_status === 'approved');

        const state = fullyApproved ? 'Booked' : 'Requested';
        return { success: false, msg: `LT Already ${state} by ${existing.club_name}` };
      }

      await client.query(
        `INSERT INTO bookings
           (lt_number, start_date, end_date, start_time, end_time, reason, club_name, booked_by, av_support, faculty_mentor_email, pdf)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [ltNumber, startUtc, endUtc, startTime, endTime, reason, clubName, bookedBy, avSupport, facultyMentorEmail, pdf || null],
      );

      await client.query('COMMIT');
      return { success: true, msg: 'Successfully Made Request for an LT' };
    } catch (error: any) {
      await client.query('ROLLBACK');

      // 23P01: the EXCLUDE constraint found an overlapping active booking.
      if (error.code === '23P01') {
        return { success: false, msg: 'LT Already Requested or Booked for an overlapping time range' };
      }
      // 23514: a CHECK constraint failed.
      if (error.code === '23514') {
        throw new BadRequestException({ success: false, msg: 'End time must be after start time' });
      }
      throw error; // Nest turns unknown errors into a 500 response
    } finally {
      client.release();
    }
  }

  async getRequestsByGsec(email: string) {
    return {
      message: 'successfully fetched all approved requests',
      // Nobody rejected it, and at least one person still has to review it
      pendingRequests: await this.findBookings(
        `booked_by = $1
         AND faculty_status != 'rejected'
         AND assistant_registrar_status != 'rejected'
         AND system_administrator_status != 'rejected'
         AND (
           faculty_status = 'pending'
           OR assistant_registrar_status = 'pending'
           OR (av_support = 'yes' AND system_administrator_status = 'pending')
         )`,
        [email],
      ),
      // Everyone who has to review it approved it
      approvedRequests: await this.findBookings(
        `booked_by = $1
         AND faculty_status = 'approved'
         AND assistant_registrar_status = 'approved'
         AND (av_support = 'no' OR system_administrator_status = 'approved')`,
        [email],
      ),
      // At least one person rejected it
      rejectedRequests: await this.findBookings(
        `booked_by = $1
         AND (
           faculty_status = 'rejected'
           OR assistant_registrar_status = 'rejected'
           OR (av_support = 'yes' AND system_administrator_status = 'rejected')
         )`,
        [email],
      ),
    };
  }

  // The three reviewer lists below follow one pattern: group by my own
  // status, and hide bookings that another reviewer already rejected.

  async getRequestsForFacultyMentor(email: string) {
    const byStatus = (status: string) =>
      this.findBookings(
        `faculty_mentor_email = $1
         AND faculty_status = $2
         AND assistant_registrar_status IN ('pending', 'approved')
         AND (av_support = 'no' OR system_administrator_status IN ('pending', 'approved'))`,
        [email, status],
      );

    return {
      message: 'successfully fetched all pending requests',
      pendingRequests: await byStatus('pending'),
      approvedRequests: await byStatus('approved'),
      rejectedRequests: await byStatus('rejected'),
    };
  }

  async getRequestsForAssistantRegistrar() {
    const byStatus = (status: string) =>
      this.findBookings(
        `assistant_registrar_status = $1
         AND faculty_status IN ('pending', 'approved')
         AND (av_support = 'no' OR system_administrator_status IN ('pending', 'approved'))`,
        [status],
      );

    return {
      message: 'successfully fetched all requests',
      pendingRequests: await byStatus('pending'),
      approvedRequests: await byStatus('approved'),
      rejectedRequests: await byStatus('rejected'),
    };
  }

  async getRequestsForSystemAdministrator() {
    const byStatus = (status: string) =>
      this.findBookings(
        `av_support = 'yes'
         AND system_administrator_status = $1
         AND assistant_registrar_status IN ('pending', 'approved')
         AND faculty_status IN ('pending', 'approved')`,
        [status],
      );

    return {
      message: 'successfully fetched all requests',
      pendingRequests: await byStatus('pending'),
      approvedRequests: await byStatus('approved'),
      rejectedRequests: await byStatus('rejected'),
    };
  }

  async getFullyApprovedRequests() {
    return {
      message: 'successfully fetched all approved requests',
      approvedRequests: await this.findBookings(
        `assistant_registrar_status = 'approved'
         AND faculty_status = 'approved'
         AND (av_support = 'no' OR system_administrator_status = 'approved')`,
      ),
    };
  }

  // `where` is always written in this file, never taken from the user.
  // User values only go through `params` ($1, $2), which stops SQL injection.
  private async findBookings(where: string, params: string[] = []) {
    const result = await this.pool.query(`SELECT * FROM bookings WHERE ${where}`, params);
    return rowsToCamelCase(result.rows);
  }
}
