// POST /api/builds/:id/cancel — cancels a build that has not finished yet.
import { isBackendConfigured, methodGuard, requireUser, type ApiRequest, type ApiResponse } from "../../_lib";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "POST")) return;
  if (!isBackendConfigured()) return res.status(503).json({ error: "Supabase is not configured on the server." });
  const auth = await requireUser(req, res);
  if (!auth) return;
  const id = String(req.query.id ?? "");
  if (!id) return res.status(400).json({ error: "Build id is required." });
  const { data, error } = await auth.client.from("builds")
    .update({ status: "cancelled", completed_at: new Date().toISOString() })
    .eq("id", id)
    .not("status", "in", '("completed","failed","cancelled","unsupported")')
    .select("*").single();
  if (error || !data) return res.status(409).json({ error: "This build can no longer be cancelled (it may already be finished)." });
  return res.status(200).json({ build: data });
}
