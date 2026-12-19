import { NextResponse } from 'next/server';
import { auth } from './lib/auth';

export default auth((request) => {
  const { pathname, search } = request.nextUrl;

  // API routes keep their own JSON 401/403 guards; do not redirect them.
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  // Unauthenticated page access goes to the home login with a callback.
  if (!request.auth) {
    const callbackUrl = encodeURIComponent(pathname + (search || ''));
    return NextResponse.redirect(new URL(`/?callbackUrl=${callbackUrl}`, request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/api/v1/internal/:path*', '/internal/:path*'],
};
