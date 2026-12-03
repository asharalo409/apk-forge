import { useEffect, useRef } from "react";

// LivingBackground — a living canvas behind the whole app (his request
// 2026-12-03): atoms drift and join up with bond lines, bubbles rise from
// the bottom, lightning sparks flash now and then, and everything reacts
// to touch — a tap bursts sparks and ripples, a moving finger attracts
// the nearby atoms. Sits above the blueprint-grid body background and
// below all content (the app roots are relative z-[1]).
//
// The atoms are a glowing blue plexus network — nodes and connecting
// lines with soft bokeh glows — matching the reference image he sent
// (his correction 2026-12-04: the image was for the ATOMS' look, never
// a wallpaper; the photo themes built from it were removed).
//
// Performance care: particle counts scale with area, DPR is capped,
// colours stay faint so text remains readable, the loop pauses with the
// tab, and prefers-reduced-motion gets one static frame instead.

// Each effect is separately selectable (his ask 2026-12-03: "প্রত্যেকটা
// আলাদা আলাদা" — not everything at once unless he chooses "all").
export type AnimMode = "all" | "atoms" | "bubbles" | "lightning" | "off";

type Atom = { x: number; y: number; vx: number; vy: number; r: number; hub: boolean };
type Orb = { x: number; y: number; r: number; vx: number; vy: number };
type Bubble = { x: number; y: number; r: number; speed: number; wob: number; phase: number };
type Bolt = { pts: { x: number; y: number }[]; born: number; life: number };
type Ripple = { x: number; y: number; born: number };

export default function LivingBackground({ mode }: { mode: AnimMode }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const showAtoms = mode === "all" || mode === "atoms";
    const showBubbles = mode === "all" || mode === "bubbles";
    const showLightning = mode === "all" || mode === "lightning";
    if (mode === "off") { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }

    let w = 0;
    let h = 0;
    let atoms: Atom[] = [];
    let orbs: Orb[] = [];
    let bubbles: Bubble[] = [];
    let bolts: Bolt[] = [];
    let ripples: Ripple[] = [];
    const pointer = { x: -9999, y: -9999, active: false };
    let nextBoltAt = performance.now() + 1800;
    let raf = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      canvas!.style.width = `${w}px`;
      canvas!.style.height = `${h}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const atomCount = Math.max(34, Math.min(95, Math.round((w * h) / 16000)));
      atoms = Array.from({ length: atomCount }, (_, i) => {
        const hub = i % 6 === 0;
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: hub ? 2.4 + Math.random() * 1.4 : 1.1 + Math.random() * 1.7,
          hub,
        };
      });
      orbs = Array.from({ length: 7 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 40 + Math.random() * 70,
        vx: (Math.random() - 0.5) * 0.08,
        vy: (Math.random() - 0.5) * 0.08,
      }));
      bubbles = Array.from({ length: 14 }, () => spawnBubble(true));
    }

    function spawnBubble(anywhere = false): Bubble {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + 12,
        r: 2 + Math.random() * 6,
        speed: 0.25 + Math.random() * 0.55,
        wob: 8 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
      };
    }

    function makeBolt(x: number, y: number, len: number, spread: number): { x: number; y: number }[] {
      const pts = [{ x, y }];
      let cx = x;
      let cy = y;
      const steps = 6 + Math.floor(Math.random() * 4);
      for (let i = 0; i < steps; i++) {
        cx += (Math.random() - 0.5) * spread;
        cy += len / steps;
        pts.push({ x: cx, y: cy });
      }
      return pts;
    }

    function draw(now: number) {
      const dark = document.documentElement.classList.contains("dark");
      ctx!.clearRect(0, 0, w, h);

      // Bubbles rising.
      if (showBubbles) for (const b of bubbles) {
        b.y -= b.speed;
        b.phase += 0.012;
        if (b.y < -14) Object.assign(b, spawnBubble());
        const bx = b.x + Math.sin(b.phase) * b.wob * 0.4;
        ctx!.beginPath();
        ctx!.arc(bx, b.y, b.r, 0, Math.PI * 2);
        ctx!.strokeStyle = dark ? "rgba(147,197,253,0.28)" : "rgba(59,130,246,0.20)";
        ctx!.lineWidth = 1;
        ctx!.stroke();
        ctx!.beginPath();
        ctx!.arc(bx - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.28, 0, Math.PI * 2);
        ctx!.fillStyle = dark ? "rgba(191,219,254,0.25)" : "rgba(147,197,253,0.22)";
        ctx!.fill();
      }

      // Soft bokeh glows drifting behind the network (from his reference).
      if (showAtoms) for (const o of orbs) {
        o.x += o.vx;
        o.y += o.vy;
        if (o.x < -o.r) o.x = w + o.r;
        if (o.x > w + o.r) o.x = -o.r;
        if (o.y < -o.r) o.y = h + o.r;
        if (o.y > h + o.r) o.y = -o.r;
        const g = ctx!.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, dark ? "rgba(37,99,235,0.10)" : "rgba(59,130,246,0.06)");
        g.addColorStop(1, "rgba(37,99,235,0)");
        ctx!.beginPath();
        ctx!.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx!.fillStyle = g;
        ctx!.fill();
      }

      // Network bonds — bright blue lines between near nodes, like the
      // plexus mesh in his reference image.
      if (showAtoms) for (let i = 0; i < atoms.length; i++) {
        for (let j = i + 1; j < atoms.length; j++) {
          const a = atoms[i];
          const b = atoms[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 132 * 132) {
            let alpha = (1 - Math.sqrt(d2) / 132) * (dark ? 0.38 : 0.26);
            if (a.hub || b.hub) alpha = Math.min(0.6, alpha * 1.35);
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(b.x, b.y);
            ctx!.strokeStyle = `rgba(56,189,248,${alpha.toFixed(3)})`;
            ctx!.lineWidth = 1;
            ctx!.stroke();
          }
        }
      }

      // Atoms themselves, gently pulled toward the pointer.
      if (showAtoms) for (const a of atoms) {
        if (pointer.active) {
          const dx = pointer.x - a.x;
          const dy = pointer.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 4 && d < 150) {
            a.vx += (dx / d) * 0.012;
            a.vy += (dy / d) * 0.012;
          }
        }
        a.x += a.vx;
        a.y += a.vy;
        a.vx *= 0.995;
        a.vy *= 0.995;
        if (Math.abs(a.vx) < 0.05) a.vx += (Math.random() - 0.5) * 0.01;
        if (Math.abs(a.vy) < 0.05) a.vy += (Math.random() - 0.5) * 0.01;
        if (a.x < -10) a.x = w + 10;
        if (a.x > w + 10) a.x = -10;
        if (a.y < -10) a.y = h + 10;
        if (a.y > h + 10) a.y = -10;
        // Halo first, then the bright node core.
        ctx!.beginPath();
        ctx!.arc(a.x, a.y, a.r * 3.2, 0, Math.PI * 2);
        ctx!.fillStyle = dark ? "rgba(56,189,248,0.10)" : "rgba(56,189,248,0.07)";
        ctx!.fill();
        ctx!.beginPath();
        ctx!.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx!.fillStyle = a.hub
          ? (dark ? "rgba(224,254,255,0.95)" : "rgba(3,105,161,0.80)")
          : (dark ? "rgba(125,211,252,0.85)" : "rgba(2,132,199,0.55)");
        ctx!.fill();
      }

      // Lightning (বিদ্যুৎ চমক) — a jagged flash every few seconds.
      if (showLightning && now > nextBoltAt) {
        bolts.push({ pts: makeBolt(Math.random() * w, Math.random() * h * 0.3, 90 + Math.random() * 130, 46), born: now, life: 170 });
        if (Math.random() < 0.4) {
          const bx = Math.random() * w;
          bolts.push({ pts: makeBolt(bx, Math.random() * h * 0.4, 60 + Math.random() * 80, 34), born: now + 40, life: 130 });
        }
        nextBoltAt = now + 2400 + Math.random() * 3200;
      }
      bolts = bolts.filter((b) => now - b.born < b.life);
      if (showLightning) for (const b of bolts) {
        if (now < b.born) continue;
        const fade = 1 - (now - b.born) / b.life;
        ctx!.beginPath();
        b.pts.forEach((p, i) => (i === 0 ? ctx!.moveTo(p.x, p.y) : ctx!.lineTo(p.x, p.y)));
        ctx!.strokeStyle = `rgba(139,92,246,${(0.75 * fade).toFixed(3)})`;
        ctx!.lineWidth = 1.6;
        ctx!.shadowColor = "rgba(139,92,246,0.8)";
        ctx!.shadowBlur = 8;
        ctx!.stroke();
        ctx!.shadowBlur = 0;
      }

      // Tap ripples — visible in atoms mode too, so a touch always
      // gets a reaction at the touch point (his report 2026-12-04).
      ripples = ripples.filter((r) => now - r.born < 600);
      if (showAtoms || showLightning) for (const r of ripples) {
        const t = (now - r.born) / 600;
        ctx!.beginPath();
        ctx!.arc(r.x, r.y, 6 + t * 46, 0, Math.PI * 2);
        ctx!.strokeStyle = `rgba(99,102,241,${(0.35 * (1 - t)).toFixed(3)})`;
        ctx!.lineWidth = 1.5;
        ctx!.stroke();
      }
    }

    function frame(now: number) {
      draw(now);
      raf = requestAnimationFrame(frame);
    }

    function onMove(e: PointerEvent) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }
    function onDown(e: PointerEvent) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      const now = performance.now();
      ripples.push({ x: e.clientX, y: e.clientY, born: now });
      if (showAtoms) {
        // A tap pushes the nearby network nodes outward — the mesh
        // visibly splashes at the exact touch point.
        for (const a of atoms) {
          const dx = a.x - e.clientX;
          const dy = a.y - e.clientY;
          const d = Math.hypot(dx, dy);
          if (d > 2 && d < 130) {
            const push = (1 - d / 130) * 1.6;
            a.vx += (dx / d) * push;
            a.vy += (dy / d) * push;
          }
        }
      }
      if (!showLightning) return;
      for (let i = 0; i < 4; i++) {
        const ang = (Math.PI * 2 * i) / 4 + Math.random() * 0.7;
        bolts.push({
          pts: makeBolt(e.clientX, e.clientY, 26 + Math.random() * 30, 20).map((p, idx) =>
            idx === 0 ? p : { x: e.clientX + Math.cos(ang) * idx * 9 + (p.x - e.clientX) * 0.3, y: e.clientY + Math.sin(ang) * idx * 9 + (p.y - e.clientY) * 0.3 },
          ),
          born: now,
          life: 150,
        });
      }
    }
    function onLeave() { pointer.active = false; }

    resize();
    if (reduced) {
      draw(performance.now());
    } else {
      raf = requestAnimationFrame(frame);
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [mode]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0" />;
}
