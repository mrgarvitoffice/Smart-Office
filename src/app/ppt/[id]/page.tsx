'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { PowerPointEditor } from '@/components/ppt/PowerPointEditor';
import { runJarvisOnActiveDocument } from '@/lib/jarvis/runner';

export default function PptEditorPage() {
  const params = useParams<{ id: string }>();
  return (
    <PowerPointEditor
      docId={params.id}
      onExecuteAIPrompt={(prompt, signal) => runJarvisOnActiveDocument(prompt, signal)}
    />
  );
}
