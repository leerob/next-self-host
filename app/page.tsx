import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { randomPokemon } from './pokemon';

async function RandomPokemon() {
  await connection();
  const pokemon = await randomPokemon(100);
  return <p>Random Pokemon: {pokemon?.name ?? 'Temporarily unavailable'}</p>;
}

async function RuntimeValue() {
  await connection();
  return (
    <p>
      Runtime value: <code>{process.env.DEMO_PUBLIC_KEY || 'my-secret'}</code>
    </p>
  );
}

export default function Home() {
  return (
    <main>
      <h1>Next.js Self Hosted Demo</h1>
      <p>
        This demo runs Next.js behind Nginx on Ubuntu, with PostgreSQL in a
        separate container.{' '}
        <a href="https://github.com/leerob/next-self-host">View the code</a>.
      </p>
      <h2>Data Fetching</h2>
      <Suspense fallback={<p>Choosing a Pokémon…</p>}>
        <RandomPokemon />
      </Suspense>
      <p>
        Reload to pick another Pokémon. The server fetches the full list from
        the public API and caches it with <code>use cache</code>. Only the
        selection runs on each request. The rest of this section is prerendered.
      </p>
      <h2>Image Optimization</h2>
      <Image
        src="https://images.unsplash.com/photo-1488590528505-98d2b5aba04b"
        width={240}
        height={160}
        alt="Laptop displaying code"
      />
      <p>
        <a href="https://nextjs.org/docs/app/api-reference/components/image">
          Next.js Image
        </a>{' '}
        resizes the remote photo on the server. The repository also includes a
        custom loader example.
      </p>
      <h2>Streaming</h2>
      <p>
        <Link href="/streaming">Watch five components load</Link> behind
        independent Suspense boundaries. Nginx forwards each chunk as it
        arrives.
      </p>
      <h2>Postgres Database</h2>
      <p>
        <Link href="/db">Try the shared todo list</Link>. Anyone can add or
        delete entries. A scheduled job clears the list every ten minutes.
      </p>
      <h2>Incremental Static Regeneration</h2>
      <p>
        <Link href="/isr">View a cached page</Link>. After ten seconds, a
        request can trigger background regeneration. The button calls{' '}
        <code>updateTag</code> to refresh the selection without discarding the
        cached list.
      </p>
      <h2>Proxy and Cookies</h2>
      <p>
        <a href="/protected">The protected page</a> redirects visitors home
        unless you set <code>protected=1</code> in your browser cookies. This
        demonstrates Proxy redirects. Anyone can set that cookie.
      </p>
      <h2>Server Startup and Environment Variables</h2>
      <p>
        The instrumentation hook checks configuration on startup. This page
        reads <code>DEMO_PUBLIC_KEY</code> at request time. Even a server-only
        variable becomes public when you render it. Try changing this sample
        value without rebuilding. Never use a real credential here.
      </p>
      <Suspense fallback={null}>
        <RuntimeValue />
      </Suspense>
    </main>
  );
}
