import { BookOpen, CloudUpload, Download, TriangleAlert } from "lucide-react";

const ERRORS = [
  { title: "\"প্রজেক্ট শনাক্ত করা যায়নি\"", fix: "আপনার ZIP-এ থাকতে হবে ওয়েবসাইট (index.html), React/Vite প্রজেক্ট (package.json), অথবা পূর্ণাঙ্গ Android Studio প্রজেক্ট (settings.gradle + app ফোল্ডার)। প্রজেক্ট ZIP-এর ভেতরে অন্য ফোল্ডারে থাকলেও চলবে — আমরা ফোল্ডারের ভেতরে নিজে থেকেই খুঁজি।" },
  { title: "\"ওয়েব আউটপুট পাওয়া যায়নি\"", fix: "আপনার ওয়েব প্রজেক্টকে index.html-সহ স্ট্যাটিক সাইট তৈরি করতে হবে। React/Vite প্রজেক্টের জন্য নিশ্চিত করুন package.json-এ \"build\" script (npm run build) আছে, যা dist বা build ফোল্ডার তৈরি করে।" },
  { title: "\"Gradle বিল্ড ব্যর্থ\"", fix: "ZIP-এ gradlew ফাইলসহ পুরো প্রজেক্ট থাকতে হবে, শুধু app ফোল্ডার নয়। খুব পুরনো বা খুব নতুন Gradle/JDK সংস্করণের জন্য তৈরি প্রজেক্টে মূল প্রজেক্টে সংস্করণ আপডেট করতে হতে পারে।" },
  { title: "\"ZIP খুব বড়\"", fix: "আপলোডের আগে ZIP থেকে node_modules, .git আর build ফোল্ডার সরিয়ে দিন — ডিপেন্ডেন্সি বিল্ডের সময় নিজে থেকেই ইনস্টল হয়। সীমা ১০০ MB।" },
  { title: "\"বিল্ড অনেকক্ষণ লাইনে আছে\"", fix: "বিল্ড চলে ফ্রি GitHub Actions রানারে, যার মিনিট সীমিত। লাইন ব্যস্ত থাকলে জায়গা খালি হলেই আপনার বিল্ড নিজে থেকে শুরু হবে। কিছুই হারাবে না।" },
  { title: "\"APK ইনস্টল হচ্ছে না\"", fix: "Android সেটিংসে আপনার ব্রাউজার/ফাইল অ্যাপের জন্য \"Install from unknown sources\" অনুমতি দিন। Debug APK যেকোনো ফোনে ইনস্টল হয়; Play Store-এর জন্য release APK-তে নিজের signing key লাগে।" },
];

export default function Docs() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="page-title flex items-center gap-3"><BookOpen className="text-accent-500" /> নির্দেশিকা</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">সহজ বাংলায় নির্দেশনা। কোনো কারিগরি জ্ঞান লাগবে না।</p>

      <section className="card mt-8 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><CloudUpload size={19} className="text-accent-500" /> আপলোড ও বিল্ড যেভাবে করবেন</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li>আপনার ওয়েবসাইট বা Android প্রজেক্টের একটি ZIP ফাইল তৈরি করুন।</li>
          <li><strong>বিল্ডার</strong> পেজ খুলে বড় আপলোড বাক্সে ZIP-টি ছাড়ুন।</li>
          <li>এক মুহূর্ত অপেক্ষা করুন — প্রজেক্টের ধরনসহ <em>&quot;প্রজেক্ট সফলভাবে শনাক্ত হয়েছে&quot;</em> দেখতে পাবেন।</li>
          <li>চাইলে অ্যাপের নাম লিখুন আর আইকন বাছাই করুন। বাকি সব নিজে থেকেই হয়।</li>
          <li><strong>APK বানান</strong> চাপুন আর বিল্ড কনসোল দেখুন। সাধারণ বিল্ডে কয়েক মিনিট লাগে।</li>
        </ol>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Download size={19} className="text-accent-500" /> ডাউনলোড ও ইনস্টল যেভাবে করবেন</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li><strong>ডাউনলোড সেন্টার</strong> খুলুন। শুধু <em>সম্পন্ন</em> চিহ্নিত বিল্ডেই আসল APK থাকে।</li>
          <li><strong>APK ডাউনলোড</strong> চাপুন, অথবা ফোনের ক্যামেরা দিয়ে QR কোড স্ক্যান করুন।</li>
          <li>ডাউনলোড করা ফাইলটি Android ফোনে খুলুন আর চাইলে ইনস্টলের অনুমতি দিন।</li>
          <li>APK ফাইল ৭ দিন থাকে — মেয়াদ শেষের আগেই ডাউনলোড করে নিন।</li>
        </ol>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><TriangleAlert size={19} className="text-amber-500" /> সাধারণ এরর ও সমাধান</h2>
        <div className="mt-3 space-y-4">
          {ERRORS.map((e) => (
            <div key={e.title}>
              <p className="font-display text-sm font-semibold">{e.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{e.fix}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
