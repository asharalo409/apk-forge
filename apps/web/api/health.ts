// GET /api/health?pin=4721 — TEMPORARY diagnostic endpoint.
// Reports which server env vars are present (prefix + length only, never the
// full secret) and live-tests the Supabase service key and the GitHub token,
// so a broken build dispatch can be diagnosed from one browser visit.
// DELETE this file once the build pipeline is verified working.
import { adminClient, type ApiRequest, type ApiResponse } from "./_lib";

function describe(value: string | undefined): { present: boolean; prefix: string; length: number } {
  if (!value) return { present: false, prefix: "", length: 0 };
  return { present: true, prefix: value.slice(0, 12), length: value.length };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const pin = Array.isArray(req.query?.pin) ? req.query.pin[0] : req.query?.pin;
  if (pin !== "4721") return res.status(404).json({ error: "Not found." });

  const report: Record<string, unknown> = {
    env: {
      SUPABASE_URL: process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "",
      SUPABASE_ANON_KEY: describe(process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY),
      SUPABASE_SERVICE_ROLE_KEY: describe(process.env.SUPABASE_SERVICE_ROLE_KEY),
      GITHUB_TOKEN: describe(process.env.GITHUB_TOKEN),
      GITHUB_OWNER: process.env.GITHUB_OWNER || "",
      GITHUB_REPO: process.env.GITHUB_REPO || "",
    },
  };

  // Test 1: does the service-role key actually work against Supabase?
  try {
    const admin = adminClient();
    const buckets = await admin.storage.listBuckets();
    report.supabase_storage = buckets.error
      ? { ok: false, error: buckets.error.message }
      : { ok: true, buckets: (buckets.data ?? []).map((b) => b.name) };
    const probe = await admin.from("builds").select("id").limit(1);
    report.supabase_db = probe.error ? { ok: false, error: probe.error.message } : { ok: true };
  } catch (e) {
    report.supabase_storage = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }

  // Test 2: does the GitHub token work, and can it see the workflow?
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER;
  const repo = process.env.GITHUB_REPO;
  if (token && owner && repo) {
    try {
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      };
      const repoResp = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
      const repoText = (await repoResp.text()).slice(0, 200);
      report.github_repo = { status: repoResp.status, body: repoText };
      const wfResp = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/actions/workflows/apk-build.yml`,
        { headers },
      );
      const wfText = (await wfResp.text()).slice(0, 200);
      report.github_workflow = { status: wfResp.status, body: wfText };
    } catch (e) {
      report.github_repo = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  } else {
    report.github_repo = { ok: false, error: "GITHUB_TOKEN/GITHUB_OWNER/GITHUB_REPO not all set." };
  }

  return res.status(200).json(report);
}
