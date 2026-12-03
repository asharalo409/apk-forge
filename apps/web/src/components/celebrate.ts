/* Tiny celebration + toast bus — no dependencies.
   fireConfetti(): a one-shot canvas confetti burst (build success).
   toast(): dispatches a window event that <Toasts/> renders. */

export type ToastKind = "success" | "error" | "info";

export function toast(title: string, body?: string, kind: ToastKind = "info") {
  window.dispatchEvent(new CustomEvent("apkforge-toast", { detail: { title, body, kind } }));
}

const CONFETTI_COLOURS = ["#6366F1", "#2563EB", "#7C3AED", "#10B981", "#F59E0B", "#EC4899"];

export function fireConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:120";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) { canvas.remove(); return; }
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  type Piece = { x: number; y: number; vx: number; vy: number; w: number; h: number; rot: number; vr: number; colour: string };
  const pieces: Piece[] = Array.from({ length: 130 }, () => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * canvas.width * 0.4,
    y: canvas.height + 10,
    vx: (Math.random() - 0.5) * 7,
    vy: -(9 + Math.random() * 8),
    w: 5 + Math.random() * 6,
    h: 8 + Math.random() * 8,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    colour: CONFETTI_COLOURS[Math.floor(Math.random() * CONFETTI_COLOURS.length)],
  }));

  const start = performance.now();
  function frame(now: number) {
    const elapsed = now - start;
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.vy += 0.22;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx!.save();
      ctx!.translate(p.x, p.y);
      ctx!.rotate(p.rot);
      ctx!.fillStyle = p.colour;
      ctx!.globalAlpha = Math.max(0, 1 - elapsed / 2400);
      ctx!.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx!.restore();
    }
    if (elapsed < 2500) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}
