import Link from 'next/link';
import { desc, lt } from 'drizzle-orm';
import { addTodoAction, deleteTodoAction } from './actions';
import { getDb } from './drizzle';
import { todos } from './schema';
import { parseId } from './input';

const pageSize = 50;

export default async function TodoList({ searchParams }: PageProps<'/db'>) {
  const params = await searchParams;
  const before = parseId(params.before);
  const invalid = params.invalid === '1';
  // The primary key supports both the range scan and the ordering.
  const rows = await getDb()
    .select({ id: todos.id, content: todos.content })
    .from(todos)
    .where(before ? lt(todos.id, before) : undefined)
    .orderBy(desc(todos.id))
    .limit(pageSize + 1);
  const page = rows.slice(0, pageSize);

  return (
    <main>
      <h1>Todo List</h1>
      <p>
        Anyone can add or delete items. This shared demo resets every ten
        minutes.
      </p>
      <form action={addTodoAction}>
        <label>
          New todo <input name="content" maxLength={255} required />
        </label>{' '}
        <button type="submit">Add Todo</button>
      </form>
      {invalid && (
        <p role="alert">Enter a nonblank todo of up to 255 characters.</p>
      )}
      <form action={deleteTodoAction}>
        <ul>
          {page.map((todo) => (
            <li key={todo.id}>
              {todo.content}{' '}
              <button type="submit" name="id" value={todo.id}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </form>
      {!page.length && <p>No todos on this page.</p>}
      <nav>
        {before && <Link href="/db">Newest</Link>}{' '}
        {rows.length > pageSize && (
          <Link href={`/db?before=${page[pageSize - 1].id}`}>Older</Link>
        )}
      </nav>
    </main>
  );
}
