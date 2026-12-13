import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { DRIZZLE_DB, PG_POOL } from './database.constants';

export type DrizzleDB = NodePgDatabase;

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): Pool => {
        const connectionString = configService.get<string>('DATABASE_URL');
        const isLocal =
          !connectionString ||
          connectionString.includes('localhost') ||
          connectionString.includes('127.0.0.1') ||
          connectionString.includes('@postgres');

        return new Pool({
          connectionString,
          ssl: isLocal ? false : { rejectUnauthorized: false },
        });
      },
    },
    {
      provide: DRIZZLE_DB,
      inject: [PG_POOL],
      useFactory: (pool: Pool): DrizzleDB => drizzle({ client: pool }),
    },
  ],
  exports: [DRIZZLE_DB, PG_POOL],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /** Menutup seluruh koneksi PostgreSQL saat aplikasi berhenti. */
  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
