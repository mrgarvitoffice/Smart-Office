'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Hammer,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  classifyPlanRisk,
  isKillPhrase,
  parseMemoryIntent,
  parseVoiceConfirmation,
} from '@/lib/jarvis/safety';
import { cn } from '@/lib/utils';
import { useOfficeStore, type VoiceTurn } from '@/store/office-store';
import type { AppModuleType } from '@/types/documents';

interface JarvisVoiceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialUtterance?: string | null;
  currentModule?: AppModuleType;
  currentTitle?: string;
  onBuildReady: (buildPrompt: string, targetModule: AppModuleType) => void | Promise<void>;
}

type VoicePhase = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'building';

export function JarvisVoiceModal({
  open,
  onOpenChange,
  initialUtterance,
  currentModule,
  currentTitle,
  onBuildReady,
}: JarvisVoiceModalProps) {
  const turns = useOfficeStore((s) => s.voiceTurns);
  const setTurns = useOfficeStore((s) => s.setVoiceTurns);
  const addVoiceTurn = useOfficeStore((s) => s.addVoiceTurn);
  const clearVoiceTurns = useOfficeStore((s) => s.clearVoiceTurns);
  const saveMemoryEnabled = useOfficeStore((s) => s.saveMemoryEnabled);
  const userPreferences = useOfficeStore((s) => s.userPreferences);
  const addUserPreference = useOfficeStore((s) => s.addUserPreference);
  const removeUserPreference = useOfficeStore((s) => s.removeUserPreference);
  const hydratePrivacySettings = useOfficeStore((s) => s.hydratePrivacySettings);

  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [textInput, setTextInput] = useState('');
  const [autoListen, setAutoListen] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastTargetModule, setLastTargetModule] = useState<AppModuleType>(currentModule || 'ppt');
  const [pendingConfirm, setPendingConfirm] = useState<{
    prompt: string;
    targetModule: AppModuleType;
    reason: string;
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const seededInitialRef = useRef<string | null>(null);
  const openRef = useRef(open);
  openRef.current = open;

  const stopAllAudio = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const stopRecordingRaw = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  useEffect(() => {
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        stopAllAudio();
        stopRecordingRaw();
        setAutoListen(false);
        setPhase('idle');
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, phase, pendingConfirm]);

  const buildGreeting = () =>
    currentModule
      ? `Hey! I'm Office AI. Mic stays off until you tap it — your ${currentModule} file "${currentTitle || 'Untitled'}" is open. What should we plan or improve?`
      : `Hey! I'm Office AI. Mic stays off until you tap it — ask anything or describe what presentation, document, or spreadsheet you'd like to build.`;

  useEffect(() => {
    if (!open) {
      stopAllAudio();
      stopRecordingRaw();
      setPhase('idle');
      setPendingConfirm(null);
      seededInitialRef.current = null;
      return;
    }

    void hydratePrivacySettings();

    const existingTurns = useOfficeStore.getState().voiceTurns;
    if (initialUtterance && seededInitialRef.current !== initialUtterance) {
      seededInitialRef.current = initialUtterance;
      setErrorMsg(null);
      void sendTurn(initialUtterance);
    } else if (!initialUtterance && existingTurns.length === 0) {
      const greeting = buildGreeting();
      setTurns([
        { id: `greet_${Date.now()}`, role: 'assistant', content: greeting, timestamp: Date.now() },
      ]);
      void speakReply(greeting, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialUtterance]);

  const speakReply = async (text: string, resumeListeningAfter: boolean) => {
    if (!openRef.current) return;
    if (voiceMuted) {
      if (resumeListeningAfter && autoListen) {
        void startListening();
      } else {
        setPhase('idle');
      }
      return;
    }

    setPhase('speaking');
    stopAllAudio();

    const finishSpeaking = () => {
      if (!openRef.current) return;
      if (resumeListeningAfter && autoListen) {
        void startListening();
      } else {
        setPhase('idle');
      }
    };

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: 'troy' }),
      });

      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('audio/')) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioElRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          finishSpeaking();
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          finishSpeaking();
        };
        await audio.play();
        return;
      }
    } catch {
      // Fallback cleanly to browser SpeechSynthesis
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.04;
        utter.pitch = 1.0;
        utter.onend = finishSpeaking;
        utter.onerror = finishSpeaking;
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Ignore speech synthesis errors
      }
    }
    finishSpeaking();
  };

  const startListening = async () => {
    if (!openRef.current) return;
    stopAllAudio();
    setErrorMsg(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone unavailable in this browser. Type your reply below.');
      setPhase('idle');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!openRef.current) return;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 450) {
          setPhase('idle');
          return;
        }
        setPhase('transcribing');
        try {
          const fd = new FormData();
          fd.append('file', blob, 'voice.webm');
          const res = await fetch('/api/voice', { method: 'POST', body: fd });
          const data = (await res.json()) as { text?: string; message?: string };
          if (!res.ok) {
            setErrorMsg(data.message || 'Voice transcription failed.');
            setPhase('idle');
            return;
          }
          const spoken = (data.text || '').trim();
          if (!spoken) {
            setPhase('idle');
            return;
          }
          await sendTurn(spoken);
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Voice error');
          setPhase('idle');
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setPhase('listening');
    } catch {
      setErrorMsg('Microphone permission denied or unavailable. Type your reply below.');
      setPhase('idle');
    }
  };

  const executeBuildWithPrefs = async (rawPrompt: string, targetMod: AppModuleType) => {
    const finalPrompt =
      saveMemoryEnabled && userPreferences.length > 0
        ? `${rawPrompt}\n\n[User preferences to respect: ${userPreferences.join('; ')}]`
        : rawPrompt;
    setPhase('building');
    onOpenChange(false);
    await onBuildReady(finalPrompt, targetMod);
  };

  const sendTurn = async (userText: string, forceBuild = false) => {
    if (!forceBuild && isKillPhrase(userText)) {
      stopAllAudio();
      stopRecordingRaw();
      setAutoListen(false);
      setPendingConfirm(null);
      setPhase('idle');
      addVoiceTurn({
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: 'Microphone is OFF. Say nothing or type anytime when you want to continue.',
        timestamp: Date.now(),
      });
      return;
    }

    if (!forceBuild && pendingConfirm) {
      const verdict = parseVoiceConfirmation(userText);
      if (verdict === 'confirm') {
        const confirmed = pendingConfirm;
        setPendingConfirm(null);
        await executeBuildWithPrefs(confirmed.prompt, confirmed.targetModule);
        return;
      }
      if (verdict === 'cancel') {
        setPendingConfirm(null);
        const msg = 'Cancelled that build. Tell me what you would like to change instead.';
        addVoiceTurn({ id: `a_${Date.now()}`, role: 'assistant', content: msg, timestamp: Date.now() });
        await speakReply(msg, false);
        return;
      }
    }

    const memIntent = !forceBuild ? parseMemoryIntent(userText) : { action: null, item: '' };
    if (memIntent.action === 'remember') {
      addVoiceTurn({ id: `u_${Date.now()}`, role: 'user', content: userText, timestamp: Date.now() });
      const msg = saveMemoryEnabled
        ? `Remembered preference: "${memIntent.item}". You can view or forget it in Settings.`
        : 'Memory saving is currently paused in Settings -> Privacy & Memory.';
      if (saveMemoryEnabled) addUserPreference(memIntent.item);
      addVoiceTurn({ id: `a_${Date.now()}`, role: 'assistant', content: msg, timestamp: Date.now() });
      await speakReply(msg, false);
      return;
    }
    if (memIntent.action === 'forget') {
      addVoiceTurn({ id: `u_${Date.now()}`, role: 'user', content: userText, timestamp: Date.now() });
      const match = userPreferences.find((p) =>
        p.toLowerCase().includes(memIntent.item.toLowerCase())
      );
      if (match) removeUserPreference(match);
      const msg = match
        ? `Forgot preference "${match}".`
        : `No saved preference matched "${memIntent.item}".`;
      addVoiceTurn({ id: `a_${Date.now()}`, role: 'assistant', content: msg, timestamp: Date.now() });
      await speakReply(msg, false);
      return;
    }

    const existingTurns = useOfficeStore.getState().voiceTurns;
    let nextTurns = existingTurns;
    if (!forceBuild) {
      const userTurn: VoiceTurn = {
        id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        content: userText,
        timestamp: Date.now(),
      };
      addVoiceTurn(userTurn);
      nextTurns = [...existingTurns.slice(-39), userTurn];
    }
    setErrorMsg(null);
    setPhase('thinking');

    try {
      const res = await fetch('/api/jarvis-talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextTurns.map((t) => ({ role: t.role, content: t.content })),
          currentModule,
          currentTitle,
          forceBuild,
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        readyToBuild?: boolean;
        targetModule?: AppModuleType;
        buildPrompt?: string;
        message?: string;
      };

      if (!res.ok) {
        throw new Error(data.message || 'Unable to reach Office AI right now');
      }

      const replyText = data.reply || 'Got it. Ready when you are.';
      const targetMod = data.targetModule || currentModule || 'ppt';
      const bPrompt = data.buildPrompt || nextTurns.map((t) => t.content).join('. ');

      setLastTargetModule(targetMod);

      addVoiceTurn({
        id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content: replyText,
        timestamp: Date.now(),
      });

      if (data.readyToBuild) {
        const risk = classifyPlanRisk(bPrompt);
        if (risk.tier === 'T2') {
          setPendingConfirm({
            prompt: bPrompt,
            targetModule: targetMod,
            reason: risk.reason,
          });
          await speakReply(`Please confirm: ${risk.reason} Say yes or tap Confirm Build.`, false);
          return;
        }
        await speakReply(replyText, false);
        await executeBuildWithPrefs(bPrompt, targetMod);
      } else {
        await speakReply(replyText, autoListen);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Office AI');
      setPhase('idle');
    }
  };

  const handleTextSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed || phase === 'thinking' || phase === 'building') return;
    setTextInput('');
    stopAllAudio();
    await sendTurn(trimmed);
  };

  const handleBuildNow = async () => {
    stopAllAudio();
    stopRecordingRaw();
    const currentTurns = useOfficeStore.getState().voiceTurns;
    if (currentTurns.some((t) => t.role === 'user')) {
      await sendTurn('', true);
    }
  };

  const handleClearMemory = () => {
    stopAllAudio();
    stopRecordingRaw();
    clearVoiceTurns();
    const greeting = buildGreeting();
    setTurns([
      { id: `greet_${Date.now()}`, role: 'assistant', content: greeting, timestamp: Date.now() },
    ]);
    setErrorMsg(null);
    setPhase('idle');
  };

  const micStatusBadge = errorMsg
    ? 'ERROR'
    : phase === 'listening'
      ? 'LISTENING'
      : phase === 'thinking' || phase === 'transcribing' || phase === 'building'
        ? 'THINKING'
        : phase === 'speaking'
          ? 'SPEAKING'
          : autoListen
            ? 'ARMED'
            : 'OFF';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 max-sm:p-0">
        <div className="bg-gradient-to-br from-indigo-600/15 via-card to-violet-600/15 p-4 sm:p-5 border-b rounded-t-2xl sm:rounded-t-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between pr-6 gap-2">
              <span className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-500" />
                Hey Office — Voice & Plan
              </span>
              <div className="flex items-center gap-1.5">
                {turns.some((t) => t.role === 'user') && (
                  <button
                    type="button"
                    onClick={handleClearMemory}
                    className="inline-flex items-center gap-1 rounded-full border bg-background/80 px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                    title="Start fresh conversation"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    New Chat
                  </button>
                )}
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                    micStatusBadge === 'LISTENING'
                      ? 'border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-400'
                      : micStatusBadge === 'ERROR'
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : micStatusBadge === 'OFF'
                          ? 'bg-background/80 text-muted-foreground'
                          : 'border-indigo-500/40 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                  )}
                  title="Explicit microphone state"
                >
                  <Shield className="h-2.5 w-2.5" />
                  MIC: {micStatusBadge}
                </span>
              </div>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Chat or speak naturally to shape ideas. Click Build when ready.
            </DialogDescription>
          </DialogHeader>

          {/* Animated Core Orb */}
          <div className="mt-4 flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                if (phase === 'listening') {
                  stopRecordingRaw();
                } else if (phase === 'speaking') {
                  stopAllAudio();
                  setPhase('idle');
                } else if (phase === 'idle') {
                  void startListening();
                }
              }}
              className={cn(
                'relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-white shadow-lg transition-all',
                phase === 'listening'
                  ? 'bg-red-500 scale-105'
                  : phase === 'speaking'
                    ? 'bg-cyan-600'
                    : phase === 'thinking' || phase === 'transcribing' || phase === 'building'
                      ? 'bg-violet-600'
                      : 'bg-gradient-to-br from-indigo-600 to-violet-600 hover:scale-105'
              )}
              title={phase === 'listening' ? 'Stop & send voice' : 'Tap to speak'}
            >
              {(phase === 'listening' || phase === 'speaking') && (
                <span
                  className={cn(
                    'absolute -inset-1.5 rounded-full opacity-40 animate-ping',
                    phase === 'listening' ? 'bg-red-500' : 'bg-cyan-400'
                  )}
                />
              )}
              {phase === 'thinking' || phase === 'transcribing' || phase === 'building' ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : phase === 'listening' ? (
                <MicOff className="h-7 w-7" />
              ) : (
                <Mic className="h-7 w-7" />
              )}
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-semibold">
                {phase === 'listening'
                  ? 'Listening... tap mic when done'
                  : phase === 'transcribing'
                    ? 'Transcribing...'
                    : phase === 'thinking'
                      ? 'Office AI is thinking...'
                      : phase === 'speaking'
                        ? 'Speaking... (tap mic to interrupt)'
                        : phase === 'building'
                          ? 'Building live on canvas...'
                          : 'Tap mic or type below'}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <label className="flex items-center gap-1 cursor-pointer text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={autoListen}
                    onChange={(e) => setAutoListen(e.target.checked)}
                  />
                  <span>Auto-listen after reply</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (!voiceMuted) stopAllAudio();
                    setVoiceMuted(!voiceMuted);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border bg-background/70 px-2 py-0.5 text-muted-foreground hover:text-foreground"
                >
                  {voiceMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                  {voiceMuted ? 'Muted' : 'Voice On'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Conversation Transcript */}
        <div className="max-h-64 overflow-y-auto p-4 space-y-2.5 bg-background/40">
          {turns.map((t) => (
            <div
              key={t.id}
              className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={cn(
                  'max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed',
                  t.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'border bg-card text-foreground shadow-sm'
                )}
              >
                {t.content}
              </div>
            </div>
          ))}
          {pendingConfirm && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-2">
              <div className="flex items-start gap-2 font-semibold text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>Confirm Large / Destructive Edit</span>
              </div>
              <p className="text-muted-foreground leading-snug">{pendingConfirm.reason}</p>
              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  size="xs"
                  onClick={() => {
                    const c = pendingConfirm;
                    setPendingConfirm(null);
                    void executeBuildWithPrefs(c.prompt, c.targetModule);
                  }}
                  className="bg-amber-600 hover:bg-amber-700 text-white"
                >
                  Confirm Build
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setPendingConfirm(null)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
          {errorMsg && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {errorMsg}
            </p>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Bottom Reply & Build Controls */}
        <div className="border-t bg-card p-3 space-y-2">
          <form onSubmit={handleTextSend} className="flex items-center gap-2">
              <Input
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Reply to Office AI..."
                disabled={phase === 'thinking' || phase === 'building'}
                className="h-9 text-xs"
              />
            <Button
              type="submit"
              size="sm"
              disabled={!textInput.trim() || phase === 'thinking' || phase === 'building'}
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>

          {turns.some((t) => t.role === 'user') && (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
              <span>Target: {lastTargetModule.toUpperCase()}</span>
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={phase === 'thinking' || phase === 'building'}
                onClick={() => void handleBuildNow()}
                className="gap-1.5 border-indigo-500/40 text-indigo-600 dark:text-indigo-300"
              >
                <Hammer className="h-3 w-3" />
                Build Now
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
