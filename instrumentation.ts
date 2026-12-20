export function register() {
  if (
    process.env.NEXT_RUNTIME === 'nodejs' &&
    (process.env.CRON_SECRET?.length ?? 0) < 32
  ) {
    console.warn(
      'Set CRON_SECRET to at least 32 characters to enable scheduled cleanup.'
    );
  }
}
