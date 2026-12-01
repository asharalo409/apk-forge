// TEMPORARY zero-dependency probe: if this function also crashes with
// FUNCTION_INVOCATION_FAILED, the failure is at the project/platform level,
// not in the app code. DELETE once the API pipeline is verified working.
export default function handler(
  _req: { method?: string },
  res: { status: (code: number) => { json: (data: unknown) => void } },
) {
  res.status(200).json({ ok: true, probe: "ping" });
}
