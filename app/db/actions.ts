'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { getDb } from './drizzle';
import { todos } from './schema';
import { parseContent, parseId } from './input';

export async function addTodoAction(formData: FormData) {
  const content = parseContent(formData.get('content'));
  if (!content) redirect('/db?invalid=1');
  await getDb().insert(todos).values({ content });
  revalidatePath('/db');
  redirect('/db');
}

export async function deleteTodoAction(formData: FormData) {
  const id = parseId(formData.get('id'));
  if (!id) return;
  await getDb().delete(todos).where(eq(todos.id, id));
  revalidatePath('/db');
}
