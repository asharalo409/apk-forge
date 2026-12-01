// POST /api/projects/detect
// Body: { files: string[] } — the file list of an uploaded ZIP.
// Returns the detection result using the same multi-indicator rules as
// scripts/detect.mjs. This is metadata only; the authoritative detection
// runs again inside the build job on the extracted files.
import { bodyOf, detectFromFileList, methodGuard, type ApiRequest, type ApiResponse } from "../_lib";

interface Body { files?: string[] }

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res, "POST")) return;
  const { files } = bodyOf<Body>(req);
  if (!Array.isArray(files) || files.length === 0) {
    return res.status(400).json({ error: "Body must include a non-empty files array." });
  }
  if (files.length > 20000) return res.status(400).json({ error: "File list is too large." });
  return res.status(200).json(detectFromFileList(files.map(String)));
}
