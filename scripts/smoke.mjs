// Integration test for an isolated local instance. Adds and removes a temporary todo.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const port = process.argv[2] ?? '3000';
assert.match(port, /^\d+$/);
const origin = 'http://127.0.0.1:' + port;
const request = (path, init = {}) =>
  fetch(origin + path, {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
    ...init,
  });
async function html(path, init) {
  const res = await request(path, init);
  assert.equal(res.status, 200, path);
  const body = await res.text();
  assert.doesNotMatch(body, /data-dgst=/);
  return body;
}
async function submit(path, index, fields) {
  const page = await html(path);
  const action = [...page.matchAll(/name="(\$ACTION_ID_\w+)"/g)][index];
  assert.ok(action, 'Missing action for ' + path);
  const body = new FormData();
  body.set(action[1], '');
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  const res = await request(path, {
    method: 'POST',
    headers: { origin },
    body,
  });
  const result = await res.text();
  assert.ok([200, 303].includes(res.status), path + ' returned ' + res.status);
  return result;
}
assert.equal((await request('/health')).status, 204);
const home = await html('/');
assert.match(home, /Random Pokemon/);
assert.ok(!process.env.CRON_SECRET || !home.includes(process.env.CRON_SECRET));
const css = home.match(/href="(\/_next\/static\/[^"]+\.css)"/);
assert.ok(css);
assert.equal((await request(css[1])).status, 200);
assert.equal((await request('/protected')).status, 307);
assert.match(
  await html('/protected', { headers: { cookie: 'protected=1' } }),
  /demo cookie/
);
assert.equal((await request('/db/clear', { method: 'POST' })).status, 401);

const item = 'smoke-' + randomUUID();
await submit('/db', 0, { content: item });
const page = await html('/db');
const row = page.match(new RegExp('<li>' + item + '.*?value="(\\d+)"'));
assert.ok(row, 'New todo must appear immediately');
assert.ok((page.match(/<li>/g) ?? []).length <= 50);
if (page.includes('>Older</a>')) {
  const next = page.match(/href="(\/db\?before=\d+)"/)[1];
  const older = await html(next);
  assert.match(older, /<li>/);
  assert.ok(!older.includes(item));
}
await submit('/db', 1, { id: row[1] });
assert.ok(
  !(await html('/db')).includes(item),
  'Deleted todo should disappear immediately'
);

const timestamp = (body) => Number(body.match(/generatedAt\\?":(\d+)/)?.[1]);
const previous = timestamp(await html('/isr'));
assert.ok(previous);
const refreshed = await submit('/isr', 0, {});
assert.ok(timestamp(refreshed) > previous, 'Manual ISR refresh failed');

const stream = await request('/streaming');
let contents = '';
let firstChunk = '';
for await (const chunk of stream.body) {
  contents += Buffer.from(chunk).toString();
  firstChunk ||= contents;
}
assert.ok(!firstChunk.includes('Data loaded after 5 seconds'));
for (let i = 1; i <= 5; i++)
  assert.ok(contents.includes('Data loaded after ' + i + ' second'));
console.log(
  'Passed readiness, static assets, cookie routing, cleanup guard, todos, ISR and streaming.'
);
