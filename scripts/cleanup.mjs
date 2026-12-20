import { setTimeout as sleep } from 'node:timers/promises';

const token = process.env.CRON_SECRET;
if (!token || token.length < 32) throw Error('Missing cleanup token');
const interval = 10 * 60_000;
while (true) {
  await sleep(interval - (Date.now() % interval));
  try {
    const response = await fetch('http://web:3000/db/clear', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(20_000),
      redirect: 'error',
    });
    await response.body?.cancel();
    if (!response.ok) throw Error('Cleanup failed');
    console.log('Demo list cleared');
  } catch {
    console.error(
      'Cleanup failed. Will retry at the next ten-minute interval.'
    );
  }
}
