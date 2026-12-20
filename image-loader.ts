'use client';
import type { ImageLoaderProps } from 'next/image';

export default function myImageLoader({
  src,
  width,
  quality,
}: ImageLoaderProps) {
  const url = new URL('https://example.com/optimize');
  url.searchParams.set('src', src);
  url.searchParams.set('w', String(width));
  url.searchParams.set('q', String(quality ?? 75));
  return url.toString();
}
