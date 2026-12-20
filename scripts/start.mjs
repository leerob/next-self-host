import { cp } from 'node:fs/promises';

await Promise.all(
  ['public', '.next/static'].map((path) =>
    cp(path, '.next/standalone/' + path, { recursive: true })
  )
);
process.env.HOSTNAME = process.env.LISTEN_HOST || '127.0.0.1';
await import('../.next/standalone/server.js');
