// GET /api/worker/health — public health summary of the build workers.
import { adminClient, isBackendConfigured, methodGuard, type ApiRequest, type ApiResponse } from "../_lib";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "GET")) return;
  if (!isBackendConfigured()) return res.status(503).json({ status: "unconfigured" });
  try {
    const admin = adminClient();
    const { data, error } = await admin.from("build_workers").select("worker_name, status, active_jobs, last_heartbeat");
    if (error) return res.status(500).json({ status: "error", error: error.message });
    const anyOnline = (data ?? []).some((w) => w.status === "online" || w.status === "busy");
    return res.status(200).json({ status: anyOnline ? "ok" : "no_workers_online", workers: data ?? [] });
  } catch (e) {
    return res.status(500).json({ status: "error", error: e instanceof Error ? e.message : "unknown" });
  }
}
