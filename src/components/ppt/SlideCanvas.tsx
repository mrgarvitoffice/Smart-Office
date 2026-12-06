'use client';

import dynamic from 'next/dynamic';

export const SlideCanvas = dynamic(() => import('./SlideCanvasStage'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center bg-muted/40 text-xs text-muted-foreground">
      Initializing presentation canvas...
    </div>
  ),
});
