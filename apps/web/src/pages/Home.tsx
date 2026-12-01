import {
  ArrowRight, CheckCircle2, CloudUpload, Cpu, Download, FileArchive, Globe2, Hammer,
  Layers, ScanSearch, ShieldCheck, Smartphone, Sparkles, Zap,
} from "lucide-react";
import type { Page } from "../lib/types";

const FEATURES = [
  { icon: FileArchive, title: "স্বয়ংক্রিয় শনাক্তকরণ", text: "যেকোনো ZIP দিলেই হলো। APK Forge ফাইলগুলো যাচাই করে স্ট্যাটিক সাইট, React, Vite, Capacitor আর নেটিভ Android প্রজেক্ট চিনে নেয় — কোনো সেটিং বাছাই করতে হয় না।" },
  { icon: Hammer, title: "আসল APK বিল্ড", text: "ওয়েব প্রজেক্ট Capacitor দিয়ে মুড়ে Android SDK আর Gradle দিয়ে কম্পাইল করা হয়। নেটিভ Android প্রজেক্ট বিল্ড হয় তাদের নিজের Gradle wrapper দিয়ে।" },
  { icon: ShieldCheck, title: "নিরাপদ ও ব্যক্তিগত", text: "আপনার ZIP আর APK থাকে প্রাইভেট স্টোরেজে। ডাউনলোডে ব্যবহার হয় স্বল্পমেয়াদি সাইনড লিংক, আর বিল্ড চলে আলাদা, সাময়িক পরিবেশে।" },
  { icon: Zap, title: "কারিগরি ঝামেলা শূন্য", text: "Java, Kotlin, Gradle বা Android Studio জানার দরকার নেই। আপলোড করুন, প্রগ্রেস বার দেখুন, অ্যাপ ডাউনলোড করুন।" },
  { icon: Layers, title: "লাইভ বিল্ড কনসোল", text: "প্রতিটি ধাপ দেখুন — যাচাই, শনাক্ত, কম্পাইল, যাচাইকরণ — বিল্ড জব থেকে সরাসরি আসা আসল লগসহ।" },
  { icon: CloudUpload, title: "$০ খরচের অবকাঠামো", text: "ফ্রি টিয়ারেই চলে: Vercel হোস্টিং, Supabase ডাটাবেস ও স্টোরেজ, আর বিল্ড রানার হিসেবে GitHub Actions।" },
];

const STEPS = [
  { n: 1, title: "ZIP আপলোড করুন", text: "আপনার ওয়েবসাইট বা Android প্রজেক্টের ZIP ফাইলটি বাছাই করুন। অ্যাপের নাম আর আইকন ঐচ্ছিক।" },
  { n: 2, title: "আমরা শনাক্ত ও প্রস্তুত করি", text: "প্ল্যাটফর্ম প্রজেক্টের ধরন চিনে নেয় আর ঠিকঠাক বিল্ড প্রক্রিয়াটি নিজে থেকেই প্রস্তুত করে।" },
  { n: 3, title: "আমরা APK বিল্ড করি", text: "আপনার প্রজেক্ট আসল Android APK-তে কম্পাইল হয় আর সংরক্ষণের আগে যাচাই করা হয়।" },
  { n: 4, title: "ডাউনলোড ও ইনস্টল", text: "APK ডাউনলোড করুন অথবা ফোন দিয়ে QR কোড স্ক্যান করুন। বিল্ড ইতিহাসে প্রতিটি সংস্করণ থাকে ৭ দিন।" },
];

const SUPPORTED = [
  { icon: Globe2, name: "স্ট্যাটিক ওয়েবসাইট", detail: "index.html-সহ HTML, CSS, JavaScript" },
  { icon: Sparkles, name: "React অ্যাপ", detail: "React dependency-সহ package.json" },
  { icon: Zap, name: "Vite প্রজেক্ট", detail: "vite.config + স্ট্যাটিক সাইট তৈরি করে এমন build script" },
  { icon: Smartphone, name: "Capacitor / হাইব্রিড", detail: "আগের Capacitor configuration-ই আবার ব্যবহার হয়" },
  { icon: Cpu, name: "Java Android", detail: "Gradle wrapper-সহ Android Studio প্রজেক্ট" },
  { icon: Cpu, name: "Kotlin Android", detail: "settings.gradle.kts / build.gradle.kts প্রজেক্ট" },
];

const FAQS = [
  { q: "আমাকে কি প্রোগ্রামিং জানতে হবে?", a: "না। ওয়েবসাইট বা Android প্রজেক্টের ZIP থাকলেই আপনি শুধু আপলোড করে Build চাপবেন। কারিগরি সব কাজ নিজে থেকেই হয়ে যায়।" },
  { q: "কোন ZIP ফাইল APK হতে পারে?", a: "যে ZIP-এ আছে ওয়েবসাইট (index.html), React/Vite প্রজেক্ট (package.json), অথবা পূর্ণাঙ্গ Android Studio প্রজেক্ট (settings.gradle আর একটি app module)। ভেতরে বিল্ডযোগ্য অ্যাপ না পেলে ঠিক কী নেই তা জানিয়ে দিই — আমরা কখনো ভুয়া ফলাফল দেখাই না।" },
  { q: "এটা কি সত্যিই ফ্রি?", a: "প্ল্যাটফর্মটি ফ্রি টিয়ারে (Vercel, Supabase, GitHub Actions) চালানোর জন্য তৈরি। ফ্রি বিল্ড মিনিট সীমিত, তাই প্রতি ব্যবহারকারীর দৈনিক সীমাসহ বিল্ডগুলো ন্যায্যভাবে লাইনে থাকে।" },
  { q: "Debug নাকি Release APK — কোনটা পাব?", a: "সাধারণভাবে আপনি পাবেন debug APK, যা যেকোনো Android ফোনে ইনস্টল হয়। Release বিল্ড পাওয়া যায় Advanced Settings-এ; Play Store-এ প্রকাশের জন্য পরে নিজের signing key লাগবে।" },
  { q: "আমার ফাইল কতদিন থাকে?", a: "আপলোড করা ZIP সাধারণভাবে ২ দিন পর আর APK ৭ দিন পর মুছে যায়। মেয়াদ শেষের আগেই APK ডাউনলোড করে নিন।" },
  { q: "আমার বিল্ড ব্যর্থ হলো কেন?", a: "বিল্ড কনসোলে আসল এরর আর লগ দেখা যায়। সাধারণ কারণ: ZIP-এ জরুরি ফাইল নেই, ওয়েব প্রজেক্ট স্ট্যাটিক বিল্ড তৈরি করে না, অথবা Android প্রজেক্টে অন্য Gradle/JDK সংস্করণ লাগে।" },
];

const FLOW = [
  { icon: FileArchive, label: "project.zip", sub: "আপনার আপলোড" },
  { icon: ScanSearch, label: "স্বয়ংক্রিয় শনাক্ত", sub: "ধরন ও ফ্রেমওয়ার্ক" },
  { icon: Hammer, label: "ক্লাউড বিল্ড", sub: "SDK + Gradle" },
  { icon: Smartphone, label: "app.apk", sub: "যাচাই করা ও প্রস্তুত" },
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
              <Sparkles size={13} /> স্বয়ংক্রিয় ZIP → APK প্ল্যাটফর্ম
            </span>
          </div>
          <h1 className="mt-7 animate-fade-up font-display text-[42px] font-bold leading-[1.08] tracking-tight [animation-delay:80ms] sm:text-6xl">
            আপনার ZIP থেকে বানান <span className="gradient-text">Android অ্যাপ</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl animate-fade-up text-base leading-relaxed text-slate-500 [animation-delay:160ms] dark:text-slate-400 sm:text-lg">
            আপনার প্রজেক্টের ZIP আপলোড করুন। APK Forge নিজে থেকেই শনাক্ত করবে, প্রস্তুত করবে, বিল্ড করবে আর আপনার Android APK তৈরি করে দেবে।
          </p>
          <div className="mt-9 flex animate-fade-up flex-wrap items-center justify-center gap-3 [animation-delay:240ms]">
            <button className="btn-primary px-7 py-3.5 text-base" onClick={() => onNavigate("builder")}>
              <CloudUpload size={19} /> ZIP আপলোড করে APK বানান
            </button>
            <button className="btn-ghost px-7 py-3.5 text-base" onClick={() => onNavigate("docs")}>
              কীভাবে কাজ করে <ArrowRight size={17} />
            </button>
          </div>
          <p className="mt-5 animate-fade-up text-xs text-slate-400 [animation-delay:320ms]">কোডিং জানা লাগবে না · ফ্রিতে শুরু করুন · আসল, যাচাই করা APK ফাইল</p>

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
        <p className="text-center text-[11px] font-semibold uppercase tracking-[.14em] text-accent-500">কেন APK Forge</p>
        <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">সবকিছু হয় নিজে থেকেই</h2>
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
        <p className="text-center text-[11px] font-semibold uppercase tracking-[.14em] text-accent-500">প্রক্রিয়া</p>
        <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">কীভাবে কাজ করে</h2>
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
        <p className="text-center text-[11px] font-semibold uppercase tracking-[.14em] text-accent-500">সামঞ্জস্য</p>
        <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">যেসব প্রজেক্ট চলবে</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-slate-500 dark:text-slate-400">
          শনাক্তকরণে একসঙ্গে কয়েকটি ফাইল-সূচক ব্যবহার হয় — কখনো শুধু একটি ফাইলের নাম নয়।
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
        <p className="text-center text-[11px] font-semibold uppercase tracking-[.14em] text-accent-500">সাধারণ জিজ্ঞাসা</p>
        <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">সচরাচর জিজ্ঞাসিত প্রশ্ন</h2>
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
          <h2 className="relative font-display text-2xl font-bold tracking-tight sm:text-3xl">আপনার ZIP থেকে অ্যাপ বানাতে প্রস্তুত তো?</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/80">
            প্রজেক্ট আপলোড করুন, APK Forge-কে শনাক্ত আর বিল্ড করতে দিন, তারপর APK ডাউনলোড করুন অথবা ফোন দিয়ে QR কোড স্ক্যান করুন।
          </p>
          <button className="relative mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 font-display text-base font-semibold text-accent-600 shadow-lift transition duration-300 hover:scale-[1.02] hover:bg-slate-50"
            onClick={() => onNavigate("builder")}>
            <Download size={18} /> বিল্ড শুরু করুন — একদম ফ্রি
          </button>
        </div>
      </section>
    </div>
  );
}
