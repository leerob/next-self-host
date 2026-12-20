import { cacheLife } from 'next/cache';
import { parseCatalog } from './catalog';

async function getCatalog() {
  'use cache';
  try {
    const response = await fetch('https://api.vercel.app/pokemon', {
      signal: AbortSignal.timeout(3000),
      redirect: 'error',
    });
    if (!response.ok) throw new Error('Catalog unavailable');
    const catalog = parseCatalog(await response.json());
    cacheLife('hours');
    return catalog;
  } catch {
    // Allow offline builds and retry soon instead of caching a failure for hours.
    cacheLife({ revalidate: 10, expire: 600 });
    console.warn('Pokemon catalog unavailable');
    return [];
  }
}

export async function randomPokemon(limit: 100 | 151) {
  const catalog = await getCatalog();
  return catalog[Math.floor(Math.random() * limit)] ?? null;
}
