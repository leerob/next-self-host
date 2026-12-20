import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCatalog } from '../app/catalog.ts';
import { parseId, parseContent } from '../app/db/input.ts';
import { matchesSecret } from '../app/access.ts';

test('only positive serial IDs are accepted', () => {
  for (const id of [
    null,
    ['1'],
    1,
    '0',
    '01',
    '-1',
    ' 1',
    '1e2',
    '1.1',
    '2147483648',
  ]) {
    assert.equal(parseId(id), null);
  }
  assert.equal(parseId('2147483647'), 2147483647);
});

test('todo content is trimmed and fits the form and database', () => {
  for (const text of [null, new Blob(), ' ', 'a\0b', 'a'.repeat(256)]) {
    assert.equal(parseContent(text), null);
  }
  assert.equal(parseContent('  walk dog  '), 'walk dog');
  assert.equal(parseContent('a'.repeat(255)).length, 255);
});

test('cleanup token fails closed', () => {
  const token = 'a'.repeat(64);
  assert.equal(matchesSecret(undefined, undefined), false);
  assert.equal(matchesSecret('short', 'short'), false);
  assert.equal(matchesSecret('é'.repeat(64), token), false);
  assert.equal(matchesSecret('b'.repeat(64), token), false);
  assert.equal(matchesSecret(token, token), true);
});

test('the catalog has ordered IDs and valid display fields', () => {
  const rows = Array.from({ length: 151 }, (_, i) => ({
    id: i + 1,
    name: 'demo',
    type: ['water'],
  }));
  assert.deepEqual(parseCatalog(rows), rows);
  assert.throws(() => parseCatalog(rows.slice(1)));
  for (const change of [
    { id: 2 },
    { name: null },
    { type: [] },
    { type: [null] },
  ]) {
    assert.throws(() =>
      parseCatalog([{ ...rows[0], ...change }, ...rows.slice(1)])
    );
  }
});
