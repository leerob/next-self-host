import { cacheLife, cacheTag, updateTag } from 'next/cache';
import { randomPokemon } from '../pokemon';
import { FreshnessTimer } from './timer';

async function revalidateAction() {
  'use server';
  updateTag('featured-pokemon');
}

export default async function ISRDemo() {
  'use cache';
  cacheLife({ revalidate: 10, expire: 3600 });
  cacheTag('featured-pokemon');

  const pokemon = await randomPokemon(151);
  return (
    <main>
      <h1>ISR Demo</h1>
      {pokemon ? (
        <>
          <p>Pokemon ID: {pokemon.id}</p>
          <p>Name: {pokemon.name}</p>
          <p>Types: {pokemon.type.join(', ')}</p>
        </>
      ) : (
        <p>Temporarily unavailable. Try again shortly.</p>
      )}
      <FreshnessTimer generatedAt={Date.now()} />
      <form action={revalidateAction}>
        <button type="submit">Revalidate</button>
      </form>
    </main>
  );
}
