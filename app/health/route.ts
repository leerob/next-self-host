import { connection } from 'next/server';
import { getDb } from '../db/drizzle';
import { todos } from '../db/schema';

export async function GET() {
  await connection();
  try {
    await getDb().select({ id: todos.id }).from(todos).limit(1);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
