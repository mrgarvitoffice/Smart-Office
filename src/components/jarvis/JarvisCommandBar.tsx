'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface JarvisCommandBarProps {
  placeholder?: string;
  onSubmit: (prompt: string) => void | Promise<void>;
  onWakeJarvis?: (initialUtterance?: string) => void;
  disabled?: boolean;
  variant?: 'hero' | 'floating';
  className?: string;
  showWakeWord?: boolean;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function JarvisCommandBar({
  placeholder = 'Ask Office AI to create slides, docs, or spreadsheets...',
  onSubmit,
  onWakeJarvis,
  disabled,
  variant = 'hero',
  className,
  showWakeWord = true,
}: JarvisCommandBarProps) {
  const [value, setValue] = useState('');
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [wakeWordActive, setWakeWordActive] = useState(false);
  const [mounted, setMounted] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setMounted(true);
    return () => {
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const speechSupported =
    mounted &&
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

  const micSupported =
    mounted &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia || speechSupported);

  const startGroqVoiceRecording = async () => {
    if (listening) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setListening(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      startWebSpeech(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 400) return;
        setTranscribing(true);
        try {
          const fd = new FormData();
          fd.append('file', blob, 'voice.webm');
          const res = await fetch('/api/voice', { method: 'POST', body: fd });
          if (res.ok) {
            const data = (await res.json()) as { text?: string };
            if (data.text) {
              setValue(data.text);
            }
          }
        } finally {
          setTranscribing(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
      setWakeWordActive(false);
    } catch {
      if (speechSupported) startWebSpeech(false);
    }
  };

  const startWebSpeech = (wakeMode: boolean) => {
    if (!speechSupported) return;
    const SpeechCtor =
      ((window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as new () => SpeechRecognitionLike;

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      setWakeWordActive(false);
      return;
    }

    const rec = new SpeechCtor();
    rec.continuous = wakeMode;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      const transcript = last?.[0]?.transcript || '';
      if (wakeMode) {
        const lower = transcript.toLowerCase();
        const wakeTriggers = ['hey office', 'office ai', 'hey jarvis', 'jarvis'];
        let matchedTrigger = '';
        let wakeIdx = -1;
        for (const trig of wakeTriggers) {
          const idx = lower.indexOf(trig);
          if (idx !== -1) {
            wakeIdx = idx;
            matchedTrigger = trig;
            break;
          }
        }
        if (wakeIdx !== -1) {
          const command = transcript.slice(wakeIdx + matchedTrigger.length).trim();
          rec.stop();
          setListening(false);
          setWakeWordActive(false);
          if (onWakeJarvis) {
            onWakeJarvis(command || undefined);
          } else if (command) {
            setValue(command);
          }
        }
      } else {
        setValue(transcript);
      }
    };
    rec.onerror = () => {
      setListening(false);
      setWakeWordActive(false);
    };
    rec.onend = () => {
      setListening(false);
      setWakeWordActive(false);
    };
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
    setWakeWordActive(wakeMode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    setValue('');
    await onSubmit(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'relative flex border bg-card/95 backdrop-blur-md transition-all focus-within:ring-2 focus-within:ring-indigo-500/60',
        variant === 'hero'
          ? 'flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-2 rounded-2xl p-3 sm:p-2.5 shadow-xl shadow-indigo-500/10 border-indigo-500/25'
          : 'flex-row items-center gap-2 rounded-2xl px-3 py-1.5 shadow-lg shadow-black/10 border-border',
        className
      )}
    >
      <div
        className={cn(
          'flex items-center gap-2.5 min-w-0',
          variant === 'hero' ? 'w-full sm:flex-1' : 'flex-1'
        )}
      >
        <div
          className={cn(
            'flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm',
            variant === 'hero' ? 'h-8 w-8 sm:h-9 sm:w-9' : 'h-8 w-8'
          )}
        >
          <Sparkles className="h-4 w-4" />
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={
            transcribing
              ? 'Transcribing voice...'
              : listening && !wakeWordActive
                ? 'Listening... tap mic to send'
                : placeholder
          }
          disabled={disabled || transcribing}
          className={cn(
            'min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground',
            variant === 'hero' ? 'text-sm sm:text-base px-0.5 sm:px-1' : 'text-xs px-1'
          )}
        />
      </div>

      <div
        className={cn(
          'flex items-center shrink-0 gap-1.5',
          variant === 'hero'
            ? 'justify-between sm:justify-end w-full sm:w-auto pt-2 sm:pt-0 border-t border-border/50 sm:border-t-0'
            : ''
        )}
      >
        {variant === 'hero' && (
          <span className="sm:hidden inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground pl-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
            Slides · Word · Sheets · Image
          </span>
        )}

        <div className="flex items-center gap-1.5 ml-auto">
          {showWakeWord && speechSupported && (
            <Button
              type="button"
              variant={wakeWordActive ? 'default' : 'ghost'}
              size="xs"
              onClick={() => startWebSpeech(true)}
              title='Toggle "Hey Office" voice wake listener'
              className={cn(
                'hidden sm:inline-flex rounded-full text-[11px]',
                wakeWordActive && 'bg-indigo-600 text-white animate-pulse'
              )}
            >
              {wakeWordActive ? 'Listening "Hey Office"...' : 'Hey Office'}
            </Button>
          )}

          {micSupported && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={transcribing}
              onClick={() => void startGroqVoiceRecording()}
              title={listening ? 'Stop recording' : 'Voice command'}
              className={cn(
                'h-8 w-8 rounded-xl',
                listening && !wakeWordActive && 'text-red-500 bg-red-500/10 animate-pulse'
              )}
            >
              {transcribing ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              ) : listening ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>
          )}

          <Button
            type="submit"
            aria-label="Run prompt"
            disabled={disabled || transcribing || !value.trim()}
            size={variant === 'hero' ? 'sm' : 'xs'}
            className={cn(
              'rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 shrink-0 shadow-sm',
              variant === 'hero' && 'sm:h-9 sm:px-4'
            )}
          >
            <Send className="h-3.5 w-3.5" />
            {variant === 'hero' && <span>Run</span>}
          </Button>
        </div>
      </div>
    </form>
  );
}
