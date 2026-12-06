'use client';

import React from 'react';

interface BubbleSpec {
  size: number;
  left: string;
  top: string;
  duration: string;
  delay: string;
  tint: string;
}

const LIGHT_BUBBLES: BubbleSpec[] = [
  { size: 96, left: '6%', top: '18%', duration: '14s', delay: '0s', tint: 'from-sky-400/35 via-indigo-400/25 to-white/60 dark:from-sky-300/25 dark:via-indigo-200/15 dark:to-white/20' },
  { size: 54, left: '15%', top: '62%', duration: '11s', delay: '-3s', tint: 'from-fuchsia-400/35 via-pink-300/25 to-white/55 dark:from-fuchsia-300/20 dark:via-pink-200/15 dark:to-white/20' },
  { size: 120, left: '82%', top: '14%', duration: '16s', delay: '-5s', tint: 'from-violet-400/35 via-sky-300/25 to-white/60 dark:from-violet-300/25 dark:via-sky-200/15 dark:to-white/20' },
  { size: 68, left: '89%', top: '54%', duration: '12s', delay: '-2s', tint: 'from-cyan-400/35 via-teal-300/25 to-white/55 dark:from-cyan-300/25 dark:via-teal-200/15 dark:to-white/20' },
  { size: 42, left: '28%', top: '82%', duration: '10s', delay: '-4s', tint: 'from-indigo-400/35 via-sky-300/25 to-white/60 dark:from-indigo-300/20 dark:via-sky-200/15 dark:to-white/20' },
  { size: 80, left: '72%', top: '78%', duration: '13s', delay: '-6s', tint: 'from-rose-400/30 via-amber-300/25 to-white/55 dark:from-rose-300/20 dark:via-amber-200/15 dark:to-white/20' },
  { size: 36, left: '52%', top: '12%', duration: '9.5s', delay: '-1.5s', tint: 'from-sky-400/35 via-violet-300/25 to-white/60 dark:from-sky-300/20 dark:via-violet-200/15 dark:to-white/25' },
  { size: 60, left: '42%', top: '44%', duration: '15s', delay: '-7s', tint: 'from-emerald-400/30 via-cyan-300/20 to-white/55 dark:from-emerald-300/20 dark:via-cyan-200/10 dark:to-white/20' },
  { size: 46, left: '93%', top: '84%', duration: '11.5s', delay: '-3.5s', tint: 'from-amber-400/30 via-rose-300/25 to-white/55 dark:from-amber-200/20 dark:via-rose-200/15 dark:to-white/20' },
  { size: 30, left: '3%', top: '45%', duration: '9s', delay: '-4.2s', tint: 'from-violet-400/35 via-indigo-300/25 to-white/60 dark:from-violet-300/20 dark:via-indigo-200/15 dark:to-white/25' },
];

export function AmbientBubbles() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Soft ambient gradient orbs */}
      <div className="animate-float-orb absolute -top-36 -left-24 h-[420px] w-[420px] rounded-full bg-indigo-500/15 dark:bg-indigo-500/15 blur-[110px]" />
      <div
        className="animate-float-orb absolute -top-24 right-0 h-[360px] w-[360px] rounded-full bg-cyan-400/15 dark:bg-violet-500/15 blur-[110px]"
        style={{ animationDelay: '-4s' }}
      />
      <div
        className="animate-float-orb absolute bottom-0 left-1/3 h-[300px] w-[440px] rounded-full bg-fuchsia-400/10 dark:bg-blue-500/10 blur-[120px]"
        style={{ animationDelay: '-7s' }}
      />

      {/* Luminous floating light bubbles (softened opacity across Light & Dark themes) */}
      {LIGHT_BUBBLES.map((b, i) => (
        <div
          key={i}
          className={`light-bubble animate-light-bubble absolute rounded-full bg-gradient-to-br ${b.tint}`}
          style={{
            width: b.size,
            height: b.size,
            left: b.left,
            top: b.top,
            animationDuration: b.duration,
            animationDelay: b.delay,
          }}
        />
      ))}
    </div>
  );
}
