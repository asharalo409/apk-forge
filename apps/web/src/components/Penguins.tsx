/**
 * The APK Forge penguin crew. Pure SVG + CSS animation — the penguins
 * wander around decorative areas, and while a build is running they switch
 * to "busy mode": fast waddling, typing flippers and a little sweat drop.
 */
import { useEffect, useRef } from "react";
import { PENGUIN_SLIDE, PENGUIN_STAND, PENGUIN_WALK, PENGUIN_WALKB } from "../assets/penguinSprites";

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

const ROAMERS = [
  { height: 92 },
  { height: 78 },
  { height: 84 },
  { height: 66 }, // the little one
];

// One full step: stride, pass through standing, opposite stride, stand.
const WALK_CYCLE = ["walk", "stand", "walkb", "stand"];

type Roamer = {
  x: number; y: number; tx: number; ty: number;
  speed: number; pauseUntil: number; mode: "wander" | "gather";
  hopUntil: number; nextHop: number; facing: 1 | -1; frame: string;
};

/**
 * Always on screen, on every page: a crew of photorealistic king penguins
 * (photo sprites, like the owner's parade video — not cartoons) roaming
 * the WHOLE screen on their own: walking from place to place, pausing,
 * hopping as they play. Whenever the owner touches or clicks anywhere,
 * the whole crew hurries over — belly-sliding when the spot is far, just
 * like in the video — and gathers around that spot. Purely decorative:
 * never blocks taps.
 */
export function PenguinOverlay() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nodes = Array.from(layer.querySelectorAll<HTMLElement>("[data-roamer]"));
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const maxY = (h: number) => Math.max(70, H() - h - 14);
    const randTarget = (h: number) => ({
      x: 6 + Math.random() * Math.max(10, W() - h * 0.9 - 12),
      y: 60 + Math.random() * Math.max(10, maxY(h) - 60),
    });

    const crew: Roamer[] = ROAMERS.map((p, i) => {
      const start = randTarget(p.height);
      return {
        x: start.x, y: start.y, tx: start.x, ty: start.y,
        speed: 30 + Math.random() * 18,
        pauseUntil: performance.now() + 600 + i * 500,
        mode: "wander", hopUntil: 0, facing: 1, frame: "stand",
        nextHop: performance.now() + 2500 + Math.random() * 5000,
      };
    });
    let gatherUntil = 0;

    const onTap = (e: PointerEvent) => {
      gatherUntil = performance.now() + 4200;
      crew.forEach((r, i) => {
        const h = ROAMERS[i].height;
        const angle = (i / crew.length) * Math.PI * 2 + 0.5;
        const radius = 52 + (i % 2) * 26;
        r.tx = Math.min(Math.max(6, e.clientX + Math.cos(angle) * radius - h * 0.3), W() - h * 0.9 - 6);
        r.ty = Math.min(Math.max(52, e.clientY + Math.sin(angle) * radius - h * 0.5 + (i - 1.5) * 12), maxY(h));
        r.mode = "gather";
        r.pauseUntil = 0;
      });
    };
    window.addEventListener("pointerdown", onTap);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      crew.forEach((r, i) => {
        const node = nodes[i];
        if (!node) return;
        const h = ROAMERS[i].height;
        const img = node.querySelector("img") as HTMLImageElement | null;
        const wrap = node.firstElementChild as HTMLElement | null;
        if (r.mode === "gather" && now > gatherUntil) {
          r.mode = "wander";
          r.pauseUntil = now + 400 + Math.random() * 800;
        }
        let moving = false;
        let dist = 0;
        if (now >= r.pauseUntil) {
          const dx = r.tx - r.x;
          const dy = r.ty - r.y;
          dist = Math.hypot(dx, dy);
          if (dx < -2) r.facing = -1;
          else if (dx > 2) r.facing = 1;
          const sliding = r.mode === "gather" && dist > 150;
          const speed = r.mode === "gather" ? (sliding ? 210 : 120) : r.speed;
          if (dist < 4) {
            if (r.mode === "gather") {
              r.pauseUntil = now + 300;
              if (now > r.nextHop) { r.hopUntil = now + 480; r.nextHop = now + 3000 + Math.random() * 4000; }
            } else {
              const t = randTarget(h);
              r.tx = t.x; r.ty = t.y;
              r.pauseUntil = now + 900 + Math.random() * 2400;
              if (Math.random() < 0.35) r.hopUntil = now + 480;
            }
          } else {
            const step = Math.min(dist, speed * dt);
            r.x += (dx / dist) * step;
            r.y += (dy / dist) * step;
            moving = true;
          }
        }
        // A soft bob while walking, so the steps feel like real waddling.
        const bob = moving && !(r.mode === "gather" && dist > 150) ? Math.abs(Math.sin(now / 110 + i * 1.7)) * 2.2 : 0;
        node.style.transform = `translate(${r.x}px, ${r.y - bob}px)`;
        // Photo-sprite frame: belly-slide when hurrying from far away, a
        // full two-step walk cycle while walking, stand when resting.
        const sliding = moving && r.mode === "gather" && dist > 150;
        const frame = sliding
          ? "slide"
          : moving
            ? WALK_CYCLE[Math.floor(now / 150 + i) % WALK_CYCLE.length]
            : "stand";
        if (img && frame !== r.frame) {
          r.frame = frame;
          img.src = frame === "slide" ? PENGUIN_SLIDE
            : frame === "walk" ? PENGUIN_WALK
            : frame === "walkb" ? PENGUIN_WALKB
            : PENGUIN_STAND;
          img.style.height = frame === "slide" ? `${Math.round(h * 0.44)}px` : `${h}px`;
        }
        if (wrap) {
          const cls = now < r.hopUntil ? "penguin-hop" : "";
          const key = `${cls}|${r.facing}`;
          if (wrap.dataset.state !== key) {
            wrap.dataset.state = key;
            wrap.className = cls ? `${cls} block` : "block";
            wrap.style.transform = `scaleX(${r.facing})`;
          }
        }
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointerdown", onTap);
    };
  }, []);

  return (
    <div ref={layerRef} className="pointer-events-none fixed inset-0 z-30 select-none" aria-hidden="true">
      {ROAMERS.map((p, i) => (
        <span key={i} data-roamer={i} className="absolute left-0 top-0 will-change-transform">
          <span className="block">
            <img
              src={PENGUIN_STAND}
              alt=""
              draggable={false}
              style={{ height: `${p.height}px`, width: "auto", filter: "drop-shadow(0 10px 10px rgba(2,6,23,.28))" }}
            />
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
