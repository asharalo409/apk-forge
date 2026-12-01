import { useState } from "react";
import {
  Check, CloudSun, Code2, Copy, Dog, Download, Image as ImageIcon, KeyRound, Laugh,
  Lightbulb, Loader2, Palette, QrCode, RefreshCw, Shapes, User, Wrench, X,
} from "lucide-react";
import { PageHeader, SetupBanner } from "../components/ui";
import { L } from "../lib/lang";

/**
 * Developer tools powered by free, open public APIs (from the public-apis
 * list on GitHub). Everything renders INSIDE this page — previews, JSON
 * responses and downloads happen here, never by sending the user off to
 * another website.
 *  - App icons: ui-avatars.com + DiceBear API (api.dicebear.com)
 *  - QR codes:  api.qrserver.com
 *  - Test data: jsonplaceholder.typicode.com
 *  - Sample photos: picsum.photos
 */

async function downloadImage(url: string, filename: string): Promise<void> {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const blob = await resp.blob();
  const obj = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = obj;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(obj), 4000);
}

const ICON_COLORS = ["2563EB", "7C3AED", "059669", "DC2626", "D97706", "0F172A"];
type IconStyle = "letters" | "shapes" | "bottts" | "identicon";

function iconUrl(style: IconStyle, name: string, color: string): string {
  const seed = encodeURIComponent(name.trim() || "App");
  if (style === "letters") {
    return `https://ui-avatars.com/api/?name=${seed}&background=${color}&color=fff&size=512&bold=true&format=png`;
  }
  const dice = style === "shapes" ? "shapes" : style === "bottts" ? "bottts-neutral" : "identicon";
  return `https://api.dicebear.com/9.x/${dice}/png?seed=${seed}&size=512`;
}

const TEST_RESOURCES = [
  { key: "posts", bn: "পোস্ট", en: "Posts" },
  { key: "users", bn: "ব্যবহারকারী", en: "Users" },
  { key: "comments", bn: "মন্তব্য", en: "Comments" },
  { key: "todos", bn: "কাজের তালিকা", en: "Todos" },
  { key: "albums", bn: "অ্যালবাম", en: "Albums" },
] as const;

export default function Tools() {
  // ---- icon generator ----
  const [iconName, setIconName] = useState("My App");
  const [iconStyle, setIconStyle] = useState<IconStyle>("letters");
  const [iconColor, setIconColor] = useState(ICON_COLORS[1]);
  const [iconBusy, setIconBusy] = useState(false);
  const [iconMsg, setIconMsg] = useState("");

  // ---- QR generator ----
  const [qrText, setQrText] = useState("https://apk-forge-beta.vercel.app");
  const [qrBusy, setQrBusy] = useState(false);
  const [qrMsg, setQrMsg] = useState("");
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=12&data=${encodeURIComponent(qrText.trim() || " ")}`;

  // ---- test API viewer ----
  const [apiRes, setApiRes] = useState<string>("posts");
  const [apiOut, setApiOut] = useState("");
  const [apiBusy, setApiBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const apiUrl = `https://jsonplaceholder.typicode.com/${apiRes}?_limit=5`;

  async function loadApi(res: string) {
    setApiRes(res);
    setApiBusy(true);
    setApiOut("");
    try {
      const resp = await fetch(`https://jsonplaceholder.typicode.com/${res}?_limit=5`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      setApiOut(JSON.stringify(json, null, 2));
    } catch {
      setApiOut(L("ডাটা আনা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", "Could not load the data — check your internet connection and try again."));
    } finally {
      setApiBusy(false);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard unavailable — the text stays visible to copy by hand */ }
  }

  // ---- sample photos ----
  const [photo, setPhoto] = useState<string | null>(null);

  // ---- password generator (100% local — nothing leaves the device) ----
  const [pwLen, setPwLen] = useState(16);
  const [pwSym, setPwSym] = useState(true);
  const [pwOut, setPwOut] = useState("");
  function genPassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789" + (pwSym ? "!@#$%^&*()-_=+" : "");
    const arr = new Uint32Array(pwLen);
    crypto.getRandomValues(arr);
    setPwOut(Array.from(arr, (n) => chars[n % chars.length]).join(""));
  }

  // ---- colour palette (local) ----
  function hslToHex(h: number, s: number, l: number): string {
    const sn = s / 100, ln = l / 100;
    const k = (n: number) => (n + h / 30) % 12;
    const a = sn * Math.min(ln, 1 - ln);
    const f = (n: number) => ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const to = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0").toUpperCase();
    return `#${to(f(0))}${to(f(8))}${to(f(4))}`;
  }
  function makePalette(): string[] {
    const base = Math.floor(Math.random() * 360);
    return [0, 42, 115, 185, 262].map((off) => hslToHex((base + off) % 360, 62, 55));
  }
  const [palette, setPalette] = useState<string[]>(() => makePalette());

  // ---- weather (Open-Meteo, no key needed) ----
  const CITIES = [
    { bn: "ঢাকা", en: "Dhaka", lat: 23.81, lon: 90.41 },
    { bn: "কুষ্টিয়া", en: "Kushtia", lat: 23.9, lon: 89.12 },
    { bn: "চট্টগ্রাম", en: "Chattogram", lat: 22.36, lon: 91.78 },
    { bn: "সিলেট", en: "Sylhet", lat: 24.9, lon: 91.87 },
    { bn: "রাজশাহী", en: "Rajshahi", lat: 24.37, lon: 88.6 },
    { bn: "খুলনা", en: "Khulna", lat: 22.85, lon: 89.55 },
  ];
  const [wx, setWx] = useState<{ t: number; code: number; wind: number; hum: number } | null>(null);
  const [wxBusy, setWxBusy] = useState(false);
  const [wxCity, setWxCity] = useState(-1);
  function wxLabel(code: number): string {
    if (code === 0) return L("পরিষ্কার আকাশ", "Clear sky");
    if (code <= 3) return L("আংশিক মেঘলা", "Partly cloudy");
    if (code === 45 || code === 48) return L("কুয়াশা", "Fog");
    if (code >= 51 && code <= 57) return L("গুঁড়ি বৃষ্টি", "Drizzle");
    if (code >= 61 && code <= 67) return L("বৃষ্টি", "Rain");
    if (code >= 71 && code <= 77) return L("তুষারপাত", "Snow");
    if (code >= 80 && code <= 82) return L("ঝিরিঝিরি বৃষ্টি", "Rain showers");
    if (code >= 95) return L("বজ্রঝড়", "Thunderstorm");
    return L("মেঘলা", "Cloudy");
  }
  async function loadWx(i: number) {
    setWxCity(i);
    setWxBusy(true);
    try {
      const c = CITIES[i];
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`);
      const j = await r.json();
      setWx({ t: j.current.temperature_2m, code: j.current.weather_code, wind: j.current.wind_speed_10m, hum: j.current.relative_humidity_2m });
    } catch { setWx(null); } finally { setWxBusy(false); }
  }

  // ---- joke (JokeAPI) ----
  const [joke, setJoke] = useState("");
  const [jokeBusy, setJokeBusy] = useState(false);
  async function loadJoke() {
    setJokeBusy(true);
    try {
      const r = await fetch("https://v2.jokeapi.dev/joke/Programming,Miscellaneous?format=json&safe-mode");
      const j = await r.json();
      setJoke(j.type === "twopart" ? `${j.setup}\n— ${j.delivery}` : (j.joke ?? ""));
    } catch { setJoke(L("আনা যায়নি — আবার চেষ্টা করুন।", "Could not load — please try again.")); }
    finally { setJokeBusy(false); }
  }

  // ---- advice (Advice Slip) ----
  const [advice, setAdvice] = useState("");
  const [adviceBusy, setAdviceBusy] = useState(false);
  async function loadAdvice() {
    setAdviceBusy(true);
    try {
      const r = await fetch("https://api.adviceslip.com/advice");
      const j = await r.json();
      setAdvice(j.slip?.advice ?? "");
    } catch { setAdvice(L("আনা যায়নি — আবার চেষ্টা করুন।", "Could not load — please try again.")); }
    finally { setAdviceBusy(false); }
  }

  // ---- fake identity for testing (RandomUser) ----
  const [ident, setIdent] = useState<{ name: string; email: string; phone: string; country: string; pic: string } | null>(null);
  const [identBusy, setIdentBusy] = useState(false);
  async function loadIdent() {
    setIdentBusy(true);
    try {
      const r = await fetch("https://randomuser.me/api/?results=1");
      const j = await r.json();
      const u = j.results[0];
      setIdent({
        name: `${u.name.first} ${u.name.last}`, email: u.email, phone: u.phone,
        country: u.location.country, pic: u.picture.large,
      });
    } catch { setIdent(null); } finally { setIdentBusy(false); }
  }

  // ---- random dog photo (Dog CEO) ----
  const [dog, setDog] = useState("");
  const [dogBusy, setDogBusy] = useState(false);
  async function loadDog() {
    setDogBusy(true);
    try {
      const r = await fetch("https://dog.ceo/api/breeds/image/random");
      const j = await r.json();
      setDog(j.message ?? "");
    } catch { setDog(""); } finally { setDogBusy(false); }
  }

  const card = "glass-card rounded-3xl p-5 sm:p-6";
  const sectionTitle = "flex items-center gap-2.5 font-display text-lg font-bold";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader
        title={L("ডেভেলপার টুলস", "Developer Tools")}
        sub={L(
          "এই টুলগুলো চলে GitHub-এর জনপ্রিয় public-apis তালিকার ফ্রি ওপেন API দিয়ে। সব ফলাফল এই অ্যাপের ভেতরেই দেখা যায় — বাইরের কোনো ওয়েবসাইটে যেতে হয় না।",
          "These tools run on free open APIs from GitHub's popular public-apis list. Every result is shown right inside this app — you never have to leave for another website.",
        )}
      />
      <SetupBanner />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ---------------- App icon generator ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><Shapes size={20} className="text-accent-500" /> {L("অ্যাপ আইকন তৈরি", "App Icon Maker")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("অ্যাপের নাম লিখুন, স্টাইল বাছুন — তৈরি আইকন ডাউনলোড করে বিল্ডারে আইকন হিসেবে ব্যবহার করুন।", "Type your app name, pick a style — download the icon and use it as the icon in the Builder.")}
          </p>
          <label className="label mt-4">{L("অ্যাপের নাম", "App name")}</label>
          <input className="input" value={iconName} onChange={(e) => setIconName(e.target.value)} maxLength={30} placeholder="My App" />
          <div className="mt-3 flex flex-wrap gap-2">
            {([
              { key: "letters", bn: "অক্ষর", en: "Letters" },
              { key: "shapes", bn: "আকৃতি", en: "Shapes" },
              { key: "bottts", bn: "রোবট", en: "Robot" },
              { key: "identicon", bn: "প্যাটার্ন", en: "Pattern" },
            ] as { key: IconStyle; bn: string; en: string }[]).map((s) => (
              <button key={s.key} type="button" onClick={() => setIconStyle(s.key)}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${iconStyle === s.key ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-glow" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[.05] dark:text-slate-300 dark:hover:bg-white/[.09]"}`}>
                {L(s.bn, s.en)}
              </button>
            ))}
          </div>
          {iconStyle === "letters" && (
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">{L("রং:", "Colour:")}</span>
              {ICON_COLORS.map((c) => (
                <button key={c} type="button" aria-label={c} onClick={() => setIconColor(c)}
                  className={`h-7 w-7 rounded-full transition ${iconColor === c ? "ring-2 ring-accent-400 ring-offset-2 ring-offset-white dark:ring-offset-navy-900" : "hover:scale-110"}`}
                  style={{ backgroundColor: `#${c}` }} />
              ))}
            </div>
          )}
          <div className="mt-5 flex items-center gap-5">
            <img src={iconUrl(iconStyle, iconName, iconColor)} alt="app icon preview" width={112} height={112}
              className="h-28 w-28 shrink-0 rounded-[26%] shadow-card ring-1 ring-slate-200 dark:ring-white/10" />
            <div>
              <button type="button" className="btn-primary" disabled={iconBusy}
                onClick={async () => {
                  setIconBusy(true); setIconMsg("");
                  try { await downloadImage(iconUrl(iconStyle, iconName, iconColor), "app-icon.png"); }
                  catch { setIconMsg(L("ডাউনলোড হয়নি — ছবিটিতে চাপ ধরে রেখে সেভ করুন।", "Download failed — long-press the image to save it.")); }
                  finally { setIconBusy(false); }
                }}>
                {iconBusy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} {L("PNG ডাউনলোড", "Download PNG")}
              </button>
              {iconMsg && <p className="mt-2 text-xs text-amber-500">{iconMsg}</p>}
              <p className="mt-2 text-xs text-slate-400">{L("সূত্র: ui-avatars.com ও DiceBear API", "Sources: ui-avatars.com & DiceBear API")}</p>
            </div>
          </div>
        </section>

        {/* ---------------- QR generator ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><QrCode size={20} className="text-accent-500" /> {L("QR কোড তৈরি", "QR Code Maker")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("যেকোনো লিংক বা লেখা লিখুন — সাথে সাথে QR কোড তৈরি হবে এখানেই।", "Type any link or text — the QR code is created instantly, right here.")}
          </p>
          <label className="label mt-4">{L("লিংক বা লেখা", "Link or text")}</label>
          <input className="input" value={qrText} onChange={(e) => setQrText(e.target.value)} maxLength={300} placeholder="https://..." />
          <div className="mt-5 flex items-center gap-5">
            <img src={qrUrl} alt="QR code preview" width={128} height={128} className="h-32 w-32 shrink-0 rounded-2xl bg-white p-1 shadow-card ring-1 ring-slate-200 dark:ring-white/10" />
            <div>
              <button type="button" className="btn-primary" disabled={qrBusy}
                onClick={async () => {
                  setQrBusy(true); setQrMsg("");
                  try { await downloadImage(qrUrl, "qr-code.png"); }
                  catch { setQrMsg(L("ডাউনলোড হয়নি — ছবিটিতে চাপ ধরে রেখে সেভ করুন।", "Download failed — long-press the image to save it.")); }
                  finally { setQrBusy(false); }
                }}>
                {qrBusy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} {L("PNG ডাউনলোড", "Download PNG")}
              </button>
              {qrMsg && <p className="mt-2 text-xs text-amber-500">{qrMsg}</p>}
              <p className="mt-2 text-xs text-slate-400">{L("সূত্র: api.qrserver.com", "Source: api.qrserver.com")}</p>
            </div>
          </div>
        </section>

        {/* ---------------- Test API viewer ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><Code2 size={20} className="text-accent-500" /> {L("টেস্ট API (ডামি ডাটা)", "Test API (Dummy Data)")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("নিজের অ্যাপ বানানোর সময় টেস্ট করার জন্য ফ্রি ডামি API। বোতামে চাপ দিলেই আসল ডাটা এখানেই দেখা যাবে — লিংকটি কপি করে নিজের অ্যাপে ব্যবহার করুন।", "A free dummy API for testing while you build your own app. Press a button and the real data appears right here — copy the link to use in your app.")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {TEST_RESOURCES.map((r) => (
              <button key={r.key} type="button" onClick={() => void loadApi(r.key)}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${apiRes === r.key ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-glow" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[.05] dark:text-slate-300 dark:hover:bg-white/[.09]"}`}>
                {L(r.bn, r.en)}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 dark:bg-white/[.04]">
            <code className="min-w-0 flex-1 truncate text-xs text-slate-600 dark:text-slate-300">{apiUrl}</code>
            <button type="button" onClick={() => void copyText(apiUrl)} className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-800 dark:hover:bg-white/10 dark:hover:text-white" aria-label={L("লিংক কপি করুন", "Copy link")}>
              {copied ? <Check size={15} className="text-emerald-500" /> : <Copy size={15} />}
            </button>
          </div>
          <div className="mt-3 max-h-72 overflow-auto rounded-xl bg-navy-950 p-4">
            {apiBusy ? (
              <p className="flex items-center gap-2 text-sm text-slate-300"><Loader2 size={15} className="animate-spin" /> {L("ডাটা আনা হচ্ছে...", "Loading data...")}</p>
            ) : apiOut ? (
              <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed text-emerald-200">{apiOut}</pre>
            ) : (
              <p className="text-sm text-slate-400">{L("উপরের যেকোনো বোতামে চাপ দিন — ডাটা এখানে আসবে।", "Press any button above — the data will appear here.")}</p>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-400">{L("সূত্র: JSONPlaceholder (jsonplaceholder.typicode.com)", "Source: JSONPlaceholder (jsonplaceholder.typicode.com)")}</p>
        </section>

        {/* ---------------- Sample photos ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><ImageIcon size={20} className="text-accent-500" /> {L("নমুনা ছবি", "Sample Photos")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("অ্যাপ বানানোর সময় টেস্ট ছবি লাগলে এগুলো ব্যবহার করুন। ছবিতে চাপ দিলে বড় করে এখানেই দেখা যাবে, লিংকও কপি করা যাবে।", "Use these test photos while building your app. Tap a photo to see it bigger right here — you can also copy its link.")}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" onClick={() => setPhoto(`https://picsum.photos/seed/apkforge${n}/800/600`)}
                className="overflow-hidden rounded-xl ring-1 ring-slate-200 transition hover:scale-[1.03] dark:ring-white/10">
                <img src={`https://picsum.photos/seed/apkforge${n}/400/300`} alt={`${L("নমুনা ছবি", "Sample photo")} ${n}`} loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">{L("সূত্র: Lorem Picsum (picsum.photos)", "Source: Lorem Picsum (picsum.photos)")}</p>
        </section>

        {/* ---------------- Password generator ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><KeyRound size={20} className="text-accent-500" /> {L("শক্তিশালী পাসওয়ার্ড তৈরি", "Strong Password Maker")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("নিরাপদ পাসওয়ার্ড তৈরি হয় আপনার ফোনেই — কোথাও পাঠানো হয় না, কোথাও জমাও থাকে না।", "Secure passwords are created right on your phone — never sent anywhere, never stored.")}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <label className="label !mb-0 shrink-0">{L("দৈর্ঘ্য", "Length")}: {pwLen}</label>
            <input type="range" min={8} max={40} value={pwLen} onChange={(e) => setPwLen(Number(e.target.value))} className="w-full accent-accent-500" />
            <label className="flex shrink-0 items-center gap-1.5 text-sm text-slate-500 dark:text-slate-300">
              <input type="checkbox" checked={pwSym} onChange={(e) => setPwSym(e.target.checked)} className="h-4 w-4 accent-accent-500" />
              {L("চিহ্ন (!@#)", "Symbols (!@#)")}
            </label>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-navy-950 px-3.5 py-3">
            <code className="min-w-0 flex-1 break-all text-sm font-semibold tracking-wide text-emerald-200">{pwOut || L("নিচের বোতামে চাপ দিন", "Press the button below")}</code>
            {pwOut && (
              <button type="button" onClick={() => void copyText(pwOut)} className="shrink-0 rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white" aria-label={L("পাসওয়ার্ড কপি করুন", "Copy password")}>
                {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
              </button>
            )}
          </div>
          <button type="button" className="btn-primary mt-4" onClick={genPassword}>
            <RefreshCw size={16} /> {L("নতুন পাসওয়ার্ড বানান", "Generate password")}
          </button>
        </section>

        {/* ---------------- Colour palette ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><Palette size={20} className="text-accent-500" /> {L("রঙের প্যালেট", "Colour Palette")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("অ্যাপ বা ওয়েবসাইটের জন্য মানানসই রঙের সেট। যেকোনো রঙে চাপ দিলেই তার কোড কপি হবে।", "Matching colour sets for your app or website. Tap any colour to copy its code.")}
          </p>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {palette.map((hex) => (
              <button key={hex} type="button" onClick={() => void copyText(hex)} className="group overflow-hidden rounded-xl ring-1 ring-slate-200 transition hover:scale-[1.04] dark:ring-white/10">
                <span className="block h-16" style={{ backgroundColor: hex }} />
                <span className="block bg-white py-1.5 text-center text-[11px] font-bold text-slate-600 dark:bg-white/[.05] dark:text-slate-200">{hex}</span>
              </button>
            ))}
          </div>
          <button type="button" className="btn-primary mt-4" onClick={() => setPalette(makePalette())}>
            <RefreshCw size={16} /> {L("নতুন প্যালেট", "New palette")}
          </button>
          {copied && <p className="mt-2 text-xs font-semibold text-emerald-500">{L("কপি হয়েছে!", "Copied!")}</p>}
        </section>

        {/* ---------------- Weather ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><CloudSun size={20} className="text-accent-500" /> {L("আজকের আবহাওয়া", "Weather Now")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("শহর বাছুন — এই মুহূর্তের তাপমাত্রা, আর্দ্রতা আর বাতাস এখানেই দেখা যাবে।", "Pick a city — current temperature, humidity and wind, shown right here.")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {CITIES.map((c, i) => (
              <button key={c.en} type="button" onClick={() => void loadWx(i)}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${wxCity === i ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-glow" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[.05] dark:text-slate-300 dark:hover:bg-white/[.09]"}`}>
                {L(c.bn, c.en)}
              </button>
            ))}
          </div>
          <div className="mt-4 rounded-2xl bg-gradient-to-br from-sky-500/[.08] to-violet-500/[.08] p-4">
            {wxBusy ? (
              <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={15} className="animate-spin" /> {L("আবহাওয়া আনা হচ্ছে...", "Loading weather...")}</p>
            ) : wx ? (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <span className="font-display text-4xl font-bold">{Math.round(wx.t)}°C</span>
                <span className="text-sm font-semibold">{wxLabel(wx.code)}</span>
                <span className="text-sm text-slate-500 dark:text-slate-300">{L("আর্দ্রতা", "Humidity")}: {wx.hum}%</span>
                <span className="text-sm text-slate-500 dark:text-slate-300">{L("বাতাস", "Wind")}: {Math.round(wx.wind)} km/h</span>
              </div>
            ) : (
              <p className="text-sm text-slate-400">{L("উপর থেকে একটি শহর বাছুন।", "Choose a city above.")}</p>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-400">{L("সূত্র: Open-Meteo (open-meteo.com)", "Source: Open-Meteo (open-meteo.com)")}</p>
        </section>

        {/* ---------------- Joke ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><Laugh size={20} className="text-accent-500" /> {L("প্রোগ্রামিং জোক", "Programming Joke")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("কাজের ফাঁকে একটু হাসি — ডেভেলপারদের জন্য হালকা জোক (ইংরেজিতে)।", "A little laugh between work — light developer jokes (in English).")}
          </p>
          <div className="mt-4 min-h-20 rounded-2xl bg-slate-100/80 p-4 dark:bg-white/[.04]">
            {jokeBusy ? (
              <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={15} className="animate-spin" /> {L("আনা হচ্ছে...", "Loading...")}</p>
            ) : joke ? (
              <p className="whitespace-pre-line text-sm leading-relaxed">{joke}</p>
            ) : (
              <p className="text-sm text-slate-400">{L("বোতামে চাপ দিলে জোক এখানে আসবে।", "Press the button and the joke appears here.")}</p>
            )}
          </div>
          <button type="button" className="btn-primary mt-4" disabled={jokeBusy} onClick={() => void loadJoke()}>
            <RefreshCw size={16} /> {L("আরেকটা জোক", "Another joke")}
          </button>
          <p className="mt-2 text-xs text-slate-400">{L("সূত্র: JokeAPI (jokeapi.dev)", "Source: JokeAPI (jokeapi.dev)")}</p>
        </section>

        {/* ---------------- Advice ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><Lightbulb size={20} className="text-accent-500" /> {L("দিনের উপদেশ", "Advice of the Moment")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("ছোট্ট একটি জীবন-উপদেশ (ইংরেজিতে) — মন ভালো করার জন্য।", "One small piece of life advice (in English) — to lift your mood.")}
          </p>
          <div className="mt-4 min-h-20 rounded-2xl bg-gradient-to-br from-amber-500/[.08] to-orange-500/[.08] p-4">
            {adviceBusy ? (
              <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={15} className="animate-spin" /> {L("আনা হচ্ছে...", "Loading...")}</p>
            ) : advice ? (
              <p className="font-display text-base font-semibold leading-relaxed">“{advice}”</p>
            ) : (
              <p className="text-sm text-slate-400">{L("বোতামে চাপ দিলে উপদেশ এখানে আসবে।", "Press the button and the advice appears here.")}</p>
            )}
          </div>
          <button type="button" className="btn-primary mt-4" disabled={adviceBusy} onClick={() => void loadAdvice()}>
            <RefreshCw size={16} /> {L("নতুন উপদেশ", "New advice")}
          </button>
          <p className="mt-2 text-xs text-slate-400">{L("সূত্র: Advice Slip (adviceslip.com)", "Source: Advice Slip (adviceslip.com)")}</p>
        </section>

        {/* ---------------- Fake identity ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><User size={20} className="text-accent-500" /> {L("টেস্ট পরিচয় তৈরি", "Fake Identity for Testing")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("নিজের অ্যাপ টেস্ট করার জন্য নমুনা নাম, ইমেইল আর ছবি — এরা আসল মানুষ নয়।", "Sample name, email and photo for testing your own app — these people are not real.")}
          </p>
          {ident ? (
            <div className="mt-4 flex items-center gap-4">
              <img src={ident.pic} alt={ident.name} width={72} height={72} className="h-[72px] w-[72px] shrink-0 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-white/10" />
              <div className="min-w-0 text-sm">
                <p className="font-display text-base font-bold">{ident.name}</p>
                <p className="truncate text-slate-500 dark:text-slate-300">{ident.email}</p>
                <p className="text-slate-500 dark:text-slate-300">{ident.phone} · {ident.country}</p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-400">{identBusy ? L("তৈরি হচ্ছে...", "Generating...") : L("বোতামে চাপ দিলে একটি টেস্ট পরিচয় এখানে আসবে।", "Press the button and a test identity appears here.")}</p>
          )}
          <button type="button" className="btn-primary mt-4" disabled={identBusy} onClick={() => void loadIdent()}>
            {identBusy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} {L("নতুন পরিচয়", "New identity")}
          </button>
          <p className="mt-2 text-xs text-slate-400">{L("সূত্র: RandomUser (randomuser.me)", "Source: RandomUser (randomuser.me)")}</p>
        </section>

        {/* ---------------- Dog photo ---------------- */}
        <section className={card}>
          <h2 className={sectionTitle}><Dog size={20} className="text-accent-500" /> {L("কুকুরের ছবি", "Dog Photos")}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {L("মন খারাপ? একটা করে মিষ্টি কুকুরের ছবি দেখুন — প্রতিবার নতুন।", "Feeling down? See a sweet dog photo — a new one every time.")}
          </p>
          <div className="mt-4 flex min-h-44 items-center justify-center overflow-hidden rounded-2xl bg-slate-100/80 dark:bg-white/[.04]">
            {dogBusy ? (
              <p className="flex items-center gap-2 py-10 text-sm text-slate-500"><Loader2 size={15} className="animate-spin" /> {L("ছবি আনা হচ্ছে...", "Loading photo...")}</p>
            ) : dog ? (
              <img src={dog} alt={L("কুকুরের ছবি", "Dog photo")} className="max-h-64 w-full object-cover" />
            ) : (
              <p className="py-10 text-sm text-slate-400">{L("বোতামে চাপ দিলে ছবি এখানে আসবে।", "Press the button and the photo appears here.")}</p>
            )}
          </div>
          <button type="button" className="btn-primary mt-4" disabled={dogBusy} onClick={() => void loadDog()}>
            <RefreshCw size={16} /> {L("আরেকটা ছবি", "Another photo")}
          </button>
          <p className="mt-2 text-xs text-slate-400">{L("সূত্র: Dog CEO (dog.ceo)", "Source: Dog CEO (dog.ceo)")}</p>
        </section>
      </div>

      <p className="mt-6 flex items-center gap-2 text-sm text-slate-400">
        <Wrench size={15} /> {L("সব API-ই ফ্রি ও ওপেন — কোনো অ্যাকাউন্ট বা চাবি (API key) লাগে না।", "All of these APIs are free and open — no account or API key needed.")}
      </p>

      {/* photo lightbox — stays inside the app */}
      {photo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/85 p-4 backdrop-blur-sm" onClick={() => setPhoto(null)}>
          <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <img src={photo} alt={L("বড় নমুনা ছবি", "Sample photo, enlarged")} className="w-full rounded-2xl shadow-glow-lg" />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-xl bg-white/10 px-3 py-2 text-xs text-slate-200">{photo}</code>
              <button type="button" className="btn-ghost !border-white/25 !text-white hover:!bg-white/10" onClick={() => void copyText(photo)}>
                {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />} {L("লিংক কপি", "Copy link")}
              </button>
              <button type="button" className="btn-ghost !border-white/25 !text-white hover:!bg-white/10" onClick={() => setPhoto(null)}>
                <X size={15} /> {L("বন্ধ করুন", "Close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
