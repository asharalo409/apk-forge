import { BackButton, PageHeader } from "../components/ui";
import { L } from "../lib/lang";
import type { Page } from "../lib/types";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card mt-5 p-5 sm:p-6">
      <h2 className="font-display text-base font-semibold tracking-tight">{title}</h2>
      <div className="mt-2.5 space-y-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{children}</div>
    </section>
  );
}

export default function Privacy({ onNavigate }: { onNavigate: (p: Page) => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <BackButton onClick={() => onNavigate("home")} />
      <PageHeader
        title={L("গোপনীয়তা নীতি", "Privacy Policy")}
        sub={L("আপনার কোড ও ফাইল আমাদের কাছে কীভাবে থাকে — সহজ ভাষায়। সর্বশেষ হালনাগাদ: ৪ ডিসেম্বর ২০২৬।", "How your code and files are handled — in plain language. Last updated: 4 December 2026.")}
      />

      <Section title={L("১. আমরা কী তথ্য নিই", "1. What we collect")}>
        <p>{L("অ্যাকাউন্টের তথ্য: আপনার ইমেইল ও প্রদর্শিত নাম (সাইন-ইনের জন্য)।", "Account details: your email and display name (for sign-in).")}</p>
        <p>{L("আপনার ফাইল: বিল্ডের জন্য আপলোড করা ZIP, তৈরি হওয়া APK/AAB, আর বিল্ড লগ।", "Your files: the ZIP you upload for a build, the resulting APK/AAB, and build logs.")}</p>
        <p>{L("সাহায্য বার্তা: সাহায্য পেজ থেকে পাঠানো বার্তা ও স্ক্রিনশট।", "Support messages: messages and screenshots you send from the Help page.")}</p>
        <p>{L("ব্যবহারের হিসাব: ডাউনলোডের সংখ্যা ও বিল্ডের অবস্থা — সেবাটি চালু রাখতে ও সীমা প্রয়োগ করতে।", "Usage counts: download counts and build status — to run the service and apply fair limits.")}</p>
      </Section>

      <Section title={L("২. তথ্য কোথায় থাকে", "2. Where it is stored")}>
        <p>{L("ডাটাবেস ও ফাইল থাকে Supabase-এর প্রাইভেট স্টোরেজে। বিল্ড চলে GitHub Actions-এর সাময়িক রানারে — বিল্ড শেষে সেই পরিবেশ মুছে যায়। ওয়েবসাইটটি হোস্ট করা Vercel-এ, আর ফন্ট আসে Google Fonts থেকে।", "Data and files live in Supabase private storage. Builds run on temporary GitHub Actions runners — that environment is discarded after the build. The website is hosted on Vercel, and fonts load from Google Fonts.")}</p>
      </Section>

      <Section title={L("৩. কে কী দেখতে পারে", "3. Who can see what")}>
        <p>{L("আপনার ZIP ও APK শুধু আপনারই। ডাউনলোড হয় স্বল্পমেয়াদি সাইনড লিংক দিয়ে, অ্যাকাউন্ট ছাড়া কেউ আপনার ফাইল পায় না।", "Your ZIP and APK are yours alone. Downloads use short-lived signed links; nobody without your account can reach your files.")}</p>
        <p>{L("কোনো বিল্ড পাবলিক করলে শুধু অ্যাপের নাম, আইকন, সাইজ ও লাইভ প্রিভিউ গ্যালারিতে সবাই দেখতে পারে — তবু ডাউনলোড করতে সাইন-ইন লাগে। প্রাইভেট বিল্ড গ্যালারিতে আসে না।", "If you make a build public, only the app name, icon, size and a live preview appear in the gallery — downloading still requires sign-in. Private builds never appear in the gallery.")}</p>
        <p>{L("অ্যাডমিন শুধু আপনার পাঠানো সাহায্য বার্তা ও প্ল্যাটফর্মের সামগ্রিক হিসাব দেখতে পারেন।", "The admin can only see the support messages you send and overall platform statistics.")}</p>
      </Section>

      <Section title={L("৪. কত দিন থাকে", "4. How long we keep it")}>
        <p>{L("বিল্ড ইতিহাসে প্রতিটি সংস্করণ থাকে ৭ দিন। যেকোনো বিল্ড আপনি ডাউনলোড পেজ থেকে যেকোনো সময় নিজে মুছে ফেলতে পারেন — মুছলে ফাইলও মুছে যায়। 'সব মুছুন' বোতামে একবারে সব মুছে ফেলা যায়।", "Each version stays in build history for 7 days. You can delete any build yourself at any time from the Downloads page — deleting removes the file too. The 'Delete all' button removes everything at once.")}</p>
      </Section>

      <Section title={L("৫. আপনার নিয়ন্ত্রণ", "5. Your control")}>
        <p>{L("বিল্ড ও সাহায্য-আলাপ আপনি নিজে মুছতে পারেন। পুরো অ্যাকাউন্ট মুছতে চাইলে সাহায্য পেজ থেকে বার্তা পাঠান — আমরা মুছে দিয়ে নিশ্চিত করব।", "You can delete your builds and support conversations yourself. To delete your whole account, send a message from the Help page — we will remove it and confirm.")}</p>
        <p>{L("থিম, ভাষা ও চেহারার সেটিং শুধু আপনার নিজের ব্রাউজারেই থাকে (local storage)। আমরা কোনো বিজ্ঞাপন-ট্র্যাকার ব্যবহার করি না।", "Theme, language and appearance settings live only in your own browser (local storage). We use no advertising trackers.")}</p>
      </Section>

      <Section title={L("৬. যোগাযোগ", "6. Contact")}>
        <p>{L("গোপনীয়তা নিয়ে যেকোনো প্রশ্নে এই সাইটের সাহায্য পেজ থেকে বার্তা পাঠান।", "For any privacy question, send a message from this site's Help page.")}</p>
      </Section>
    </div>
  );
}
