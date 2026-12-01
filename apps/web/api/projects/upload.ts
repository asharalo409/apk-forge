// POST /api/projects/upload
// Creates a project row for the signed-in user and returns a short-lived
// signed upload URL for the private `uploads` bucket. The browser uploads
// the ZIP directly to Supabase Storage with that URL — the file never
// passes through this API server.
import {
  adminClient, bodyOf, isBackendConfigured, methodGuard, requireUser,
  type ApiRequest, type ApiResponse,
} from "../_lib";

interface Body { project_name?: string }

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "POST")) return;
  if (!isBackendConfigured()) return res.status(503).json({ error: "Supabase is not configured on the server." });
  const auth = await requireUser(req, res);
  if (!auth) return;

  const { project_name } = bodyOf<Body>(req);
  const projectId = crypto.randomUUID();
  const zipPath = `${auth.user.id}/${projectId}.zip`;

  const { error: insertError } = await auth.client.from("projects").insert({
    id: projectId,
    user_id: auth.user.id,
    project_name: project_name || "Untitled project",
    original_file_path: zipPath,
    status: "uploaded",
  });
  if (insertError) return res.status(500).json({ error: insertError.message });

  const admin = adminClient();
  const { data, error } = await admin.storage.from("uploads").createSignedUploadUrl(zipPath);
  if (error || !data) return res.status(500).json({ error: error?.message ?? "Could not create an upload URL." });

  return res.status(200).json({
    project_id: projectId,
    storage_path: zipPath,
    signed_upload_url: data.signedUrl,
    token: data.token,
  });
}
