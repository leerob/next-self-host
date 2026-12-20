import { NextResponse, type NextRequest } from 'next/server';

// Intentionally user-controlled. This demonstrates routing, not authentication.
export function proxy(request: NextRequest) {
  if (request.cookies.get('protected')?.value !== '1') {
    return NextResponse.redirect(new URL('/', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: '/protected' };
