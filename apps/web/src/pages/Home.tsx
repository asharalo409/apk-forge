import {
  ArrowRight, BatteryFull, CheckCircle2, CloudUpload, Cpu, Download, FileArchive, Globe2, Hammer,
  Layers, Loader2, ScanSearch, ShieldCheck, Signal, Smartphone, Sparkles, Wifi, XCircle, Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { CountUp, Reveal } from "../components/ui";
import { fetchPublicBuilds } from "../lib/data";
import { formatBytes, type DetectionResult, type PublicBuild } from "../lib/types";
import { detectFromFileList } from "../lib/detect";
import { ParticleField, PipelineDiagram, TechMarquee, TerminalHero } from "../components/showcase";
import type { Page } from "../lib/types";
import { L } from "../lib/lang";

function features() {
  return [
  { icon: FileArchive, title: L("স্বয়ংক্রিয় শনাক্তকরণ", "Automatic Detection"), text: L("যেকোনো ZIP দিলেই হলো। APK Forge ফাইলগুলো যাচাই করে স্ট্যাটিক সাইট, React, Vite, Capacitor আর নেটিভ Android প্রজেক্ট চিনে নেয় — কোনো সেটিং বাছাই করতে হয় না।", "Drop in any ZIP. APK Forge inspects the files and recognises static sites, React, Vite, Capacitor and native Android projects — no settings to choose.") },
  { icon: Hammer, title: L("আসল APK বিল্ড", "Real APK Builds"), text: L("ওয়েব প্রজেক্ট Capacitor দিয়ে মুড়ে Android SDK আর Gradle দিয়ে কম্পাইল করা হয়। নেটিভ Android প্রজেক্ট বিল্ড হয় তাদের নিজের Gradle wrapper দিয়ে।", "Web projects are wrapped with Capacitor and compiled with the Android SDK and Gradle. Native Android projects are built with their own Gradle wrapper.") },
  { icon: ShieldCheck, title: L("নিরাপদ ও ব্যক্তিগত", "Safe & Private"), text: L("আপনার ZIP আর APK থাকে প্রাইভেট স্টোরেজে। ডাউনলোডে ব্যবহার হয় স্বল্পমেয়াদি সাইনড লিংক, আর বিল্ড চলে আলাদা, সাময়িক পরিবেশে।", "Your ZIP and APK live in private storage. Downloads use short-lived signed links, and builds run in isolated, temporary environments.") },
  { icon: Zap, title: L("কারিগরি ঝামেলা শূন্য", "Zero Technical Steps"), text: L("Java, Kotlin, Gradle বা Android Studio জানার দরকার নেই। আপলোড করুন, প্রগ্রেস বার দেখুন, অ্যাপ ডাউনলোড করুন।", "No Java, Kotlin, Gradle or Android Studio knowledge needed. Upload, wait for the progress bar, download your app.") },
  { icon: Layers, title: L("লাইভ বিল্ড কনসোল", "Live Build Console"), text: L("প্রতিটি ধাপ দেখুন — যাচাই, শনাক্ত, কম্পাইল, যাচাইকরণ — বিল্ড জব থেকে সরাসরি আসা আসল লগসহ।", "Watch every stage — inspecting, detecting, compiling, validating — with real logs streamed from the build job.") },
  { icon: CloudUpload, title: L("খরচ নিয়ে চিন্তা নেই", "No cost worries"), text: L("সাইন আপ থেকে APK ডাউনলোড — পুরো প্রক্রিয়াটাই ফ্রি। কোনো ক্রেডিট কার্ড লাগে না, কোনো লুকানো চার্জ নেই।", "From sign-up to APK download, the whole process is free. No credit card needed, no hidden charges.") },
  ];
}

function steps() {
  return [
  { n: 1, title: L("ZIP আপলোড করুন", "Upload your ZIP"), text: L("আপনার ওয়েবসাইট বা Android প্রজেক্টের ZIP ফাইলটি বাছাই করুন। অ্যাপের নাম আর আইকন ঐচ্ছিক।", "Select the ZIP file of your website or Android project. App name and icon are optional.") },
  { n: 2, title: L("আমরা শনাক্ত ও প্রস্তুত করি", "We detect & prepare"), text: L("প্ল্যাটফর্ম প্রজেক্টের ধরন চিনে নেয় আর ঠিকঠাক বিল্ড প্রক্রিয়াটি নিজে থেকেই প্রস্তুত করে।", "The platform identifies the project type and prepares exactly the right build process automatically.") },
  { n: 3, title: L("আমরা APK বিল্ড করি", "We build your APK"), text: L("আপনার প্রজেক্ট আসল Android APK-তে কম্পাইল হয় আর সংরক্ষণের আগে যাচাই করা হয়।", "Your project is compiled into a genuine Android APK and validated before it is stored.") },
  { n: 4, title: L("ডাউনলোড ও ইনস্টল", "Download & install"), text: L("APK ডাউনলোড করুন অথবা ফোন দিয়ে QR কোড স্ক্যান করুন। বিল্ড ইতিহাসে প্রতিটি সংস্করণ থাকে ৭ দিন।", "Download the APK or scan the QR code with your phone. Build history keeps every version for 7 days.") },
  ];
}

function supported() {
  return [
  { icon: Globe2, name: L("স্ট্যাটিক ওয়েবসাইট", "Static Websites"), detail: L("index.html-সহ HTML, CSS, JavaScript", "HTML, CSS, JavaScript with an index.html") },
  { icon: Sparkles, name: L("React অ্যাপ", "React Apps"), detail: L("React dependency-সহ package.json", "package.json with React dependencies") },
  { icon: Zap, name: L("Vite প্রজেক্ট", "Vite Projects"), detail: L("vite.config + স্ট্যাটিক সাইট তৈরি করে এমন build script", "vite.config + a build script that outputs a static site") },
  { icon: Smartphone, name: L("Capacitor / হাইব্রিড", "Capacitor / Hybrid"), detail: L("আগের Capacitor configuration-ই আবার ব্যবহার হয়", "Existing Capacitor configuration is reused") },
  { icon: Cpu, name: L("Java Android", "Java Android"), detail: L("Gradle wrapper-সহ Android Studio প্রজেক্ট", "Android Studio projects with Gradle wrapper") },
  { icon: Cpu, name: L("Kotlin Android", "Kotlin Android"), detail: L("settings.gradle.kts / build.gradle.kts প্রজেক্ট", "settings.gradle.kts / build.gradle.kts projects") },
  ];
}

function faqs() {
  return [
  { cat: "general", q: L("আমাকে কি প্রোগ্রামিং জানতে হবে?", "Do I need to know programming?"), a: L("না। ওয়েবসাইট বা Android প্রজেক্টের ZIP থাকলেই আপনি শুধু আপলোড করে Build চাপবেন। কারিগরি সব কাজ নিজে থেকেই হয়ে যায়।", "No. If you have a ZIP of a website or an Android project, you only upload it and press Build. Everything technical happens automatically.") },
  { cat: "build", q: L("কোন ZIP ফাইল APK হতে পারে?", "Which ZIP files can become an APK?"), a: L("যে ZIP-এ আছে ওয়েবসাইট (index.html), React/Vite প্রজেক্ট (package.json), অথবা পূর্ণাঙ্গ Android Studio প্রজেক্ট (settings.gradle আর একটি app module)। ভেতরে বিল্ডযোগ্য অ্যাপ না পেলে ঠিক কী নেই তা জানিয়ে দিই — আমরা কখনো ভুয়া ফলাফল দেখাই না।", "A ZIP containing a website (index.html), a React/Vite project (package.json), or a complete Android Studio project (settings.gradle and an app module). If we cannot find a buildable app inside, we tell you exactly what is missing — we never fake a result.") },
  { cat: "general", q: L("এটা কি সত্যিই ফ্রি?", "Is it really free?"), a: L("প্ল্যাটফর্মটি ফ্রি টিয়ারে (Vercel, Supabase, GitHub Actions) চালানোর জন্য তৈরি। ফ্রি বিল্ড মিনিট সীমিত, তাই প্রতি ব্যবহারকারীর দৈনিক সীমাসহ বিল্ডগুলো ন্যায্যভাবে লাইনে থাকে।", "The platform is designed to run on free tiers (Vercel, Supabase, GitHub Actions). Free build minutes are limited, so builds are queued fairly with daily limits per user.") },
  { cat: "build", q: L("Debug নাকি Release APK — কোনটা পাব?", "Debug or Release APK — which do I get?"), a: L("সাধারণভাবে আপনি পাবেন debug APK, যা যেকোনো Android ফোনে ইনস্টল হয়। Release বিল্ড পাওয়া যায় Advanced Settings-এ; Play Store-এ প্রকাশের জন্য পরে নিজের signing key লাগবে।", "By default you get a debug APK that installs on any Android phone. Release builds are available in Advanced Settings; for Play Store publishing you will later want your own signing key.") },
  { cat: "download", q: L("আমার ফাইল কতদিন থাকে?", "How long are my files kept?"), a: L("আপলোড করা ZIP সাধারণভাবে ২ দিন পর আর APK ৭ দিন পর মুছে যায়। মেয়াদ শেষের আগেই APK ডাউনলোড করে নিন।", "Uploaded ZIPs are deleted after 2 days and APKs after 7 days by default. Download your APK before it expires.") },
  { cat: "build", q: L("আমার বিল্ড ব্যর্থ হলো কেন?", "Why did my build fail?"), a: L("বিল্ড কনসোলে আসল এরর আর লগ দেখা যায়। সাধারণ কারণ: ZIP-এ জরুরি ফাইল নেই, ওয়েব প্রজেক্ট স্ট্যাটিক বিল্ড তৈরি করে না, অথবা Android প্রজেক্টে অন্য Gradle/JDK সংস্করণ লাগে।", "The Build Console shows the real error and logs. Common causes: the ZIP is missing key files, the web project does not produce a static build, or the Android project needs a different Gradle/JDK version.") },
  ];
}

/* FAQ with category tabs — the Jiro "FAQ Vendo" pattern he approved
   2026-12-04 ("তুমি দেখে কর"): tabs across the top, accordion below.
   Content and colours unchanged. */
function FaqSection() {
  const [tab, setTab] = useState("all");
  const tabs = [
    { id: "all", label: L("সব", "All") },
    { id: "general", label: L("সাধারণ", "General") },
    { id: "build", label: L("বিল্ড", "Build") },
    { id: "download", label: L("ডাউনলোড", "Download") },
  ];
  const list = faqs().filter((f) => tab === "all" || f.cat === tab);
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-center text-xs font-semibold text-accent-500">{L("সাধারণ জিজ্ঞাসা", "FAQ")}</p>
      <h2 className="mt-2 text-center font-display text-2xl font-semibold tracking-tight sm:text-3xl">{L("সচরাচর জিজ্ঞাসিত প্রশ্ন", "Frequently asked questions")}</h2>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${tab === t.id ? "bg-accent-500 text-white" : "bg-slate-500/10 text-slate-500 hover:bg-slate-500/15 dark:text-slate-300"}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-6 space-y-3">
        {list.map((f, i) => (
          <Reveal key={f.q} delay={i * 60}>
          <details className="card group p-5" open={i === 0}>
            <summary className="cursor-pointer font-display text-sm font-semibold marker:text-accent-500">{f.q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{f.a}</p>
          </details>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function flow() {
  return [
  { icon: FileArchive, label: "project.zip", sub: L("আপনার আপলোড", "Your upload") },
  { icon: ScanSearch, label: L("স্বয়ংক্রিয় শনাক্ত", "Auto-detect"), sub: L("ধরন ও ফ্রেমওয়ার্ক", "Type & framework") },
  { icon: Hammer, label: L("ক্লাউড বিল্ড", "Cloud build"), sub: "SDK + Gradle" },
  { icon: Smartphone, label: "app.apk", sub: L("যাচাই করা ও প্রস্তুত", "Validated & ready") },
  ];
}

/* Landing-page ZIP check (audit 3.1): runs entirely in the visitor's browser —
   nothing is uploaded. Uses the same detection as the Builder. */
function ZipDemo({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [err, setErr] = useState("");

  async function check(file: File) {
    setBusy(true); setErr(""); setResult(null); setFileName(file.name);
    try {
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(file);
      const names = Object.keys(zip.files);
      setResult(detectFromFileList(names));
    } catch {
      setErr(L("ZIP ফাইলটি পড়া যায়নি — ফাইলটি ঠিক আছে তো?", "Could not read that ZIP — is the file intact?"));
    } finally { setBusy(false); }
  }

  const ok = result && result.type !== "unknown";
  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
      <div className="card p-5 sm:p-6">
        <h2 className="text-center font-display text-xl font-semibold tracking-tight sm:text-2xl">{L("আগে যাচাই করে দেখুন — সাইন ইন লাগবে না", "Try it first — no sign-in needed")}</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500 dark:text-slate-400">
          {L("আপনার প্রজেক্টের ZIP-টি এখানে ছেড়ে দিন — APK Forge চিনতে পারে কিনা এখনই দেখুন। ফাইল কোথাও আপলোড হয় না, যাচাই শুধু আপনার ব্রাউজারেই হয়।", "Drop your project ZIP here and see instantly whether APK Forge recognises it. Nothing is uploaded — the check runs only in your browser.")}
        </p>
        <label
          className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${dragOver ? "border-accent-500 bg-accent-500/5" : "border-slate-300 hover:border-accent-400 dark:border-white/15"}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) void check(f); }}
        >
          <input type="file" accept=".zip,application/zip" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void check(f); e.target.value = ""; }} />
          {busy ? <Loader2 size={26} className="animate-spin text-accent-500" /> : <ScanSearch size={26} className="text-accent-500" />}
          <span className="mt-2 font-display text-sm font-semibold">{busy ? L("যাচাই হচ্ছে…", "Checking…") : fileName || L("ZIP ফাইল বাছুন বা এখানে ছেড়ে দিন", "Choose a ZIP file or drop it here")}</span>
          <span className="mt-1 text-xs text-slate-400">{L("সর্বোচ্চ ১০০ MB", "Up to 100 MB")}</span>
        </label>
        {err && <p className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{err}</p>}
        {result && (
          <div className={`mt-4 rounded-2xl p-4 ${ok ? "bg-emerald-500/10" : "bg-amber-500/10"}`}>
            <p className="flex items-center gap-2 font-display text-sm font-semibold">
              {ok ? <CheckCircle2 size={17} className="text-emerald-500" /> : <XCircle size={17} className="text-amber-500" />}
              {ok ? L(`শনাক্ত হয়েছে: ${result.framework}`, `Detected: ${result.framework}`) : L("এই ZIP-এ সমর্থিত প্রজেক্ট পাওয়া যায়নি", "No supported project found in this ZIP")}
            </p>
            <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-300">
              {result.reasons.slice(0, 4).map((r) => <li key={r}>• {r}</li>)}
            </ul>
            <button type="button" className="btn-primary mt-3 !px-4 !py-2 text-xs" onClick={() => onNavigate(ok ? "builder" : "docs")}>
              {ok ? L("বিল্ডারে গিয়ে APK বানান", "Build the APK in the Builder") : L("কোন প্রজেক্ট চলে — নির্দেশিকা দেখুন", "See which projects work — read the guide")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function RecentBuilds({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const [builds, setBuilds] = useState<PublicBuild[]>([]);
  useEffect(() => {
    let alive = true;
    fetchPublicBuilds().then((rows) => { if (alive) setBuilds(rows.slice(0, 4)); }).catch(() => { /* gallery strip is optional */ });
    return () => { alive = false; };
  }, []);
  if (builds.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-accent-500">{L("আসল প্রমাণ", "Real proof")}</p>
          <h2 className="mt-1.5 font-display text-xl font-semibold tracking-tight sm:text-2xl">{L("সাম্প্রতিক আসল বিল্ড", "Recent real builds")}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{L("এই অ্যাপগুলো সত্যিই APK Forge দিয়ে বানানো — গ্যালারিতে গিয়ে প্রিভিউ চালিয়ে দেখতে পারবেন।", "These apps were really built with APK Forge — open the gallery to run a live preview.")}</p>
        </div>
        <button type="button" onClick={() => onNavigate("gallery")} className="btn-ghost px-4 py-2 text-sm">
          {L("গ্যালারি দেখুন", "View gallery")} <ArrowRight size={15} />
        </button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {builds.map((b) => (
          <button key={b.id} type="button" onClick={() => onNavigate("gallery")} className="card flex items-center gap-3 p-3.5 text-left">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-emerald-500 text-white"><Smartphone size={18} /></span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{b.app_name || "Android App"}</span>
              <span className="block truncate text-xs text-slate-400">{formatBytes(b.apk_size ?? b.aab_size)} · v{b.version_name} · {b.builder_name}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Home({ onNavigate }: { onNavigate: (p: Page) => void }) {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <ParticleField />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div className="text-center lg:text-left">
          <div className="animate-fade-up">
            <span className="badge border border-accent-500/25 bg-accent-500/10 px-3.5 py-1.5 text-accent-600 dark:text-accent-300">
              <Hammer size={13} /> {L("স্বয়ংক্রিয় ZIP → APK প্ল্যাটফর্ম", "Automatic ZIP → APK platform")}
            </span>
          </div>
          <h1 className="mt-7 animate-fade-up font-display text-[42px] font-semibold leading-[1.08] tracking-tight [animation-delay:80ms] sm:text-6xl">
            {L("আপনার ZIP থেকে বানান", "Turn Your ZIP Into")} <span className="text-accent-500">{L("Android অ্যাপ", "An Android App")}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl animate-fade-up text-base leading-relaxed text-slate-500 [animation-delay:160ms] dark:text-slate-400 sm:text-lg lg:mx-0">
            {L("আপনার প্রজেক্টের ZIP আপলোড করুন। APK Forge নিজে থেকেই শনাক্ত করবে, প্রস্তুত করবে, বিল্ড করবে আর আপনার Android APK তৈরি করে দেবে।", "Upload your project ZIP. APK Forge will automatically detect, prepare, build and generate your Android APK.")}
          </p>
          <div className="mt-9 flex animate-fade-up flex-wrap items-center justify-center gap-3 [animation-delay:240ms] lg:justify-start">
            <button className="btn-primary px-7 py-3.5 text-base" onClick={() => onNavigate("builder")}>
              <CloudUpload size={19} /> {L("ZIP আপলোড করে APK বানান", "Upload ZIP & Build APK")}
            </button>
            <button className="btn-ghost px-7 py-3.5 text-base" onClick={() => onNavigate("docs")}>
              {L("কীভাবে কাজ করে", "How it works")} <ArrowRight size={17} />
            </button>
          </div>
          <p className="mt-5 animate-fade-up text-xs text-slate-400 [animation-delay:320ms]">{L("কোডিং জানা লাগবে না · আসল, যাচাই করা APK ফাইল · বিল্ড করতে ফ্রি সাইন-ইন লাগবে (৩০ সেকেন্ড) — তার আগে ZIP যাচাই করে দেখতে পারবেন", "No coding knowledge needed · Real, validated APK files · Building needs a free sign-in (30 seconds) — check your ZIP first, free")}</p>

              {/* Animated product stats — real platform limits */}
              <div className="mx-auto mt-10 grid max-w-lg grid-cols-2 gap-x-4 gap-y-6 animate-fade-up [animation-delay:400ms] sm:grid-cols-4 lg:mx-0">
                <div>
                  <p className="font-display text-[26px] font-semibold leading-none tabular-nums"><CountUp end={100} /></p>
                  <p className="mt-1.5 text-xs font-medium text-slate-400">{L("MB পর্যন্ত ZIP", "MB max ZIP")}</p>
                </div>
                <div>
                  <p className="font-display text-[26px] font-semibold leading-none tabular-nums"><CountUp end={10} /></p>
                  <p className="mt-1.5 text-xs font-medium text-slate-400">{L("বিল্ডের ধাপ", "Build stages")}</p>
                </div>
                <div>
                  <p className="font-display text-[26px] font-semibold leading-none tabular-nums"><CountUp end={7} /></p>
                  <p className="mt-1.5 text-xs font-medium text-slate-400">{L("দিন APK সংরক্ষণ", "Days APK kept")}</p>
                </div>
                <div>
                  <p className="font-display text-[26px] font-semibold leading-none tabular-nums"><CountUp end={0} prefix="$" /></p>
                  <p className="mt-1.5 text-xs font-medium text-slate-400">{L("খরচ — ফ্রি", "Cost — free")}</p>
                </div>
              </div>
            </div>

            {/* Phone mockup v5 — after his annotated screenshot 2026-12-04:
                the v4 rotateY side strips poked out at the corners as
                white patches and the side never read as a side. Now the
                thickness is two full steel silhouettes stacked behind the
                front (offset left/down) — a clean metal edge with NO
                corner artifacts. Inside, the screen is a real iOS home
                screen: clock + progress widgets on the wallpaper, the
                build console as a glass sheet, and an iOS dock. */}
            <div className="phone-scene relative mx-auto w-full max-w-[370px] select-none" aria-hidden="true">
              <div className="phone-3d relative mx-auto w-[284px] sm:w-[304px]">
                {/* v7 — the side, at last, the way the render shows it and
                    he marked it (green strokes on the reference): ONE deep
                    steel silhouette offset ONLY to the left (no vertical
                    shift, single layer), so a uniform metal band runs the
                    whole left edge and around both corners — no white
                    corner patches, no thick grey slab. The frame gradient
                    is evened out so the corners no longer flare white, and
                    the blurred floor ellipse (a pale patch at the bottom
                    right in his screenshots) is gone. */}
                <div className="absolute inset-0 -translate-x-3 rounded-[2.9rem] bg-gradient-to-b from-slate-500 via-slate-700 to-slate-500" />
                {/* Front face */}
                <div className="relative rounded-[2.9rem] bg-gradient-to-br from-zinc-300 via-zinc-400 to-zinc-400 p-[3px]">
                  {/* Side buttons — mute + volume sit ON the steel side
                      band (left), power on the frame edge (right) */}
                  <span className="absolute -left-[11px] top-[102px] h-6 w-[3.5px] rounded-full bg-slate-800" />
                  <span className="absolute -left-[11px] top-[138px] h-12 w-[3.5px] rounded-full bg-slate-800" />
                  <span className="absolute -left-[11px] top-[194px] h-12 w-[3.5px] rounded-full bg-slate-800" />
                  <span className="absolute -right-[3.5px] top-[148px] h-[74px] w-[3.5px] rounded-full bg-zinc-500" />
                  {/* Black bezel */}
                  <div className="rounded-[2.78rem] bg-black p-[6px]">
                    {/* Screen — vivid iOS-style wallpaper */}
                    <div className="relative overflow-hidden rounded-[2.42rem] bg-[linear-gradient(165deg,#1d4ed8_0%,#6d28d9_42%,#be185d_78%,#ea580c_115%)] px-4 pb-4 pt-3 text-white">
                      {/* Status bar + Dynamic Island */}
                      <div className="relative flex items-center justify-between px-1.5 text-[11px] font-semibold text-white">
                        <span className="tabular-nums tracking-wide">9:41</span>
                        <span className="absolute left-1/2 top-[-2px] flex h-[22px] w-[86px] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-2.5 ring-1 ring-white/[.07]">
                          <span className="relative h-[8px] w-[8px] rounded-full bg-navy-800 ring-1 ring-white/15">
                            <span className="absolute left-[1.5px] top-[1.5px] h-[3px] w-[3px] rounded-full bg-sky-400/70" />
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Signal size={12} />
                          <Wifi size={12} />
                          <BatteryFull size={15} />
                        </span>
                      </div>
                      {/* iOS widgets on the wallpaper — clock + build ring */}
                      <div className="relative mt-6 flex gap-3">
                        <div className="flex-1 rounded-[1.35rem] bg-white/[.16] px-3.5 py-3 ring-1 ring-white/20 backdrop-blur-md">
                          <p className="font-display text-[26px] font-semibold leading-none tabular-nums">9:41</p>
                          <p className="mt-1.5 text-[10.5px] font-medium text-white/85">{L("শুক্রবার, ৪ ডিসেম্বর", "Friday, December 4")}</p>
                        </div>
                        <div className="flex items-center gap-2.5 rounded-[1.35rem] bg-black/[.28] py-3 pl-3 pr-3.5 ring-1 ring-white/20 backdrop-blur-md">
                          <span className="relative block h-11 w-11">
                            <svg viewBox="0 0 44 44" className="h-11 w-11 -rotate-90">
                              <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="5" />
                              <circle cx="22" cy="22" r="18" fill="none" stroke="#fb923c" strokeWidth="5" strokeLinecap="round" strokeDasharray="113" strokeDashoffset="16" />
                            </svg>
                            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold tabular-nums">86%</span>
                          </span>
                          <span className="text-[10.5px] font-semibold leading-tight text-white/90">{L("বিল্ড", "Build")}<br />{L("চলছে", "running")}</span>
                        </div>
                      </div>
                      {/* Build console on a dark glass sheet */}
                      <div className="relative mt-3 rounded-[1.55rem] bg-navy-950/[.68] px-4 pb-4 pt-4 shadow-xl ring-1 ring-white/15 backdrop-blur-md">
                        <div className="flex items-center gap-3">
                          <span className="flex h-[50px] w-[50px] items-center justify-center rounded-[14px] bg-accent-500 shadow-inner ring-1 ring-white/25"><Smartphone size={23} /></span>
                          <span>
                            <span className="block font-display text-[15px] font-semibold leading-tight">My App</span>
                            <span className="block text-[11px] text-slate-400">com.myapp · v1.0</span>
                          </span>
                          <span className="ml-auto font-display text-[21px] font-semibold tabular-nums text-accent-300">86%</span>
                        </div>
                        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                          <div className="bar-fill h-full rounded-full bg-accent-400" />
                        </div>
                        <div className="mt-4 space-y-3 text-[13px]">
                          <p className="flex items-center gap-2.5 text-slate-200"><CheckCircle2 size={15} className="shrink-0 text-emerald-400" /> {L("ZIP আপলোড হচ্ছে", "Uploading ZIP")}</p>
                          <p className="flex items-center gap-2.5 text-slate-200"><CheckCircle2 size={15} className="shrink-0 text-emerald-400" /> {L("প্রজেক্টের ধরন শনাক্ত হচ্ছে", "Detecting project type")}</p>
                          <p className="flex items-center gap-2.5 font-semibold text-white"><Loader2 size={15} className="shrink-0 animate-spin text-accent-300" /> {L("অ্যাপ কম্পাইল হচ্ছে", "Compiling application")}</p>
                          <p className="flex items-center gap-2.5 text-slate-500"><span className="ml-0.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-slate-600" /> {L("Android APK তৈরি হচ্ছে", "Generating Android APK")}</p>
                        </div>
                        <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-accent-500 py-2.5 font-display text-sm font-semibold">
                          <Download size={16} /> {L("APK ডাউনলোড", "Download APK")}
                        </div>
                      </div>
                      {/* Home indicator (the iOS dock was removed at his
                          word 2026-12-04 — "নিচের এগুলো বাদ দাও") */}
                      <div className="mx-auto mt-4 h-[5px] w-28 rounded-full bg-white/50" />
                      {/* Glass sheen + edge light, like light on real glass */}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[.13] via-transparent to-transparent" />
                      <div className="pointer-events-none absolute -left-12 -top-20 h-48 w-28 rotate-12 bg-white/[.07] blur-md" />
                      <div className="pointer-events-none absolute inset-0 rounded-[2.42rem] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14),inset_-14px_0_24px_-12px_rgba(255,255,255,0.25)]" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="chip-pop absolute -left-3 top-14 sm:-left-8" style={{ animationDelay: "600ms" }}>
                <span className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-bold text-slate-700 shadow-lift backdrop-blur dark:border-white/15 dark:bg-navy-900/90 dark:text-slate-100"><FileArchive size={14} className="text-accent-500" /> project.zip</span>
              </div>
              <div className="chip-pop absolute -right-2 top-40 sm:-right-6" style={{ animationDelay: "1000ms" }}>
                <span className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-bold text-slate-700 shadow-lift backdrop-blur dark:border-white/15 dark:bg-navy-900/90 dark:text-slate-100"><CheckCircle2 size={14} className="text-emerald-500" /> {L("যাচাই সম্পন্ন", "Validated")}</span>
              </div>
              <div className="chip-pop absolute -left-2 bottom-8 sm:-left-5" style={{ animationDelay: "1400ms" }}>
                <span className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-bold text-slate-700 shadow-lift backdrop-blur dark:border-white/15 dark:bg-navy-900/90 dark:text-slate-100"><Zap size={14} className="text-amber-500" /> {L("সম্পূর্ণ ফ্রি", "100% free")}</span>
              </div>
            </div>
          </div>

          {/* Flow visual */}
          <div className="mx-auto mt-16 max-w-3xl animate-fade-up [animation-delay:400ms]">
            <div className="card flex flex-col items-stretch gap-2 p-4 sm:flex-row sm:items-center sm:gap-0 sm:p-5">
              {flow().map((f, i) => (
                <div key={f.label} className="flex flex-1 items-center">
                  <div className="flex flex-1 items-center gap-3 px-2">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${i === flow().length - 1 ? "bg-emerald-500" : "bg-accent-500"}`}>
                      <f.icon size={20} />
                    </span>
                    <span className="text-left">
                      <span className="block font-display text-sm font-semibold leading-tight">{f.label}</span>
                      <span className="block text-xs text-slate-400">{f.sub}</span>
                    </span>
                  </div>
                  {i < flow().length - 1 && <ArrowRight size={16} className="hidden shrink-0 text-slate-300 dark:text-slate-600 sm:block" />}
                </div>
              ))}
            </div>
          </div>

          {/* Live terminal + pipeline */}
          <div className="mx-auto mt-12 grid max-w-5xl items-stretch gap-6 animate-fade-up [animation-delay:480ms] lg:grid-cols-2">
            <TerminalHero />
            <PipelineDiagram />
          </div>
        </div>
      </section>

      <TechMarquee />

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-center text-xs font-semibold text-accent-500">{L("কেন APK Forge", "Why APK Forge")}</p>
        <h2 className="mt-2 text-center font-display text-2xl font-semibold tracking-tight sm:text-3xl">{L("সবকিছু হয় নিজে থেকেই", "Everything happens automatically")}</h2>
        {/* Bento grid — the Jiro "Features 01 Learn.AI" pattern he
            approved 2026-12-04: one large hero card, smaller cards
            around it. Same six features, same colours. */}
        <div className="mt-9 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {features().map((f, i) => (
            <Reveal key={f.title} delay={i * 80} className={i === 0 ? "col-span-2 lg:row-span-2" : i === 5 ? "col-span-2 lg:col-span-1" : ""}>
            <div className="card card-hover group flex h-full flex-col p-6">
              <div className={`flex items-center justify-center rounded-xl bg-accent-500/10 text-accent-500 ring-1 ring-inset ring-accent-500/20 transition-colors duration-300 group-hover:bg-accent-500 group-hover:text-white ${i === 0 ? "h-14 w-14" : "h-12 w-12"}`}>
                <f.icon size={i === 0 ? 26 : 22} />
              </div>
              <h3 className={`mt-4 font-display font-semibold ${i === 0 ? "text-lg sm:text-xl" : "text-base"}`}>{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{f.text}</p>
              {i === 0 && (
                <div className="mt-auto pt-5">
                  <div className="rounded-2xl bg-slate-500/[.06] p-4 dark:bg-white/[.04]">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-300">
                      <span>project.zip</span><span className="text-accent-500">86%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-500/15">
                      <div className="h-full w-[86%] rounded-full bg-accent-500" />
                    </div>
                    <div className="mt-3 space-y-1.5 text-xs text-slate-400">
                      <p className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-emerald-500" /> index.html · package.json · src/</p>
                      <p className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-emerald-500" /> {L("ধরন: React + Vite শনাক্ত হয়েছে", "Detected: React + Vite")}</p>
                      <p className="flex items-center gap-1.5"><Loader2 size={13} className="animate-spin text-accent-500" /> {L("কম্পাইল চলছে…", "Compiling…")}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            </Reveal>
          ))}
        </div>
      </section>

      <ZipDemo onNavigate={onNavigate} />
      <RecentBuilds onNavigate={onNavigate} />
      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-center text-xs font-semibold text-accent-500">{L("প্রক্রিয়া", "Process")}</p>
        <h2 className="mt-2 text-center font-display text-2xl font-semibold tracking-tight sm:text-3xl">{L("কীভাবে কাজ করে", "How It Works")}</h2>
        <div className="relative mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pointer-events-none absolute left-0 right-0 top-10 hidden border-t border-dashed border-slate-300 dark:border-white/10 lg:block" />
          {steps().map((s, i) => (
            <Reveal key={s.n} delay={i * 90}>
            <div className="card card-hover relative h-full p-6">
              <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-accent-500 font-display text-base font-semibold text-white">
                {s.n}
              </span>
              <h3 className="mt-4 font-display text-base font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{s.text}</p>
            </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Supported */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-center text-xs font-semibold text-accent-500">{L("সামঞ্জস্য", "Compatibility")}</p>
        <h2 className="mt-2 text-center font-display text-2xl font-semibold tracking-tight sm:text-3xl">{L("যেসব প্রজেক্ট চলবে", "Supported project types")}</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-slate-500 dark:text-slate-400">
          {L("শনাক্তকরণে একসঙ্গে কয়েকটি ফাইল-সূচক ব্যবহার হয় — কখনো শুধু একটি ফাইলের নাম নয়।", "Detection uses several file indicators together — never just one filename.")}
        </p>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {supported().map((s, i) => (
            <Reveal key={s.name} delay={i * 70}>
            <div className="card card-hover flex h-full items-start gap-4 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500 ring-1 ring-inset ring-emerald-500/20">
                <s.icon size={20} />
              </div>
              <div>
                <p className="font-display text-sm font-semibold">{s.name}</p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{s.detail}</p>
              </div>
              <CheckCircle2 size={17} className="ml-auto shrink-0 text-emerald-500" />
            </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ — tabbed (Jiro FAQ Vendo pattern) */}
      <FaqSection />

      {/* Free tier — the limits, stated up front */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <div className="card p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold tracking-tight">{L("ফ্রি টিয়ারে যা পাবেন", "What the free tier includes")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              L("প্রতিদিন ন্যায্য সীমায় ফ্রি বিল্ড — আপনার সীমা ড্যাশবোর্ডে দেখা যায়", "Free builds within a fair daily limit — see your limit on the dashboard"),
              L("ZIP সর্বোচ্চ ১০০ MB", "ZIP up to 100 MB"),
              L("প্রতিটি বিল্ড সংস্করণ থাকে ৭ দিন", "Every build version is kept for 7 days"),
              L("APK ও AAB — দুই ফরম্যাটই ফ্রি", "APK and AAB — both formats are free"),
            ].map((t) => (
              <p key={t} className="flex items-start gap-2 text-sm text-slate-500 dark:text-slate-400">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" /> {t}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-accent-600 px-6 py-12 text-center text-white sm:px-12">
          <h2 className="relative font-display text-2xl font-semibold tracking-tight sm:text-3xl">{L("আপনার ZIP থেকে অ্যাপ বানাতে প্রস্তুত তো?", "Ready to turn your ZIP into an app?")}</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/80">
            {L("প্রজেক্ট আপলোড করুন, APK Forge-কে শনাক্ত আর বিল্ড করতে দিন, তারপর APK ডাউনলোড করুন অথবা ফোন দিয়ে QR কোড স্ক্যান করুন।", "Upload your project, let APK Forge detect and build it, then download your APK or scan a QR code with your phone.")}
          </p>
          <button className="relative mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 font-display text-base font-semibold text-accent-600 transition-colors duration-300 hover:bg-slate-100"
            onClick={() => onNavigate("builder")}>
            <Download size={18} /> {L("বিল্ড শুরু করুন — একদম ফ্রি", "Start building — it's free")}
          </button>
        </div>
      </section>
    </div>
  );
}
