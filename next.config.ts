import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  cacheComponents: true,
  partialPrefetching: true,
  // Optional storage adapters for forks. See "Custom cache storage" in the README.
  // cacheHandlers: { default: require.resolve('./use-cache-handler.mjs') },
  // cacheHandler: require.resolve('./incremental-cache-handler.mjs'),
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '32kb' } },
  images: {
    // To try a custom service, configure loader: 'custom' and loaderFile: './image-loader.ts'.
    localPatterns: [],
    maximumRedirects: 0,
    maximumResponseBody: 10_000_000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/photo-1488590528505-98d2b5aba04b',
        search: '',
      },
    ],
  },
  // Nginx handles compression and forwards streamed responses unbuffered.
  compress: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Content-Security-Policy',
            value:
              "base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
