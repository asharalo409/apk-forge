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

export default function Terms({ onNavigate }: { onNavigate: (p: Page) => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <BackButton onClick={() => onNavigate("home")} />
      <PageHeader
        title={L("ব্যবহারের শর্তাবলি", "Terms of Use")}
        sub={L("APK Forge ব্যবহারের সহজ শর্ত। সর্বশেষ হালনাগাদ: ৪ ডিসেম্বর ২০২৬।", "The simple terms for using APK Forge. Last updated: 4 December 2026.")}
      />

      <Section title={L("১. সেবাটি কী", "1. What the service is")}>
        <p>{L("APK Forge আপনার প্রজেক্টের ZIP থেকে Android APK/AAB বানিয়ে দেয়। সেবাটি এখন ফ্রি এবং যেমন আছে তেমনভাবেই দেওয়া হয়।", "APK Forge builds an Android APK/AAB from your project ZIP. The service is currently free and provided as-is.")}</p>
      </Section>

      <Section title={L("২. আপনার দায়িত্ব", "2. Your responsibilities")}>
        <p>{L("শুধু নিজের প্রজেক্ট, অথবা যেগুলো ব্যবহারের অধিকার আপনার আছে — সেগুলোই আপলোড করুন। পাবলিক করা বিল্ডের বিষয়বস্তুর দায় সম্পূর্ণ আপনার।", "Upload only projects you own or have the right to use. You are fully responsible for the content of builds you make public.")}</p>
        <p>{L("আপনার অ্যাকাউন্টের পাসওয়ার্ড নিজের কাছে রাখুন; অ্যাকাউন্ট দিয়ে হওয়া কাজের দায় আপনার।", "Keep your account password to yourself; activity under your account is your responsibility.")}</p>
      </Section>

      <Section title={L("৩. যা করা যাবে না", "3. Acceptable use")}>
        <p>{L("ম্যালওয়্যার, ক্ষতিকর বা বেআইনি অ্যাপ বানানো, অন্যের কোড অনুমতি ছাড়া ব্যবহার করা, অথবা বিল্ড ব্যবস্থার অপব্যবহার করা যাবে না। নিয়ম ভাঙলে অ্যাডমিন পাবলিক বিল্ড সরিয়ে দিতে বা অ্যাকাউন্ট বন্ধ করতে পারেন।", "Do not build malware, harmful or illegal apps, use someone else's code without permission, or abuse the build system. If rules are broken, the admin may remove public builds or suspend the account.")}</p>
      </Section>

      <Section title={L("৪. ফ্রি সেবার সীমা", "4. Free-service limits")}>
        <p>{L("ফ্রি অবকাঠামোয় চলায় দৈনিক বিল্ডের সীমা থাকতে পারে এবং বিল্ড লাইনে অপেক্ষা করতে হতে পারে। ফিচার যেকোনো সময় বদলাতে, যোগ হতে বা বন্ধ হতে পারে।", "Because the service runs on free infrastructure, daily build limits may apply and builds may wait in a queue. Features may change, be added, or be discontinued at any time.")}</p>
      </Section>

      <Section title={L("৫. ওয়ারেন্টি ও দায়", "5. Warranty and liability")}>
        <p>{L("তৈরি APK ব্যবহারের আগে নিজে পরীক্ষা করে নিন। Play Store-এ প্রকাশের জন্য নিজের সাইনিং কি ও নিয়ম মেনে চলার দায়িত্ব আপনার। বিল্ড ব্যর্থ হওয়া বা ফাইল হারানোর জন্য আমরা দায়ী নই — গুরুত্বপূর্ণ প্রজেক্টের কপি নিজের কাছে রাখুন।", "Test the generated APK yourself before using it. For Play Store publishing, your own signing key and compliance are your responsibility. We are not liable for failed builds or lost files — keep your own copy of important projects.")}</p>
      </Section>

      <Section title={L("৬. শর্তের পরিবর্তন", "6. Changes to these terms")}>
        <p>{L("শর্ত বদলালে এই পেজেই হালনাগাদ করা হবে। বদলের পর সেবা ব্যবহার চালিয়ে গেলে তা নতুন শর্ত মেনে নেওয়া হিসেবে গণ্য হবে।", "If the terms change, this page will be updated. Continuing to use the service after a change counts as accepting the new terms.")}</p>
      </Section>
    </div>
  );
}
