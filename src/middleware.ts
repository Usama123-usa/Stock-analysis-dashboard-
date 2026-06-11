import { NextRequest, NextResponse } from 'next/server';
import { decrypt } from './lib/auth';

// Add paths that don't require authentication
const publicPaths = ['/auth', '/api/auth/login', '/api/auth/signup', '/api/auth/forgot-password'];

export async function middleware(req: NextRequest) {
    const path = req.nextUrl.pathname;
    const isPublicPath = publicPaths.includes(path);

    const cookie = req.cookies.get('session')?.value;
    const session = cookie ? await decrypt(cookie).catch(() => null) : null;

    // 1. Redirect to /auth if not logged in and trying to access a private path
    if (!isPublicPath && !session) {
        return NextResponse.redirect(new URL('/auth', req.nextUrl));
    }

    // 2. Redirect to / if logged in and trying to access /auth
    if (path === '/auth' && session) {
        return NextResponse.redirect(new URL('/', req.nextUrl));
    }

    return NextResponse.next();
}

// Routes Middleware should not run on
export const config = {
    matcher: ['/((?!api/auth|_next/static|_next/image|favicon.ico).*)'],
};
