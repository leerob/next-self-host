import { revalidatePath } from 'next/cache';
import { matchesSecret } from '../../access';
import { getDb } from '../drizzle';
import { todos } from '../schema';

export async function POST(request: Request) {
  const auth = request.headers.get('authorization');
  if (
    !auth?.startsWith('Bearer ') ||
    !matchesSecret(auth.slice(7), process.env.CRON_SECRET)
  ) {
    return new Response(null, {
      status: 401,
      headers: { 'WWW-Authenticate': 'Bearer' },
    });
  }
  await getDb().delete(todos);
  revalidatePath('/db');
  return Response.json({ message: 'All todos deleted successfully' });
}
