// Sequential loopback requests to a running production server. Includes body download.
const [port = '3000', path = '/', count = '50'] = process.argv.slice(2);
if (
  !/^\d+$/.test(port) ||
  !['/', '/isr', '/db'].includes(path) ||
  !/^\d+$/.test(count) ||
  +count < 1
)
  throw Error('Usage: node scripts/bench.mjs PORT /|/isr|/db COUNT');
const samples = [];
let bytes = 0;
for (let i = -3; i < +count; i++) {
  const start = performance.now();
  const res = await fetch('http://127.0.0.1:' + port + path, {
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  });
  const body = await res.text();
  const duration = performance.now() - start;
  if (
    !res.ok ||
    !body.includes(
      { '/': 'Random Pokemon', '/db': 'Todo List', '/isr': 'ISR Demo' }[path]
    ) ||
    body.includes('NEXT_HTTP_ERROR_FALLBACK') ||
    body.includes('data-dgst=')
  )
    throw Error('Unexpected response ' + res.status);
  if (i >= 0) {
    samples.push(duration);
    bytes += Buffer.byteLength(body);
  }
}
samples.sort((a, b) => a - b);
const percentile = (p) =>
  +samples[Math.ceil(samples.length * p) - 1].toFixed(2);
console.log({
  port,
  path,
  count,
  p50ms: percentile(0.5),
  p95ms: percentile(0.95),
  avgBytes: Math.round(bytes / samples.length),
});
