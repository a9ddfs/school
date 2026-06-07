import Link from "next/link";
import { AppCard, StatusPill } from "../components/ui";

export default function Home() {
  return (
    <main className="min-h-screen">
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-[1.1fr_0.9fr] md:items-center md:py-16">
        <div>
          <StatusPill label="منصة طلابية عربية" />
          <h1 className="mt-5 max-w-3xl text-4xl font-black leading-tight text-slate-950 md:text-6xl">
            بنك الأسئلة
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            تدرب، اختبر نفسك، راجع أخطاءك، وادخل تحديات مباشرة أو يومية من مكان
            واحد.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="focus-ring rounded-lg bg-blue-700 px-5 py-3 font-bold text-white shadow-sm hover:bg-blue-800"
            >
              إنشاء حساب
            </Link>
            <Link
              href="/login"
              className="focus-ring rounded-lg border border-blue-200 bg-white px-5 py-3 font-bold text-blue-800"
            >
              تسجيل الدخول
            </Link>
          </div>
        </div>
        <div className="grid gap-3 rounded-lg border border-blue-100 bg-white p-4 shadow-sm">
          <AppCard
            title="تدريب ذكي"
            body="اختبارات تدريبية، بنك أخطاء، وتقدم يومي."
            href="/dashboard"
            meta="ابدأ من لوحة الطالب"
          />
          <AppCard
            title="تحديات"
            body="غرف مباشرة، تحديات يومية، ودعوات الأصدقاء."
            href="/challenges"
            meta="جاهز للتوسع"
          />
        </div>
      </section>
    </main>
  );
}
