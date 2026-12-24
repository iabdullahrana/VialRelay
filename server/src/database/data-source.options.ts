import type { DataSourceOptions } from 'typeorm';
import { VIALRELAY_ENTITIES } from './entities/index.js';
import { InitialVialRelaySchema1735060000000 } from './migrations/1735060000000-InitialVialRelaySchema.js';

export function buildDataSourceOptions(databaseUrl?: string): DataSourceOptions {
  const url = databaseUrl ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is required to initialize TypeORM.');
  }

  const isSsl = url.includes('sslmode=require') || process.env.DB_SSL === 'true';

  return {
    type: 'postgres',
    url,
    ssl: isSsl ? { rejectUnauthorized: false } : false,
    entities: VIALRELAY_ENTITIES,
    migrations: [InitialVialRelaySchema1735060000000],
    migrationsTableName: 'typeorm_migrations',
    synchronize: false,
    logging: process.env.DB_LOGGING === 'true' ? ['error', 'warn', 'migration'] : ['error'],
  };
}
