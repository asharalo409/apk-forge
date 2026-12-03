/** WhatsApp-style read ticks: grey single tick = sent, blue double tick = seen. */
export default function Ticks({ seen }: { seen: boolean }) {
  return seen ? (
    <span className="ml-1 font-bold tracking-[-3px] text-sky-500" aria-label="Seen">✓✓</span>
  ) : (
    <span className="ml-1 text-slate-400" aria-label="Sent">✓</span>
  );
}
