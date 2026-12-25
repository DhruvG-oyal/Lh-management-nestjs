import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, types } from 'pg';
import { PG_POOL } from './database.constants';
import { SchemaService } from './schema.service';

// Our TIMESTAMP columns don't store a time zone. By default, pg reads them in
// the server's local time, so times moved by 5.5 hours on a server in India.
// The rule is now: always store UTC and always read as UTC.
types.setTypeParser(types.builtins.TIMESTAMP, (value) => new Date(value.replace(' ', 'T') + 'Z'));

// Creates one shared pg Pool. Any service can ask for it with
// @Inject(PG_POOL). @Global means other modules don't need to import this one.
@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new Pool({
          connectionString: config.get<string>('DATABASE_URL'),
          options: '-c timezone=UTC', // makes NOW() in created_at use UTC too
          ssl:
            config.get<string>('NODE_ENV') === 'production'
              ? { rejectUnauthorized: false }
              : false,
        }),
    },
    SchemaService,
  ],
  exports: [PG_POOL],
})
export class DatabaseModule {}
