import { useEffect, useRef, useState } from "react";

/* The build runner reports progress in big steps (10 → 20 → 30 → 50 → 80 → 90)
   and the Gradle step — the longest one — sits at 50% for minutes, which looks
   frozen. While a build runs, this hook eases the DISPLAYED percentage slowly
   toward the next reported step (never past it, never backwards) so the user
   can see the build is alive, and it also reports how many minutes the build
   has been running. The stored progress value itself is never changed. */
const MILESTONES = [5, 10, 20, 30, 50, 80, 90, 100];

export function useDisplayProgress(
  reported: number,
  running: boolean,
  createdAt: string,
  completedAt?: string | null,
): { pct: number; minutes: number; seconds: number } {
  const anchor = useRef({ value: reported, at: Date.now() });
  const [, setTick] = useState(0);

  useEffect(() => {
    if (reported !== anchor.current.value) {
      anchor.current = { value: reported, at: Date.now() };
    }
  }, [reported]);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setTick((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  const now = Date.now();
  const started = createdAt ? new Date(createdAt).getTime() : now;
  const ended = completedAt ? new Date(completedAt).getTime() : now;
  const seconds = Math.max(0, Math.floor((ended - started) / 1000));
  const minutes = Math.floor(seconds / 60);
  if (!running) return { pct: reported, minutes, seconds };

  const base = anchor.current.value;
  const next = MILESTONES.find((m) => m > base) ?? 100;
  const cap = Math.max(base, next - 2);
  const secs = (now - anchor.current.at) / 1000;
  const pct = Math.min(cap, base + Math.floor(secs / 5));
  return { pct, minutes, seconds };
}

/** "0:47", "3:25", "1:02:35" — a counting clock for build timers. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  const ss = String(r).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
