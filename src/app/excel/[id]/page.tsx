'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { ExcelEditor } from '@/components/excel/ExcelEditor';
import { runJarvisOnActiveDocument } from '@/lib/jarvis/runner';

export default function ExcelEditorPage() {
  const params = useParams<{ id: string }>();
  return (
    <ExcelEditor
      docId={params.id}
      onExecuteAIPrompt={(prompt, signal) => runJarvisOnActiveDocument(prompt, signal)}
    />
  );
}
