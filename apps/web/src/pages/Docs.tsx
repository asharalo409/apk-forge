import { BookOpen, CloudUpload, Download, TriangleAlert } from "lucide-react";
import { L } from "../lib/lang";

function errors() {
  return [
  { title: L("\"প্রজেক্ট শনাক্ত করা যায়নি\"", "\"Project could not be detected\""), fix: L("আপনার ZIP-এ থাকতে হবে ওয়েবসাইট (index.html), React/Vite প্রজেক্ট (package.json), অথবা পূর্ণাঙ্গ Android Studio প্রজেক্ট (settings.gradle + app ফোল্ডার)। প্রজেক্ট ZIP-এর ভেতরে অন্য ফোল্ডারে থাকলেও চলবে — আমরা ফোল্ডারের ভেতরে নিজে থেকেই খুঁজি।", "Your ZIP must contain a website (index.html), a React/Vite project (package.json), or a complete Android Studio project (settings.gradle + app folder). If your project sits inside another folder in the ZIP, that is fine — we search inside folders automatically.") },
  { title: L("\"ওয়েব আউটপুট পাওয়া যায়নি\"", "\"Web output not found\""), fix: L("আপনার ওয়েব প্রজেক্টকে index.html-সহ স্ট্যাটিক সাইট তৈরি করতে হবে। React/Vite প্রজেক্টের জন্য নিশ্চিত করুন package.json-এ \"build\" script (npm run build) আছে, যা dist বা build ফোল্ডার তৈরি করে।", "Your web project must produce a static site with an index.html. For React/Vite projects, make sure package.json has a \"build\" script (npm run build) that creates a dist or build folder.") },
  { title: L("\"Gradle বিল্ড ব্যর্থ\"", "\"Gradle build failed\""), fix: L("ZIP-এ gradlew ফাইলসহ পুরো প্রজেক্ট থাকতে হবে, শুধু app ফোল্ডার নয়। খুব পুরনো বা খুব নতুন Gradle/JDK সংস্করণের জন্য তৈরি প্রজেক্টে মূল প্রজেক্টে সংস্করণ আপডেট করতে হতে পারে।", "The ZIP must include the gradlew file and the whole project, not just the app folder. Projects made for very old or very new Gradle/JDK versions may need their versions updated in the original project.") },
  { title: L("\"ZIP খুব বড়\"", "\"ZIP too large\""), fix: L("আপলোডের আগে ZIP থেকে node_modules, .git আর build ফোল্ডার সরিয়ে দিন — ডিপেন্ডেন্সি বিল্ডের সময় নিজে থেকেই ইনস্টল হয়। সীমা ১০০ MB।", "Remove node_modules, .git and build folders from the ZIP before uploading — dependencies are installed automatically during the build. The limit is 100 MB.") },
  { title: L("\"বিল্ড অনেকক্ষণ লাইনে আছে\"", "\"Build queued for a long time\""), fix: L("বিল্ড চলে ফ্রি GitHub Actions রানারে, যার মিনিট সীমিত। লাইন ব্যস্ত থাকলে জায়গা খালি হলেই আপনার বিল্ড নিজে থেকে শুরু হবে। কিছুই হারাবে না।", "Builds run on a free GitHub Actions runner with limited minutes. If the queue is busy, your build starts automatically when a slot frees up. Nothing is lost.") },
  { title: L("\"APK ইনস্টল হচ্ছে না\"", "\"APK will not install\""), fix: L("Android সেটিংসে আপনার ব্রাউজার/ফাইল অ্যাপের জন্য \"Install from unknown sources\" অনুমতি দিন। Debug APK যেকোনো ফোনে ইনস্টল হয়; Play Store-এর জন্য release APK-তে নিজের signing key লাগে।", "Allow \"Install from unknown sources\" for your browser/files app in Android settings. Debug APKs install on any phone; a release APK for the Play Store needs your own signing key.") },
  ];
}

export default function Docs() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="page-title flex items-center gap-3"><BookOpen className="text-accent-500" /> {L("নির্দেশিকা", "Documentation")}</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{L("সহজ বাংলায় নির্দেশনা। কোনো কারিগরি জ্ঞান লাগবে না।", "Simple instructions. No technical knowledge needed.")}</p>

      <section className="card mt-8 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><CloudUpload size={19} className="text-accent-500" /> {L("আপলোড ও বিল্ড যেভাবে করবেন", "How to upload & build")}</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li>{L("আপনার ওয়েবসাইট বা Android প্রজেক্টের একটি ZIP ফাইল তৈরি করুন।", "Prepare one ZIP file of your website or Android project.")}</li>
          <li>{L("বিল্ডার পেজ খুলে বড় আপলোড বাক্সে ZIP-টি ছাড়ুন।", "Open the Builder page and drop the ZIP in the big upload box.")}</li>
          <li>{L("এক মুহূর্ত অপেক্ষা করুন — প্রজেক্টের ধরনসহ", "Wait one moment — you will see")} <em>&quot;{L("প্রজেক্ট সফলভাবে শনাক্ত হয়েছে", "Project detected successfully")}&quot;</em> {L("দেখতে পাবেন।", "with the project type.")}</li>
          <li>{L("চাইলে অ্যাপের নাম লিখুন আর আইকন বাছাই করুন। বাকি সব নিজে থেকেই হয়।", "Optionally type an app name and choose an icon. Everything else is automatic.")}</li>
          <li><strong>{L("APK বানান", "Build APK")}</strong> {L("চাপুন আর বিল্ড কনসোল দেখুন। সাধারণ বিল্ডে কয়েক মিনিট লাগে।", "and watch the Build Console. A normal build takes a few minutes.")}</li>
        </ol>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Download size={19} className="text-accent-500" /> {L("ডাউনলোড ও ইনস্টল যেভাবে করবেন", "How to download & install")}</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li><strong>{L("ডাউনলোড সেন্টার", "Download Center")}</strong> {L("খুলুন। শুধু", "— only builds marked")} <em>{L("সম্পন্ন", "completed")}</em> {L("চিহ্নিত বিল্ডেই আসল APK থাকে।", "have a real APK.")}</li>
          <li><strong>{L("APK ডাউনলোড", "Download APK")}</strong> {L("চাপুন, অথবা ফোনের ক্যামেরা দিয়ে QR কোড স্ক্যান করুন।", "or scan the QR code with your phone camera.")}</li>
          <li>{L("ডাউনলোড করা ফাইলটি Android ফোনে খুলুন আর চাইলে ইনস্টলের অনুমতি দিন।", "Open the downloaded file on your Android phone and allow installation when asked.")}</li>
          <li>{L("APK ফাইল ৭ দিন থাকে — মেয়াদ শেষের আগেই ডাউনলোড করে নিন।", "APK files are kept for 7 days — download yours before it expires.")}</li>
        </ol>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><TriangleAlert size={19} className="text-amber-500" /> {L("সাধারণ এরর ও সমাধান", "Common errors & fixes")}</h2>
        <div className="mt-3 space-y-4">
          {errors().map((e) => (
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
