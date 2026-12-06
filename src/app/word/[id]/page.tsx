'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { WordEditor } from '@/components/word/WordEditor';
import { runJarvisOnActiveDocument } from '@/lib/jarvis/runner';

export default function WordEditorPage() {
  const params = useParams<{ id: string }>();
  return (
    <WordEditor
      docId={params.id}
      onExecuteAIPrompt={(prompt, signal) => runJarvisOnActiveDocument(prompt, signal)}
    />
  );
}
