"use client";

import { useMemo, useState } from "react";
import { AdminShell } from "./admin-shell";
import { EmptyState, StatusPill } from "./ui";

interface AdminPageProps {
  title: string;
  description: string;
  requiredPermission: string;
  resourceLabel: string;
}

const auditTrail = [
  "تم فتح السجل الإداري من الواجهة.",
  "أي تعديل فعلي يجب أن يسجل داخل audit logs في API.",
  "لا تعرض هذه الصفحة أسرارًا أو تفاصيل داخلية حساسة.",
];

const rows = [
  { id: "row-1", name: "عنصر تجريبي", status: "جاهز للمراجعة" },
  { id: "row-2", name: "عنصر محفوظ", status: "نشط" },
  { id: "row-3", name: "عنصر مؤرشف", status: "موقوف" },
];

export function AdminPage({
  title,
  description,
  requiredPermission,
  resourceLabel,
}: AdminPageProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const visibleRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = row.name.includes(search) || row.status.includes(search);
      const matchesFilter = filter === "all" || row.status === filter;
      return matchesSearch && matchesFilter;
    });
  }, [filter, search]);

  return (
    <AdminShell title={title} requiredPermission={requiredPermission}>
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <StatusPill label={resourceLabel} />
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
              {description}
            </p>
          </div>
          <button
            className="focus-ring rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white"
            onClick={() => setPendingAction("إنشاء أو تعديل")}
          >
            إجراء إداري
          </button>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-[1fr_14rem]">
          <label className="block">
            <span className="text-sm font-bold text-slate-700">بحث</span>
            <input
              className="focus-ring mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="ابحث بالاسم أو الحالة"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-slate-700">فلترة</span>
            <select
              className="focus-ring mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">الكل</option>
              <option value="جاهز للمراجعة">جاهز للمراجعة</option>
              <option value="نشط">نشط</option>
              <option value="موقوف">موقوف</option>
            </select>
          </label>
        </div>

        <div className="mt-5 overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full min-w-[36rem] text-right text-sm">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-4 py-3 font-black">المعرف</th>
                <th className="px-4 py-3 font-black">الاسم</th>
                <th className="px-4 py-3 font-black">الحالة</th>
                <th className="px-4 py-3 font-black">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {visibleRows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {row.id}
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">{row.name}</td>
                  <td className="px-4 py-3 text-slate-600">{row.status}</td>
                  <td className="px-4 py-3">
                    <button
                      className="focus-ring rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
                      onClick={() => setPendingAction(row.name)}
                    >
                      مراجعة
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {visibleRows.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="لا توجد نتائج"
              body="غيّر البحث أو الفلترة لعرض عناصر أخرى."
            />
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            صفحة {page} من 1، النتائج {visibleRows.length}
          </p>
          <div className="flex gap-2">
            <button
              className="focus-ring rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-500"
              disabled={page === 1}
            >
              السابق
            </button>
            <button
              className="focus-ring rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-500"
              disabled
            >
              التالي
            </button>
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-black text-slate-950">أثر التدقيق</h2>
        <div className="mt-3 space-y-2">
          {auditTrail.map((item) => (
            <p key={item} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
              {item}
            </p>
          ))}
        </div>
      </section>

      {pendingAction ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/40 px-4">
          <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
            <h2 className="text-lg font-black text-slate-950">تأكيد الإجراء</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              سيتم إرسال أي تعديل فعلي إلى API مع التحقق من الصلاحيات وتسجيل أثر التدقيق.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                className="focus-ring rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700"
                onClick={() => setPendingAction(null)}
              >
                إلغاء
              </button>
              <button
                className="focus-ring rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white"
                onClick={() => setPendingAction(null)}
              >
                تأكيد
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
