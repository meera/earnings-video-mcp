import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';

export type D1Database = ReturnType<typeof drizzle<typeof schema>>;

/**
 * Create a Drizzle database instance from D1 binding
 */
export function createDb(d1: D1Database['_']['client']) {
  return drizzle(d1, { schema });
}

export { schema };
