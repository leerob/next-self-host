'use client';

export default function ProtectedPage() {
  return (
    <main>
      <h1>This page is protected by a demo cookie</h1>
      <p>
        Anyone can set this cookie. Keep private data behind server-side
        authorization.
      </p>
      <p>
        Build-time value:{' '}
        <code>{process.env.NEXT_PUBLIC_SAFE_KEY || 'safe-key'}</code>
      </p>
      <p>
        Next.js inlines variables prefixed with <code>NEXT_PUBLIC_</code> in the
        browser bundle.
      </p>
    </main>
  );
}
