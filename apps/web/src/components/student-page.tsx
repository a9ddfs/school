"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "./app-shell";
import { useAuth } from "./auth-provider";
import { AppCard, EmptyState, StatusPill } from "./ui";

const quickLinks = [
  ["المواد", "/catalog", "استعراض الصفوف والمواد المتاحة."],
  ["اختبار جديد", "/exams/new", "اختر النطاق وعدد الأسئلة."],
  ["بنك الأخطاء", "/wrong-answers", "راجع الأسئلة التي تحتاج عناية."],
  ["التحديات", "/challenges", "ادخل تحديات مباشرة أو يومية."],
  ["النماذج الوزارية", "/ministerial-models", "تدرب على نماذج رسمية."],
  ["الإشعارات", "/notifications", "تابع الدعوات والإنجازات."],
];

export function StudentPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!auth.user && !auth.loading) {
      router.replace("/login");
    }
  }, [auth.loading, auth.user, router]);

  if (!auth.user) {
    return (
      <AppShell title={title}>
        <div className="rounded-lg border border-blue-100 bg-white p-6 shadow-sm">
          <StatusPill label="جاري التحقق" />
          <p className="mt-3 text-sm leading-7 text-slate-600">
            يتم التحقق من الجلسة قبل فتح مساحة الطالب.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={title}>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-blue-100 bg-white p-4 shadow-sm">
          <StatusPill label="تقدم اليوم" tone="green" />
          <p className="mt-4 text-3xl font-black text-slate-950">0</p>
          <p className="text-sm text-slate-600">أسئلة مكتملة في هذه الجلسة</p>
        </div>
        <div className="rounded-lg border border-blue-100 bg-white p-4 shadow-sm">
          <StatusPill label="سلسلة التدريب" />
          <p className="mt-4 text-3xl font-black text-slate-950">جاهز</p>
          <p className="text-sm text-slate-600">ابدأ محاولة جديدة لحساب التقدم.</p>
        </div>
        <div className="rounded-lg border border-blue-100 bg-white p-4 shadow-sm">
          <StatusPill label="تحدي اليوم" tone="amber" />
          <p className="mt-4 text-3xl font-black text-slate-950">متاح</p>
          <p className="text-sm text-slate-600">افتح صفحة التحديات عند الاستعداد.</p>
        </div>
      </div>

      <section className="mt-6 rounded-lg border border-blue-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-black text-slate-950">{title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">
          {description}
        </p>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {quickLinks.map(([label, href, body]) => (
          <AppCard key={href} title={label} href={href} body={body} />
        ))}
      </div>

      <div className="mt-6">
        <EmptyState
          title="لا توجد عناصر محفوظة في هذه الصفحة بعد"
          body="ستظهر البيانات الحقيقية هنا عند الاتصال بالـ API من هذه الصفحة."
        />
      </div>
    </AppShell>
  );
}
