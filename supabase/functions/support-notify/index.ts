// support-notify — emails the admin when a new help message arrives from
// the Help page. Uses Resend (free tier). Required function secrets:
//   RESEND_API_KEY  — from resend.com (free account)
//   ADMIN_EMAIL     — where help requests should land
// Until both secrets are set this function simply no-ops, so the in-app
// inbox and bell keep working without it. The sender is Resend's shared
// onboarding address, which on the free tier can deliver to the Resend
// account owner's own email — exactly where these alerts go.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const apiKey = Deno.env.get("RESEND_API_KEY");
  const adminEmail = Deno.env.get("ADMIN_EMAIL");
  if (!apiKey || !adminEmail) {
    return new Response(JSON.stringify({ ok: false, skipped: "email not configured" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let name = "A user";
  let message = "";
  let hasImage = false;
  try {
    const body = await req.json();
    if (typeof body?.name === "string" && body.name) name = body.name.slice(0, 80);
    if (typeof body?.message === "string") message = body.message.slice(0, 1000);
    hasImage = body?.hasImage === true;
  } catch { /* empty body — send a generic alert */ }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "APK Forge <onboarding@resend.dev>",
      to: [adminEmail],
      subject: `APK Forge — নতুন সাহায্যের বার্তা: ${name}`,
      text:
        `${name} APK Forge-এ সাহায্য চেয়েছেন।\n\n` +
        `${message}\n\n` +
        (hasImage ? "একটা স্ক্রিনশট জুড়ে দেওয়া হয়েছে — অ্যাডমিন ড্যাশবোর্ডের সাহায্য ইনবক্সে দেখুন।\n\n" : "") +
        `বিস্তারিত: https://apk-forge-beta.vercel.app (অ্যাডমিন ড্যাশবোর্ড → সাহায্য ইনবক্স)`,
    }),
  });

  return new Response(JSON.stringify({ ok: res.ok, status: res.status }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
