import { SignIn } from '@clerk/nextjs';
import Link from 'next/link';
import { AmbientBubbles } from '@/components/shared/AmbientBubbles';

const HAS_CLERK = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_')
);

export default function SignInPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background p-4 overflow-hidden">
      <AmbientBubbles />
      <div className="relative z-10 flex flex-col items-center">
        {HAS_CLERK ? (
          <SignIn />
        ) : (
        <div className="max-w-md rounded-2xl border bg-card p-6 text-center shadow-lg space-y-3">
          <h1 className="text-lg font-bold">Clerk Login Not Configured Yet</h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Add <code className="rounded bg-muted px-1">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{' '}
            <code className="rounded bg-muted px-1">CLERK_SECRET_KEY</code> to{' '}
            <code className="rounded bg-muted px-1">.env.local</code> to activate Clerk authentication.
          </p>
          <Link
            href="/"
            className="inline-flex rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
          >
            Back to Smart Office
          </Link>
        </div>
        )}
      </div>
    </div>
  );
}
