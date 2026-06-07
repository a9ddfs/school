"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { AppShell } from "../../../components/app-shell";
import { useAuth } from "../../../components/auth-provider";
import { EmptyState, SkeletonRows, StatusPill } from "../../../components/ui";
import { apiRequest } from "../../../lib/api";

interface Grade {
  id: string;
  name: string;
}

interface Subject {
  id: string;
  name: string;
}

interface ExamAttempt {
  id: string;
}

export default function NewExamPage() {
  const auth = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialGradeId = searchParams.get("gradeId") ?? "";
  const initialSubjectId = searchParams.get("subjectId") ?? "";
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [gradeId, setGradeId] = useState(initialGradeId);
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [mode, setMode] = useState<"TRAINING" | "EXAM">("TRAINING");
  const [questionCount, setQuestionCount] = useState(10);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.accessToken) return;

    setLoading(true);
    apiRequest<Grade[]>("/catalog/grades", { accessToken: auth.accessToken })
      .then((items) => {
        setGrades(items);
        if (!gradeId) {
          setGradeId(items[0]?.id ?? "");
        }
      })
      .catch((requestError) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "تعذر تحميل الصفوف.",
        ),
      )
      .finally(() => setLoading(false));
  }, [auth.accessToken, gradeId]);

  useEffect(() => {
    if (!auth.accessToken || !gradeId) return;

    apiRequest<Subject[]>(`/catalog/grades/${gradeId}/subjects`, {
      accessToken: auth.accessToken,
    })
      .then((items) => {
        setSubjects(items);
        if (!initialSubjectId || !items.some((item) => item.id === subjectId)) {
          setSubjectId(items[0]?.id ?? "");
        }
      })
      .catch((requestError) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "تعذر تحميل المواد.",
        ),
      );
  }, [auth.accessToken, gradeId, initialSubjectId, subjectId]);

  const canSubmit = useMemo(
    () => Boolean(auth.accessToken && gradeId && subjectId && !submitting),
    [auth.accessToken, gradeId, subjectId, submitting],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth.accessToken || !canSubmit) return;

    setSubmitting(true);
    setError(null);
    try {
      const attempt = await apiRequest<ExamAttempt>("/exams/attempts", {
        method: "POST",
        accessToken: auth.accessToken,
        body: JSON.stringify({
          mode,
          scopeType: "SUBJECT",
          gradeId,
          subjectId,
          questionCount,
          durationSeconds: mode === "EXAM" ? 1800 : undefined,
        }),
      });
      router.push(`/exams/${attempt.id}`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "تعذر إنشاء الاختبار.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell title="اختبار جديد">
      <section className="rounded-lg border border-blue-100 bg-white p-5 shadow-sm">
        <StatusPill label="إعداد المحاولة" />
        <p className="mt-3 text-sm leading-7 text-slate-600">
          اختر الصف والمادة وعدد الأسئلة، ثم ابدأ المحاولة مباشرة.
        </p>

        {loading ? (
          <div className="mt-5">
            <SkeletonRows />
          </div>
        ) : (
          <form className="mt-5 grid gap-4" onSubmit={handleSubmit}>
            <label className="grid gap-2 text-sm font-bold text-slate-800">
              الصف
              <select
                className="focus-ring rounded-lg border border-blue-100 bg-white px-3 py-2"
                value={gradeId}
                onChange={(event) => setGradeId(event.target.value)}
              >
                {grades.map((grade) => (
                  <option key={grade.id} value={grade.id}>
                    {grade.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-2 text-sm font-bold text-slate-800">
              المادة
              <select
                className="focus-ring rounded-lg border border-blue-100 bg-white px-3 py-2"
                value={subjectId}
                onChange={(event) => setSubjectId(event.target.value)}
              >
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-bold text-slate-800">
                النمط
                <select
                  className="focus-ring rounded-lg border border-blue-100 bg-white px-3 py-2"
                  value={mode}
                  onChange={(event) =>
                    setMode(event.target.value as "TRAINING" | "EXAM")
                  }
                >
                  <option value="TRAINING">تدريب مع إظهار الإجابة بعد الحل</option>
                  <option value="EXAM">اختبار بدون إظهار الإجابة أثناء الحل</option>
                </select>
              </label>

              <label className="grid gap-2 text-sm font-bold text-slate-800">
                عدد الأسئلة
                <input
                  className="focus-ring rounded-lg border border-blue-100 px-3 py-2"
                  type="number"
                  min={1}
                  max={50}
                  value={questionCount}
                  onChange={(event) => setQuestionCount(Number(event.target.value))}
                />
              </label>
            </div>

            {error ? <EmptyState title="تعذر البدء" body={error} /> : null}

            <button
              className="focus-ring rounded-lg bg-blue-700 px-5 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:bg-slate-300"
              disabled={!canSubmit}
              type="submit"
            >
              {submitting ? "جاري إنشاء الاختبار..." : "ابدأ الاختبار"}
            </button>
          </form>
        )}
      </section>
    </AppShell>
  );
}
