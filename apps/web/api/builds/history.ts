// GET /api/builds/history — the signed-in user's build history (RLS-scoped).
import { isBackendConfigured, methodGuard, requireUser, type ApiRequest, type ApiResponse } from "../_lib";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "GET")) return;
  if (!isBackendConfigured()) return res.status(503).json({ error: "Supabase is not configured on the server." });
  const auth = await requireUser(req, res);
  if (!auth) return;
  const { data, error } = await auth.client
    .from("builds").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ builds: data ?? [] });
}
