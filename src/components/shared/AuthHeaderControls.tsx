'use client';

import React, { useState } from 'react';
import { ClerkLoading, Show, SignInButton, UserButton } from '@clerk/nextjs';
import { KeyRound, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const CLERK_ENABLED = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_')
);

export function AuthHeaderControls() {
  const [setupOpen, setSetupOpen] = useState(false);

  if (CLERK_ENABLED) {
    return (
      <div className="flex items-center">
        <ClerkLoading>
          <Button variant="outline" size="sm" disabled className="h-8 gap-1.5 px-2.5 text-xs opacity-60">
            <LogIn className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign In</span>
          </Button>
        </ClerkLoading>
        <Show when="signed-out">
          <SignInButton mode="modal">
            <Button variant="outline" size="sm" className="h-8 gap-1.5 px-2.5 text-xs">
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign In</span>
            </Button>
          </SignInButton>
        </Show>
        <Show when="signed-in">
          <UserButton />
        </Show>
      </div>
    );
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setSetupOpen(true)}
        className="h-8 gap-1.5 px-2.5 text-xs"
        title="Sign In"
      >
        <LogIn className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Sign In</span>
      </Button>

      <Dialog open={setupOpen} onOpenChange={setSetupOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-indigo-500" />
              Clerk Authentication Ready
            </DialogTitle>
            <DialogDescription>
              Clerk sign-in UI and route protection are wired and waiting for your Clerk API keys.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs text-muted-foreground">
            <p>
              No Clerk keys were found in <code className="rounded bg-muted px-1 py-0.5">.env.local</code> yet. Add these two environment variables and restart to enable live Sign In &amp; User profiles:
            </p>
            <pre className="rounded-xl border bg-muted/40 p-3 font-mono text-[11px] text-foreground overflow-x-auto">
{`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...`}
            </pre>
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setSetupOpen(false)}>
                OK
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
