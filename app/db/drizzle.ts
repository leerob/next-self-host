import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required at runtime');
  return drizzle(
    postgres(url, {
      max: 8,
      connect_timeout: 5,
      idle_timeout: 30,
      connection: { statement_timeout: 10000 },
    })
  );
}

// Connect lazily so a standalone build never needs database credentials.
const shared = globalThis as typeof globalThis & {
  todoDb?: ReturnType<typeof connect>;
};
export function getDb() {
  return (shared.todoDb ??= connect());
}
