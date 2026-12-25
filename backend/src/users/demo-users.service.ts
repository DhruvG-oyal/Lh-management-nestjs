import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';

// One demo user per role. The frontend sends every club's booking to
// faculty@lnmiit.ac.in, so the demo mentor must use that email.
const DEMO_USERS = [
  { email: 'gsec@example.com', role: 'gsec' },
  { email: 'faculty@lnmiit.ac.in', role: 'facultyMentor' },
  { email: 'registrar@example.com', role: 'assistantRegistrar' },
  { email: 'admin@example.com', role: 'systemAdministrator' },
  { email: 'guard@example.com', role: 'guard' },
];

// Creates the demo users, but only if DEMO_PASSWORD is set. To change their
// password, change DEMO_PASSWORD and restart the app.
@Injectable()
export class DemoUsersService implements OnApplicationBootstrap {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly config: ConfigService,
  ) {}

  // Runs after every onModuleInit, so the users table already exists.
  async onApplicationBootstrap() {
    const password = this.config.get<string>('DEMO_PASSWORD');
    if (!password) return;

    const hashedPassword = await bcrypt.hash(password, 10);
    for (const { email, role } of DEMO_USERS) {
      await this.pool.query(
        `INSERT INTO users (email, password, role) VALUES ($1, $2, $3)
         ON CONFLICT (email) DO UPDATE SET password = $2, role = $3`,
        [email, hashedPassword, role],
      );
    }
    console.log('Demo users are ready');
  }
}
