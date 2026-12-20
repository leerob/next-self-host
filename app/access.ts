import { timingSafeEqual } from 'node:crypto';

export function matchesSecret(
  value: string | undefined,
  secret: string | undefined
) {
  if (!secret || secret.length < 32 || !value || value.length !== secret.length)
    return false;
  const actual = Buffer.from(value);
  const expected = Buffer.from(secret);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
