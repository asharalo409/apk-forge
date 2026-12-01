// GET /api/builds/:id/download — returns a short-lived signed download URL
// for the build's APK. Responds 404 unless the build really completed AND
// has a stored APK file — a download is never offered for anything else.
import { isBackendConfigured, methodGuard, requireUser, type ApiRequest, type ApiResponse } from "../../_lib";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "GET")) return;
  if (!isBackendConfigured()) return res.status(503).json({ error: "Supabase is not configured on the server." });
  const auth = await requireUser(req, res);
  if (!auth) return;
  const id = String(req.query.id ?? "");
  if (!id) return res.status(400).json({ error: "Build id is required." });

  const { data: build, error } = await auth.client
    .from("builds").select("id, status, apk_file_path").eq("id", id).single();
  if (error || !build) return res.status(404).json({ error: "Build not found." });
  if (build.status !== "completed" || !build.apk_file_path) {
    return res.status(404).json({ error: "No APK is available for this build yet." });
  }

  const { data, error: signError } = await auth.client.storage
    .from("apks").createSignedUrl(build.apk_file_path as string, 600);
  if (signError || !data) return res.status(500).json({ error: "Could not create the download link." });
  return res.status(200).json({ download_url: data.signedUrl, expires_in_seconds: 600 });
}
