// GET /api/builds/:id/logs — log lines for one build (RLS via the build owner).
import { isBackendConfigured, methodGuard, requireUser, type ApiRequest, type ApiResponse } from "../../_lib";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "GET")) return;
  if (!isBackendConfigured()) return res.status(503).json({ error: "Supabase is not configured on the server." });
  const auth = await requireUser(req, res);
  if (!auth) return;
  const id = String(req.query.id ?? "");
  if (!id) return res.status(400).json({ error: "Build id is required." });
  const { data, error } = await auth.client
    .from("build_logs").select("*").eq("build_id", id).order("created_at", { ascending: true }).limit(500);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ logs: data ?? [] });
}
