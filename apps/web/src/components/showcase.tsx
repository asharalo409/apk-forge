import { useEffect, useRef, useState } from "react";
import { FileArchive, Hammer, ScanSearch, Smartphone } from "lucide-react";
import { L } from "../lib/lang";

/* ---------------------------------------------------------------------------
   TerminalHero — a build terminal that types itself, line by line, in a
   loop: upload → detect → compile → validated → APK ready.
--------------------------------------------------------------------------- */
function terminalLines() {
  return [
    { text: "$ apkforge build project.zip", cls: "text-white font-semibold" },
    { text: L("✓ ZIP আপলোড হয়েছে (2.4 MB)", "✓ ZIP uploaded (2.4 MB)"), cls: "text-emerald-400" },
    { text: L("✓ প্রজেক্ট শনাক্ত: React + Vite", "✓ Project detected: React + Vite"), cls: "text-emerald-400" },
    { text: L("✓ Capacitor দিয়ে Android প্রজেক্ট তৈরি হয়েছে", "✓ Android project created with Capacitor"), cls: "text-emerald-400" },
    { text: L("… Gradle assembleDebug চলছে", "… Gradle assembleDebug running"), cls: "text-slate-400" },
    { text: L("✓ APK যাচাই সম্পন্ন — SHA-256 মিলেছে", "✓ APK validated — SHA-256 verified"), cls: "text-emerald-400" },
    { text: L("→ app.apk ডাউনলোডের জন্য প্রস্তুত", "→ app.apk ready to download"), cls: "text-accent-300 font-semibold" },
  ];
}

export function TerminalHero() {
  const lines = terminalLines();
  const [done, setDone] = useState<string[]>([]);
  const [current, setCurrent] = useState("");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDone(lines.map((l) => l.text));
      return;
    }
    let alive = true;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(() => { if (alive) fn(); }, ms)); };

    function runCycle() {
      setDone([]); setCurrent("");
      let t = 350;
      lines.forEach((line, li) => {
        const typeMs = Math.max(14, 620 / line.text.length);
        for (let i = 1; i <= line.text.length; i++) {
          const slice = line.text.slice(0, i);
          later(() => setCurrent(slice), t + i * typeMs);
        }
        t += line.text.length * typeMs + 260;
        later(() => { setDone((d) => [...d, line.text]); setCurrent(""); }, t);
        t += 120;
        void li;
      });
      later(runCycle, t + 3400);
    }
    runCycle();
    return () => { alive = false; timers.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-navy-950 shadow-xl">
      <div className="flex items-center gap-2 border-b border-white/[.08] bg-white/[.03] px-4 py-2.5">
        <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
        <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
        <span className="h-3 w-3 rounded-full bg-[#28C840]" />
        <span className="ml-3 font-mono text-[11px] uppercase tracking-[.14em] text-slate-400">apk-forge — build terminal</span>
        <span className="ml-auto hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-emerald-400 sm:flex">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> live
        </span>
      </div>
      <div className="min-h-[196px] px-5 py-4 font-mono text-[12.5px] leading-[1.9] text-slate-300 sm:text-[13px]">
        {lines.slice(0, done.length).map((line, i) => (
          <p key={i} className={line.cls}>{done[i]}</p>
        ))}
        {done.length < lines.length && (
          <p className={lines[done.length].cls}>{current}<span className="term-caret ml-1" /></p>
        )}
        {done.length >= lines.length && <p><span className="term-caret" /></p>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   ParticleField — a canvas of drifting dots joined by fine lines (the
   classic "digital network"). Accent colour follows the active template.
--------------------------------------------------------------------------- */
export function ParticleField() {
  const ref = useRef<HTMLCanvasElement>(null);
  /* This hero dot-network is part of the background animation, so it obeys
     the same Settings choice (his report 2026-12-04: with "বন্ধ" pressed the
     dots were STILL visible — this canvas ignored the setting entirely).
     It shows only when the saved mode includes atoms ("atoms" / "all");
     Home remounts on navigation, so a changed setting is picked up. */
  const [enabled] = useState(() => {
    try {
      const m = localStorage.getItem("apkforge_anim");
      return m === "atoms" || m === "all";
    } catch { return false; }
  });

  useEffect(() => {
    if (!enabled) return;
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0, raf = 0;
    let rgb = "99 102 241";
    const readColour = () => {
      const v = getComputedStyle(document.documentElement).getPropertyValue("--acc-500").trim();
      if (v) rgb = v;
    };
    readColour();
    const observer = new MutationObserver(readColour);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-accent"] });

    type P = { x: number; y: number; vx: number; vy: number };
    let pts: P[] = [];
    function resize() {
      const rect = canvas!.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas!.width = Math.max(1, Math.floor(w));
      canvas!.height = Math.max(1, Math.floor(h));
      const n = Math.min(64, Math.max(24, Math.floor((w * h) / 26000)));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      }));
    }
    resize();
    window.addEventListener("resize", resize);

    function tick() {
      ctx!.clearRect(0, 0, w, h);
      const [r, g, b] = rgb.split(/\s+/).map(Number);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(${r},${g},${b},0.5)`;
        ctx!.fill();
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 120 * 120) {
            ctx!.beginPath();
            ctx!.moveTo(pts[i].x, pts[i].y);
            ctx!.lineTo(pts[j].x, pts[j].y);
            ctx!.strokeStyle = `rgba(${r},${g},${b},${0.14 * (1 - d2 / 14400)})`;
            ctx!.lineWidth = 1;
            ctx!.stroke();
          }
        }
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); observer.disconnect(); };
  }, [enabled]);

  if (!enabled) return null;
  return <canvas ref={ref} className="absolute inset-0 h-full w-full opacity-70" aria-hidden="true" />;
}

/* ---------------------------------------------------------------------------
   PipelineDiagram — the four build stages as glowing nodes joined by an
   animated flow line.
--------------------------------------------------------------------------- */
export function PipelineDiagram() {
  const nodes = [
    { icon: FileArchive, label: L("ZIP আপলোড", "ZIP upload") },
    { icon: ScanSearch, label: L("শনাক্তকরণ", "Detection") },
    { icon: Hammer, label: L("ক্লাউড বিল্ড", "Cloud build") },
    { icon: Smartphone, label: L("APK প্রস্তুত", "APK ready") },
  ];
  return (
    <div className="card relative overflow-hidden p-6 sm:p-8">
      <p className="text-center font-mono text-[11px] uppercase tracking-[.18em] text-accent-500">
        {L("লাইভ পাইপলাইন", "Live pipeline")}
      </p>
      <div className="relative mx-auto mt-7 max-w-2xl">
        <div className="pipeline-line absolute left-[12%] right-[12%] top-7 hidden h-[2px] sm:block" aria-hidden="true" />
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-2">
          {nodes.map((n, i) => (
            <div key={n.label} className="relative flex flex-col items-center text-center">
              <span
                className="animate-pulse-ring flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-500 text-white"
                style={{ animationDelay: `${i * 450}ms` }}
              >
                <n.icon size={24} />
              </span>
              <span className="mt-3 font-display text-sm font-semibold">{n.label}</span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-400">step 0{i + 1}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   TechMarquee — an endless scrolling strip of the stack APK Forge uses.
--------------------------------------------------------------------------- */
const TECH = ["Capacitor", "Gradle", "Android SDK", "Vite", "React", "TypeScript", "Tailwind CSS", "Supabase", "GitHub Actions", "Kotlin", "Java", "PWA"];

export function TechMarquee() {
  const row = [...TECH, ...TECH];
  return (
    <div className="marquee overflow-hidden border-y border-slate-200/80 bg-white/50 py-3.5 dark:border-white/[.06] dark:bg-white/[.02] [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <div className="marquee-track flex w-max items-center gap-10 pr-10">
        {row.map((t, i) => (
          <span key={i} className="flex items-center gap-10 whitespace-nowrap font-mono text-xs font-semibold uppercase tracking-[.16em] text-slate-400 dark:text-slate-500">
            {t} <span className="h-1.5 w-1.5 rounded-full bg-accent-500/60" />
          </span>
        ))}
      </div>
    </div>
  );
}
