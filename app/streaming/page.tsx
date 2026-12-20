import { Suspense } from 'react';
import { connection } from 'next/server';

async function fetchData(id: number) {
  await connection();
  await new Promise((resolve) => setTimeout(resolve, id * 1000));
  return `Data loaded after ${id} second${id > 1 ? 's' : ''}`;
}

async function AsyncDataComponent({ id }: { id: number }) {
  const data = await fetchData(id);
  return (
    <div>
      <h2>Content {id}</h2>
      <p>{data}</p>
    </div>
  );
}

function LoadingCard({ id }: { id: number }) {
  return (
    <div>
      <h2>Content {id}</h2>
      <p>Loading...</p>
    </div>
  );
}

export default function Streaming() {
  return (
    <div>
      <h1>Streaming Demo with Server Components</h1>

      {[1, 2, 3, 4, 5].map((id) => (
        <Suspense key={id} fallback={<LoadingCard id={id} />}>
          <AsyncDataComponent id={id} />
        </Suspense>
      ))}
    </div>
  );
}
