import {
  ArrowRight, CheckCircle2, CloudUpload, Cpu, Download, FileArchive, Globe2, Hammer,
  Layers, ScanSearch, ShieldCheck, Smartphone, Sparkles, Zap,
} from "lucide-react";
import type { Page } from "../lib/types";

const FEATURES = [
  { icon: FileArchive, title: "Automatic Detection", text: "Drop in any ZIP. APK Forge inspects the files and recognises static sites, React, Vite, Capacitor and native Android projects — no settings to choose." },
  { icon: Hammer, title: "Real APK Builds", text: "Web projects are wrapped with Capacitor and compiled with the Android SDK and Gradle. Native Android projects are built with their own Gradle wrapper." },
  { icon: ShieldCheck, title: "Safe & Private", text: "Your ZIP and APK live in private storage. Downloads use short-lived signed links, and builds run in isolated, temporary environments." },
  { icon: Zap, title: "Zero Technical Steps", text: "No Java, Kotlin, Gradle or Android Studio knowledge needed. Upload, wait for the progress bar, download your app." },
  { icon: Layers, title: "Live Build Console", text: "Watch every stage — inspecting, detecting, compiling, validating — with real logs streamed from the build job." },
  { icon: CloudUpload, title: "$0 Infrastructure", text: "Runs on free tiers: Vercel hosting, Supabase database & storage, and GitHub Actions as the build runner." },
];

const STEPS = [
  { n: 1, title: "Upload your ZIP", text: "Select the ZIP file of your website or Android project. App name and icon are optional." },
  { n: 2, title: "We detect & prepare", text: "The platform identifies the project type and prepares exactly the right build process automatically." },
  { n: 3, title: "We build your APK", text: "Your project is compiled into a genuine Android APK and validated before it is stored." },
  { n: 4, title: "Download & install", text: "Download the APK or scan the QR code with your phone. Build history keeps every version for 7 days." },
];

const SUPPORTED = [
  { icon: Globe2, name: "Static Websites", detail: "HTML, CSS, JavaScript with an index.html" },
  { icon: Sparkles, name: "React Apps", detail: "package.json with React dependencies" },
  { icon: Zap, name: "Vite Projects", detail: "vite.config + a build script that outputs a static site" },
  { icon: Smartphone, name: "Capacitor / Hybrid", detail: "Existing Capacitor configuration is reused" },
  { icon: Cpu, name: "Java Android", detail: "Android Studio projects with Gradle wrapper" },
  { icon: Cpu, name: "Kotlin Android", detail: "settings.gradle.kts / build.gradle.kts projects" },
];

const FAQS = [
  { q: "Do I need to know programming?", a: "No. If you have a ZIP of a website or an Android project, you only upload it and press Build. Everything technical happens automatically." },
  { q: "Which ZIP files can become an APK?", a: "A ZIP containing a website (index.html), a React/Vite project (package.json), or a complete Android Studio project (settings.gradle and an app module). If we cannot find a buildable app inside, we tell you exactly what is missing — we never fake a result." },
  { q: "Is it really free?", a: "The platform is designed to run on free tiers (Vercel, Supabase, GitHub Actions). Free build minutes are limited, so builds are queued fairly with daily limits per user." },
  { q: "Debug or Release APK — which do I get?", a: "By default you get a debug APK that installs on any Android phone. Release builds are available in Advanced Settings; for Play Store publishing you will later want your own signing key." },
  { q: "How long are my files kept?", a: "Uploaded ZIPs are deleted after 2 days and APKs after 7 days by default. Download your APK before it expires." },
  { q: "Why did my build fail?", a: "The Build Console shows the real error and logs. Common causes: the ZIP is missing key files, the web project does not produce a static build, or the Android project needs a different Gradle/JDK version." },
];

const FLOW = [
  { icon: FileArchive, label: "project.zip", sub: "Your upload" },
  { icon: ScanSearch, label: "Auto-detect", sub: "Type & framework" },
  { icon: Hammer, label: "Cloud build", sub: "SDK + Gradle" },
  { icon: Smartphone, label: "app.apk", sub: "Validated & ready" },
];

export default function Home({ onNavigate }: { onNavigate: (p: Page) => void }) {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 h-[28rem] w-[54rem] -translate-x-1/2 rounded-full bg-accent-500/20 blur-3xl dark:bg-accent-500/25" />
          <div className="absolute -left-32 top-24 h-72 w-72 animate-drift rounded-full bg-blue-500/15 blur-3xl" />
          <div className="absolute -right-32 top-40 h-72 w-72 animate-drift rounded-full bg-violet-500/15 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(100,116,139,.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(100,116,139,.08)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_65%_60%_at_50%_0%,black,transparent)]" />
        </div>
        <div className="relative mx-auto max-w-4xl px-4 pb-14 pt-16 text-center sm:pt-24">
          <div className="animate-fade-up">
            <span className="badge border border-accent-500/25 bg-accent-500/10 px-3.5 py-1.5 text-accent-600 dark:text-accent-300">
              <Sparkles size={13} /> Automatic ZIP → APK platform
            </span>
          </div>
          <h1 className="mt-7 animate-fade-up font-display text-[42px] font-bold leading-[1.08] tracking-tight [animation-delay:80ms] sm:text-6xl">
            Turn Your ZIP Into <span className="gradient-text">An Android App</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl animate-fade-up text-base leading-relaxed text-slate-500 [animation-delay:160ms] dark:text-slate-400 sm:text-lg">
            Upload your project ZIP. APK Forge will automatically detect, prepare, build and generate your Android APK.
          </p>
          <div className="mt-9 flex animate-fade-up flex-wrap items-center justify-center gap-3 [animation-delay:240ms]">
            <button className="btn-primary px-7 py-3.5 text-base" onClick={() => onNavigate("builder")}>
              <CloudUpload size={19} /> Upload ZIP &amp; Build APK
            </button>
            <button className="btn-ghost px-7 py-3.5 text-base" onClick={() => onNavigate("docs")}>
              How it works <ArrowRight size={17} />
            </button>
          </div>
          <p className="mt-5 animate-fade-up text-xs text-slate-400 [animation-delay:320ms]">No coding knowledge needed · Free to start · Real, validated APK files</p>

          {/* Flow visual */}
          <div className="mx-auto mt-14 max-w-3xl animate-fade-up [animation-delay:400ms]">
            <div className="card flex flex-col items-stretch gap-2 p-4 sm:flex-row sm:items-center sm:gap-0 sm:p-5">
              {FLOW.map((f, i) => (
                <div key={f.label} className="flex flex-1 items-center">
                  <div className="flex flex-1 items-center gap-3 px-2">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-glow ${i === FLOW.length - 1 ? "animate-float bg-gradient-to-br from-emerald-500 to-teal-600" : "bg-gradient-to-br from-blue-600 via-accent-500 to-violet-600"}`}>
                      <f.icon size={20} />
                    </span>
                    <span className="text-left">
                      <span className="block font-display text-sm font-semibold leading-tight">{f.label}</span>
                      <span className="block text-xs text-slate-400">{f.sub}</span>
                    </span>
                  </div>
                  {i < FLOW.length - 1 && <ArrowRight size={16} className="hidden shrink-0 text-slate-300 dark:text-slate-600 sm:block" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[.14em] text-accent-500">Why APK Forge</p>
        <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">Everything happens automatically</h2>
        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card card-hover group p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/15 via-accent-500/15 to-violet-600/15 text-accent-500 ring-1 ring-inset ring-accent-500/20 transition duration-300 group-hover:from-blue-600 group-hover:via-accent-500 group-hover:to-violet-600 group-hover:text-white">
                <f.icon size={22} />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[.14em] text-accent-500">Process</p>
        <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">How It Works</h2>
        <div className="relative mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pointer-events-none absolute left-0 right-0 top-10 hidden border-t border-dashed border-slate-300 dark:border-white/10 lg:block" />
          {STEPS.map((s) => (
            <div key={s.n} className="card card-hover relative p-6">
              <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 via-accent-500 to-violet-600 font-display text-base font-bold text-white shadow-glow">
                {s.n}
              </span>
              <h3 className="mt-4 font-display text-base font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Supported */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[.14em] text-accent-500">Compatibility</p>
        <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">Supported project types</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-slate-500 dark:text-slate-400">
          Detection uses several file indicators together — never just one filename.
        </p>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORTED.map((s) => (
            <div key={s.name} className="card card-hover flex items-start gap-4 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500 ring-1 ring-inset ring-emerald-500/20">
                <s.icon size={20} />
              </div>
              <div>
                <p className="font-display text-sm font-semibold">{s.name}</p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{s.detail}</p>
              </div>
              <CheckCircle2 size={17} className="ml-auto shrink-0 text-emerald-500" />
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[.14em] text-accent-500">FAQ</p>
        <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">Frequently asked questions</h2>
        <div className="mt-9 space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="card group p-5">
              <summary className="cursor-pointer font-display text-sm font-semibold marker:text-accent-500">{f.q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-accent-600 to-violet-700 px-6 py-12 text-center text-white shadow-glow-lg sm:px-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <h2 className="relative font-display text-2xl font-bold tracking-tight sm:text-3xl">Ready to turn your ZIP into an app?</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/80">
            Upload your project, let APK Forge detect and build it, then download your APK or scan a QR code with your phone.
          </p>
          <button className="relative mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 font-display text-base font-semibold text-accent-600 shadow-lift transition duration-300 hover:scale-[1.02] hover:bg-slate-50"
            onClick={() => onNavigate("builder")}>
            <Download size={18} /> Start building — it&apos;s free
          </button>
        </div>
      </section>
    </div>
  );
}
