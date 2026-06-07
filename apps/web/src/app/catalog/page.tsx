"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "../../components/app-shell";
import { useAuth } from "../../components/auth-provider";
import { EmptyState, SkeletonRows, StatusPill } from "../../components/ui";
import { apiRequest } from "../../lib/api";

interface Grade {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
}

interface Subject {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
}

export default function CatalogPage() {
  const auth = useAuth();
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedGradeId, setSelectedGradeId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.accessToken) return;

    setLoading(true);
    apiRequest<Grade[]>("/catalog/grades", { accessToken: auth.accessToken })
      .then((items) => {
        setGrades(items);
        setSelectedGradeId(items[0]?.id ?? "");
      })
      .catch((requestError) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "تعذر تحميل الصفوف.",
        ),
      )
      .finally(() => setLoading(false));
  }, [auth.accessToken]);

  useEffect(() => {
    if (!auth.accessToken || !selectedGradeId) return;

    apiRequest<Subject[]>(`/catalog/grades/${selectedGradeId}/subjects`, {
      accessToken: auth.accessToken,
    })
      .then(setSubjects)
      .catch((requestError) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "تعذر تحميل المواد.",
        ),
      );
  }, [auth.accessToken, selectedGradeId]);

  return (
    <AppShell title="المواد">
      <section className="rounded-lg border border-blue-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <StatusPill label="الفهرس الدراسي" />
            <p className="mt-3 text-sm leading-7 text-slate-600">
              اختر الصف ثم افتح المادة أو ابدأ اختبارا مباشرا منها.
            </p>
          </div>
          <Link
            href="/exams/new"
            className="focus-ring rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white"
          >
            اختبار جديد
          </Link>
        </div>

        {loading ? (
          <div className="mt-5">
            <SkeletonRows />
          </div>
        ) : error ? (
          <EmptyState title="تعذر تحميل المواد" body={error} />
        ) : (
          <>
            <div className="mt-5 flex flex-wrap gap-2">
              {grades.map((grade) => (
                <button
                  key={grade.id}
                  className={`focus-ring rounded-lg border px-4 py-2 text-sm font-bold ${
                    selectedGradeId === grade.id
                      ? "border-blue-700 bg-blue-700 text-white"
                      : "border-blue-100 bg-white text-slate-700 hover:bg-blue-50"
                  }`}
                  onClick={() => setSelectedGradeId(grade.id)}
                >
                  {grade.name}
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {subjects.map((subject) => (
                <div
                  key={subject.id}
                  className="rounded-lg border border-blue-100 bg-white p-4 shadow-sm"
                >
                  <h2 className="text-lg font-black text-slate-950">
                    {subject.name}
                  </h2>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
                    {subject.description ?? "مادة متاحة للتدريب والاختبارات."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={`/subjects/${subject.id}`}
                      className="focus-ring rounded-lg border border-blue-200 px-3 py-2 text-sm font-bold text-blue-700"
                    >
                      عرض المادة
                    </Link>
                    <Link
                      href={`/exams/new?gradeId=${selectedGradeId}&subjectId=${subject.id}`}
                      className="focus-ring rounded-lg bg-blue-700 px-3 py-2 text-sm font-bold text-white"
                    >
                      ابدأ اختبار
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {subjects.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  title="لا توجد مواد لهذا الصف"
                  body="اختر صفا آخر أو تحقق من الفهرس الدراسي لاحقا."
                />
              </div>
            ) : null}
          </>
        )}
      </section>
    </AppShell>
  );
}
