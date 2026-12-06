import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';

const handler = clerkMiddleware();

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  const hasClerkState =
    req.cookies.has('__session') ||
    req.cookies.has('__clerk_db_jwt') ||
    req.cookies.has('__clerk_handshake') ||
    req.nextUrl.searchParams.has('__clerk_handshake') ||
    req.nextUrl.searchParams.has('__clerk_db_jwt') ||
    req.nextUrl.pathname.startsWith('/sign-in');

  if (!hasClerkState) {
    return NextResponse.next();
  }

  return handler(req, event);
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
