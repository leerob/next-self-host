import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

const { DATABASE_URL, APP_DB_PASSWORD } = process.env;
// Compose supplies PG* variables separately so the admin password needs no URL encoding.
if (!DATABASE_URL && !process.env.PGHOST)
  throw Error('Set DATABASE_URL or PGHOST');
const client = postgres(DATABASE_URL, { max: 1, connect_timeout: 5 });
try {
  await migrate(drizzle(client), { migrationsFolder: './app/db/migrations' });
  if (APP_DB_PASSWORD !== undefined) {
    if (!/^[a-f0-9]{64}$/.test(APP_DB_PASSWORD))
      throw Error('Expected a 32-byte hex APP_DB_PASSWORD');
    await client.begin(async (sql) => {
      const [role] =
        await sql`SELECT 1 FROM pg_roles WHERE rolname = 'todo_app'`;
      if (!role) await sql`CREATE ROLE todo_app LOGIN`;
      // PostgreSQL utility commands require literals. Quote with PostgreSQL's format().
      const [statement] =
        await sql`SELECT format('ALTER ROLE todo_app PASSWORD %L', ${APP_DB_PASSWORD}::text) AS query`;
      await sql.unsafe(statement.query);
      await sql`GRANT USAGE ON SCHEMA public TO todo_app`;
      await sql`GRANT SELECT, INSERT, DELETE ON public.todos TO todo_app`;
      await sql`GRANT USAGE ON SEQUENCE public.todos_id_seq TO todo_app`;
    });
  }
  console.log('Migrations complete');
} finally {
  await client.end();
}
