"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-lg border border-red-100 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold text-red-700">تعذر تحميل الصفحة</p>
        <h1 className="mt-2 text-2xl font-black text-slate-950">
          حدث خطأ غير متوقع
        </h1>
        <p className="mt-2 text-sm leading-7 text-slate-600">
          لم يتم عرض تفاصيل داخلية. أعد المحاولة أو ارجع للصفحة السابقة.
        </p>
        <button
          className="focus-ring mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white"
          onClick={() => reset()}
        >
          إعادة المحاولة
        </button>
      </div>
    </main>
  );
}
