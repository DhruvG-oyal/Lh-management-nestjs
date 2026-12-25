import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from './database.constants';

@Injectable()
export class SchemaService implements OnModuleInit {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  // Nest waits for this before it starts accepting requests, so the tables
  // always exist by the time the first request comes in.
  async onModuleInit() {
    const client = await this.pool.connect();
    console.log('PostgreSQL DB connected successfully');

    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255),
          email VARCHAR(255) NOT NULL UNIQUE,
          password VARCHAR(255) NOT NULL,
          role VARCHAR(50) NOT NULL CHECK (role IN ('systemAdministrator', 'assistantRegistrar', 'guard', 'facultyMentor', 'gsec')),
          reset_token VARCHAR(255),
          reset_token_expiration TIMESTAMP,
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS assistant_registrars (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS faculty_mentors (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          club_name VARCHAR(255) NOT NULL
        );

        CREATE TABLE IF NOT EXISTS gsecs (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          roll_number VARCHAR(100) NOT NULL,
          council_name VARCHAR(255) NOT NULL
        );

        CREATE TABLE IF NOT EXISTS guards (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS system_administrators (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS bookings (
          id SERIAL PRIMARY KEY,
          lt_number INTEGER NOT NULL,
          start_date TIMESTAMP NOT NULL,
          end_date TIMESTAMP NOT NULL,
          start_time VARCHAR(20) NOT NULL,
          end_time VARCHAR(20) NOT NULL,
          reason TEXT NOT NULL,
          club_name VARCHAR(255) NOT NULL,
          booked_by VARCHAR(255) NOT NULL,
          av_support VARCHAR(10) NOT NULL CHECK (av_support IN ('yes', 'no')),
          pdf TEXT,
          faculty_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (faculty_status IN ('pending', 'approved', 'rejected')),
          system_administrator_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (system_administrator_status IN ('pending', 'approved', 'rejected')),
          assistant_registrar_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (assistant_registrar_status IN ('pending', 'approved', 'rejected')),
          faculty_mentor_email VARCHAR(255) NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        );
      `);

      // Rule 1: a booking must end after it starts.
      // Postgres has no "ADD CONSTRAINT IF NOT EXISTS", so the DO block
      // ignores the "already exists" error on later startups.
      await client.query(`
        DO $$
        BEGIN
          ALTER TABLE bookings
            ADD CONSTRAINT bookings_end_after_start CHECK (end_date > start_date);
        EXCEPTION WHEN duplicate_object OR duplicate_table THEN
          NULL;
        END $$;
      `);

      // Makes the overlap check in BookingsService fast.
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_bookings_lt_daterange
          ON bookings (lt_number, start_date, end_date);
      `);

      // Rule 2: two active bookings for the same hall can never overlap.
      // This is the real protection against double-booking. It needs the
      // btree_gist extension, which some hosted databases don't allow.
      let btreeGistAvailable = false;
      try {
        await client.query('CREATE EXTENSION IF NOT EXISTS btree_gist;');
        btreeGistAvailable = true;
      } catch {
        console.warn(
          'btree_gist could not be created, so the database-level ' +
            'double-booking rule is OFF. Simultaneous requests could double-book.',
        );
      }

      if (btreeGistAvailable) {
        await client.query(`
          DO $$
          BEGIN
            ALTER TABLE bookings
              ADD CONSTRAINT no_overlapping_active_bookings
              EXCLUDE USING gist (
                lt_number WITH =,
                tsrange(start_date, end_date, '[]') WITH &&
              )
              WHERE (
                faculty_status <> 'rejected'
                AND assistant_registrar_status <> 'rejected'
                AND (av_support = 'no' OR system_administrator_status <> 'rejected')
              );
          EXCEPTION WHEN duplicate_object OR duplicate_table THEN
            NULL;
          END $$;
        `);
      }

      console.log('Database schema initialized');
    } finally {
      client.release();
    }
  }
}
