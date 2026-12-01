import { BookOpen, CloudUpload, Download, TriangleAlert } from "lucide-react";

const ERRORS = [
  { title: "\"Project could not be detected\"", fix: "Your ZIP must contain a website (index.html), a React/Vite project (package.json), or a complete Android Studio project (settings.gradle + app folder). If your project sits inside another folder in the ZIP, that is fine — we search inside folders automatically." },
  { title: "\"Web output not found\"", fix: "Your web project must produce a static site with an index.html. For React/Vite projects, make sure package.json has a \"build\" script (npm run build) that creates a dist or build folder." },
  { title: "\"Gradle build failed\"", fix: "The ZIP must include the gradlew file and the whole project, not just the app folder. Projects made for very old or very new Gradle/JDK versions may need their versions updated in the original project." },
  { title: "\"ZIP too large\"", fix: "Remove node_modules, .git and build folders from the ZIP before uploading — dependencies are installed automatically during the build. The limit is 100 MB." },
  { title: "\"Build queued for a long time\"", fix: "Builds run on a free GitHub Actions runner with limited minutes. If the queue is busy, your build starts automatically when a slot frees up. Nothing is lost." },
  { title: "\"APK will not install\"", fix: "Allow \"Install from unknown sources\" for your browser/files app in Android settings. Debug APKs install on any phone; a release APK for the Play Store needs your own signing key." },
];

export default function Docs() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="page-title flex items-center gap-3"><BookOpen className="text-accent-500" /> Documentation</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Simple instructions in English and Bangla. No technical knowledge needed.</p>

      <section className="card mt-8 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><CloudUpload size={19} className="text-accent-500" /> How to upload &amp; build</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li>Prepare one ZIP file of your website or Android project.</li>
          <li>Open the <strong>Builder</strong> page and drop the ZIP in the big upload box.</li>
          <li>Wait one moment — you will see <em>&quot;Project detected successfully&quot;</em> with the project type.</li>
          <li>Optionally type an app name and choose an icon. Everything else is automatic.</li>
          <li>Press <strong>Build APK</strong> and watch the Build Console. A normal build takes a few minutes.</li>
        </ol>
        <div className="subpanel mt-4 p-4 text-sm leading-relaxed">
          <p className="font-display font-semibold">বাংলায় সহজ নির্দেশনা</p>
          <p className="mt-1">আপনার ওয়েবসাইট বা অ্যান্ড্রয়েড প্রজেক্টের ZIP ফাইলটি Builder পেজে আপলোড করুন। সিস্টেম নিজে থেকেই প্রজেক্টের ধরন চিনে নেবে। চাইলে অ্যাপের নাম ও আইকন দিন — না দিলেও চলবে। তারপর <strong>Build APK</strong> বোতামে চাপ দিন আর অপেক্ষা করুন। বিল্ড শেষ হলে Download Center থেকে APK ডাউনলোড করুন।</p>
        </div>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Download size={19} className="text-accent-500" /> How to download &amp; install</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li>Open the <strong>Download Center</strong>. Only builds marked <em>completed</em> have a real APK.</li>
          <li>Press <strong>Download APK</strong>, or scan the QR code with your phone camera.</li>
          <li>Open the downloaded file on your Android phone and allow installation when asked.</li>
          <li>APK files are kept for 7 days — download yours before it expires.</li>
        </ol>
        <div className="subpanel mt-4 p-4 text-sm leading-relaxed">
          <p className="font-display font-semibold">বাংলায়</p>
          <p className="mt-1">Download Center-এ গিয়ে <strong>Download APK</strong> চাপুন, অথবা ফোনের ক্যামেরা দিয়ে QR কোড স্ক্যান করুন। ফোনে ফাইলটি খুললেই ইনস্টল শুরু হবে। APK ৭ দিন পর্যন্ত সংরক্ষিত থাকে।</p>
        </div>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><TriangleAlert size={19} className="text-amber-500" /> Common errors &amp; fixes</h2>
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
