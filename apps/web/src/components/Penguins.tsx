/**
 * The APK Forge penguin crew. Pure SVG + CSS animation — the penguins
 * wander around decorative areas, and while a build is running they switch
 * to "busy mode": fast waddling, typing flippers and a little sweat drop.
 */

export function Penguin({ size = 54, scarf = "#7C3AED", busy = false }: { size?: number; scarf?: string; busy?: boolean }) {
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 100 110" fill="none" aria-hidden="true" className="drop-shadow-sm">
      <defs>
        <linearGradient id="kingGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
      </defs>
      {/* feet */}
      <ellipse cx="36" cy="103" rx="11" ry="4.5" fill="#F59E0B" />
      <ellipse cx="64" cy="103" rx="11" ry="4.5" fill="#F59E0B" />
      {/* flippers */}
      <ellipse cx="14" cy="62" rx="7" ry="17" fill="#334155" transform="rotate(14 14 62)"
        className={busy ? "flipper-type-l" : undefined} />
      <ellipse cx="86" cy="62" rx="7" ry="17" fill="#334155" transform="rotate(-14 86 62)"
        className={busy ? "flipper-type-r" : undefined} />
      {/* body */}
      <ellipse cx="50" cy="58" rx="35" ry="46" fill="#1E293B" />
      {/* king-penguin golden neck patches, sweeping from the cheeks down
          both sides of the chest like the real bird */}
      <path d="M30 25 C21 40 21 59 29 77 C25 59 25 41 30 25 Z" fill="url(#kingGold)" />
      <path d="M70 25 C79 40 79 59 71 77 C75 59 75 41 70 25 Z" fill="url(#kingGold)" />
      {/* belly */}
      <ellipse cx="50" cy="68" rx="22.5" ry="32" fill="#F8FAFC" />
      {/* soft golden glow at the top of the chest */}
      <ellipse cx="50" cy="43" rx="12" ry="6" fill="#FBBF24" opacity="0.45" />
      {/* eyes */}
      <circle cx="39" cy="33" r="7" fill="#fff" />
      <circle cx="61" cy="33" r="7" fill="#fff" />
      <circle cx="40" cy="34" r="3.4" fill="#0F172A" />
      <circle cx="60" cy="34" r="3.4" fill="#0F172A" />
      <circle cx="41.2" cy="32.8" r="1.2" fill="#fff" />
      <circle cx="61.2" cy="32.8" r="1.2" fill="#fff" />
      {/* beak */}
      <path d="M42 42 L58 42 L50 51 Z" fill="#F59E0B" />
      {/* scarf */}
      <rect x="24" y="45" width="52" height="10" rx="5" fill={scarf} />
      <rect x="63" y="52" width="10" height="16" rx="4" fill={scarf} opacity="0.85" />
      {busy && (
        <path d="M84 14 C84 14 90 21 90 26 a6 6 0 1 1 -12 0 C78 21 84 14 84 14 Z" fill="#38BDF8" className="penguin-sweat" />
      )}
    </svg>
  );
}

const CREW = [
  { scarf: "#7C3AED", size: 56, duration: 30, delay: 0 },
  { scarf: "#2563EB", size: 46, duration: 24, delay: -9 },
  { scarf: "#059669", size: 50, duration: 34, delay: -18 },
];

/** A strip of penguins wandering back and forth. In busy mode they hurry. */
export function WanderingPenguins({ busy = false, className = "" }: { busy?: boolean; className?: string }) {
  return (
    <div className={`pointer-events-none relative h-24 select-none ${className}`} aria-hidden="true">
      {CREW.map((p, i) => (
        <span
          key={i}
          className="penguin-wander"
          style={{ animationDuration: `${busy ? p.duration / 2.2 : p.duration}s`, animationDelay: `${p.delay}s` }}
        >
          <span className={busy ? "penguin-busy-waddle" : "penguin-waddle"} style={{ display: "inline-block" }}>
            <Penguin size={p.size} scarf={p.scarf} busy={busy} />
          </span>
        </span>
      ))}
    </div>
  );
}

const OVERLAY_CREW = [
  { scarf: "#7C3AED", size: 58, duration: 46, delay: 0, hop: false },
  { scarf: "#2563EB", size: 42, duration: 46, delay: -2.4, hop: false }, // walks together with the first
  { scarf: "#059669", size: 50, duration: 34, delay: -14, hop: true },
  { scarf: "#DC2626", size: 40, duration: 27, delay: -7, hop: false },
  { scarf: "#D97706", size: 30, duration: 52, delay: -26, hop: true }, // the little one
];

/**
 * The whole crew, always on screen: a fixed strip along the bottom edge of
 * the viewport where the king penguins wander across the full width, walk
 * together and hop as they play. Purely decorative — never blocks taps.
 */
export function PenguinOverlay() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-28 select-none overflow-hidden" aria-hidden="true">
      {OVERLAY_CREW.map((p, i) => (
        <span
          key={i}
          className="penguin-wander"
          style={{ animationDuration: `${p.duration}s`, animationDelay: `${p.delay}s` }}
        >
          <span className={p.hop ? "penguin-hop" : undefined} style={{ display: "inline-block" }}>
            <span className="penguin-waddle" style={{ display: "inline-block" }}>
              <Penguin size={p.size} scarf={p.scarf} />
            </span>
          </span>
        </span>
      ))}
    </div>
  );
}

/** One hard-working penguin with a caption — shown while work runs. */
export function BusyPenguin({ size = 46, caption }: { size?: number; caption?: string }) {
  return (
    <span className="inline-flex items-end gap-2.5">
      <span className="penguin-busy-waddle" style={{ display: "inline-block" }}>
        <Penguin size={size} scarf="#DC2626" busy />
      </span>
      {caption && <span className="pb-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">{caption}</span>}
    </span>
  );
}
