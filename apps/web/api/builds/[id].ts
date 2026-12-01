// GET /api/builds/:id — one build, owner or admin only (enforced by RLS).
import { isBackendConfigured, methodGuard, requireUser, type ApiRequest, type ApiResponse } from "../_lib";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "GET")) return;
  if (!isBackendConfigured()) return res.status(503).json({ error: "Supabase is not configured on the server." });
  const auth = await requireUser(req, res);
  if (!auth) return;
  const id = String(req.query.id ?? "");
  if (!id) return res.status(400).json({ error: "Build id is required." });
  const { data, error } = await auth.client.from("builds").select("*").eq("id", id).single();
  if (error || !data) return res.status(404).json({ error: "Build not found." });
  return res.status(200).json({ build: data });
}
