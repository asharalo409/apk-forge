// POST /api/worker/heartbeat — a build worker reports that it is alive.
// Body: { worker_name, status?, active_jobs? }
// Protected by the WORKER_SHARED_SECRET server env var (header
// `x-worker-secret`). This is for the trusted Docker worker only — GitHub
// Actions reports through the per-build Edge Function instead.
import { adminClient, bodyOf, isBackendConfigured, methodGuard, type ApiRequest, type ApiResponse } from "../_lib";

interface Body { worker_name?: string; status?: string; active_jobs?: number }

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "POST")) return;
  if (!isBackendConfigured()) return res.status(503).json({ error: "Supabase is not configured on the server." });
  const secret = process.env.WORKER_SHARED_SECRET;
  if (!secret || req.headers["x-worker-secret"] !== secret) {
    return res.status(401).json({ error: "Invalid worker secret." });
  }
  const { worker_name, status, active_jobs } = bodyOf<Body>(req);
  if (!worker_name) return res.status(400).json({ error: "worker_name is required." });

  const admin = adminClient();
  const { error } = await admin.from("build_workers").upsert({
    worker_name,
    status: status === "busy" ? "busy" : "online",
    active_jobs: typeof active_jobs === "number" ? active_jobs : 0,
    last_heartbeat: new Date().toISOString(),
  }, { onConflict: "worker_name" });
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true });
}
