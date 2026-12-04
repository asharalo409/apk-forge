#!/usr/bin/env node
// APK Forge — lightweight prerender (audit 5.5).
//
// After `vite build`, this writes a static HTML variant of the key public
// routes (/, /builder, /gallery, /docs, /tools, /help, /privacy, /terms).
// Each variant carries that page's real title, description, canonical URL
// and a readable static snapshot of the page's opening content inside
// #root — so crawlers, link previews and slow phones see meaningful text
// immediately instead of an empty shell. React (createRoot) replaces the
// snapshot the moment the app mounts, so behaviour is unchanged.
//
// Vercel serves existing static files before the SPA rewrite, so
// dist/<route>/index.html is what a direct visit to /<route> gets first.
// No extra dependencies, no headless browser, no cost.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const ORIGIN = "https://apk-forge-beta.vercel.app";

const PAGES = [
  {
    route: "",
    title: "APK Forge — আপনার ZIP থেকে Android অ্যাপ বানান",
    desc: "APK Forge — আপনার প্রজেক্টের ZIP আপলোড করুন। আমরা নিজে থেকেই শনাক্ত করে, প্রস্তুত করে, বিল্ড করে আপনার Android APK তৈরি করে দেব।",
    heading: "আপনার ZIP থেকে Android অ্যাপ বানান",
    body: "প্রজেক্টের ZIP আপলোড করুন — APK Forge নিজে থেকেই শনাক্ত করে, বিল্ড করে আসল Android APK তৈরি করে দেবে। কোডিং জানা লাগবে না, সম্পূর্ণ ফ্রি। কোনো ক্রেডিট কার্ড লাগে না, কোনো লুকানো চার্জ নেই।",
  },
  {
    route: "builder",
    title: "বিল্ডার — APK Forge",
    desc: "আপনার ওয়েব প্রজেক্টের ZIP আপলোড করে Android APK বা AAB বানান — অটো ডিটেকশন, ক্লাউড বিল্ড, সম্পূর্ণ ফ্রি।",
    heading: "বিল্ডার — ZIP থেকে APK বানান",
    body: "আপনার প্রজেক্টের ZIP ফাইলটি আপলোড করুন, অ্যাপের নাম ও আইকন দিন, তারপর বিল্ড চাপুন। APK Forge প্রজেক্টের ধরন নিজে থেকেই শনাক্ত করে ক্লাউডে বিল্ড করে দেবে।",
  },
  {
    route: "gallery",
    title: "গ্যালারি — APK Forge",
    desc: "APK Forge দিয়ে বানানো পাবলিক অ্যাপগুলোর গ্যালারি — দেখুন, প্রিভিউ চালান, রিভিউ পড়ুন।",
    heading: "গ্যালারি — সবার বানানো অ্যাপ",
    body: "এখানে APK Forge ব্যবহারকারীদের পাবলিক করা অ্যাপগুলো দেখা যায়। যেকোনো অ্যাপের লাইভ প্রিভিউ চালিয়ে দেখতে পারবেন, রিভিউও পড়তে পারবেন — সাইন ইন ছাড়াই।",
  },
  {
    route: "docs",
    title: "নির্দেশিকা — APK Forge",
    desc: "APK Forge ব্যবহারের সম্পূর্ণ নির্দেশিকা — কোন ধরনের প্রজেক্ট সাপোর্ট করে, কীভাবে বিল্ড করবেন, সাধারণ সমস্যার সমাধান।",
    heading: "নির্দেশিকা — কীভাবে ব্যবহার করবেন",
    body: "কোন ধরনের প্রজেক্ট APK Forge-এ চলে, ZIP কীভাবে সাজাবেন, বিল্ডের প্রতিটি ধাপ কীভাবে কাজ করে — সবকিছু ধাপে ধাপে এখানে দেওয়া আছে।",
  },
  {
    route: "tools",
    title: "ডেভেলপার টুলস — APK Forge",
    desc: "ফ্রি ডেভেলপার টুলস — অ্যাপ আইকন মেকার, QR মেকার, API টেস্টার আর স্যাম্পল ছবি, সবকিছু অ্যাপের ভেতরেই।",
    heading: "ডেভেলপার টুলস",
    body: "অ্যাপ আইকন মেকার, QR কোড মেকার, API রেসপন্স ভিউয়ার আর টেস্টিংয়ের জন্য স্যাম্পল ছবি — প্রতিটি টুলের ফলাফল সরাসরি এই অ্যাপের ভেতরেই দেখা যায়।",
  },
  {
    route: "help",
    title: "সাহায্য — APK Forge",
    desc: "APK Forge ব্যবহারে সমস্যা হলে এখানে বার্তা পাঠান — স্ক্রিনশটসহ। উত্তর পাবেন অ্যাপের ভেতরেই।",
    heading: "সাহায্য — আমাদের লিখুন",
    body: "বিল্ডে সমস্যা, ডাউনলোডে ঝামেলা বা যেকোনো প্রশ্ন — এখানে বার্তা পাঠান, চাইলে স্ক্রিনশটও যোগ করতে পারবেন। আমরা অ্যাপের ভেতরেই উত্তর দেব।",
  },
  {
    route: "privacy",
    title: "গোপনীয়তা নীতি — APK Forge",
    desc: "APK Forge-এর গোপনীয়তা নীতি — আপনার ফাইল ও তথ্য কীভাবে রাখা হয়, কখন মুছে ফেলা হয়।",
    heading: "গোপনীয়তা নীতি",
    body: "আপনার আপলোড করা ফাইল শুধু বিল্ডের কাজেই ব্যবহার হয়। অ্যাকাউন্ট ও বিল্ডের তথ্য কীভাবে সংরক্ষণ করা হয় এবং কীভাবে সবকিছু মুছে ফেলতে পারবেন — বিস্তারিত এখানে।",
  },
  {
    route: "terms",
    title: "ব্যবহারের শর্তাবলি — APK Forge",
    desc: "APK Forge ব্যবহারের শর্তাবলি — ফ্রি সীমা, দায়িত্ব ও নিয়মকানুন।",
    heading: "ব্যবহারের শর্তাবলি",
    body: "APK Forge সম্পূর্ণ ফ্রি একটি সেবা। প্রতিদিনের ন্যায্য বিল্ড সীমা, ZIP-এর সর্বোচ্চ আকার ও ব্যবহারের নিয়মগুলো এখানে স্পষ্ট করে দেওয়া আছে।",
  },
];

function snapshot(page) {
  const links = PAGES.filter((p) => p.route !== page.route)
    .map(
      (p) =>
        `<a href="/${p.route}" style="color:#6366F1;margin-right:14px;text-decoration:none">${p.heading.split("—")[0].trim()}</a>`,
    )
    .join("");
  return `<div style="min-height:100vh;background:#F6F7FB;color:#1E293B;font-family:'Hind Siliguri',system-ui,sans-serif;padding:48px 20px;box-sizing:border-box">
  <main style="max-width:720px;margin:0 auto">
    <p style="font-size:14px;letter-spacing:.08em;color:#6366F1;margin:0 0 12px">APK FORGE</p>
    <h1 style="font-size:34px;line-height:1.25;margin:0 0 16px;color:#0F172A">${page.heading}</h1>
    <p style="font-size:17px;line-height:1.7;color:#334155;margin:0 0 28px">${page.body}</p>
    <nav style="font-size:15px;line-height:2">${links}</nav>
    <p style="margin-top:32px;color:#64748B;font-size:14px">লোড হচ্ছে…</p>
  </main>
</div>`;
}

const template = readFileSync(join(dist, "index.html"), "utf8");

for (const page of PAGES) {
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${page.title}</title>`);
  html = html.replace(
    /(<meta name="description" content=")[^"]*(")/,
    `$1${page.desc}$2`,
  );
  html = html.replace(
    /(<link rel="canonical" href=")[^"]*(")/,
    `$1${ORIGIN}/${page.route}$2`,
  );
  html = html.replace(
    /(<meta property="og:title" content=")[^"]*(")/,
    `$1${page.title}$2`,
  );
  html = html.replace(
    /(<meta property="og:url" content=")[^"]*(")/,
    `$1${ORIGIN}/${page.route}$2`,
  );
  html = html.replace('<div id="root"></div>', `<div id="root">${snapshot(page)}</div>`);

  if (page.route === "") {
    writeFileSync(join(dist, "index.html"), html);
  } else {
    const dir = join(dist, page.route);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), html);
  }
  console.log(`prerendered /${page.route}`);
}
console.log(`prerender: ${PAGES.length} routes done`);
