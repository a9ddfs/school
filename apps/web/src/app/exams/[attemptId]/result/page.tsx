"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "../../../../components/app-shell";
import { useAuth } from "../../../../components/auth-provider";
import { EmptyState, SkeletonRows, StatusPill } from "../../../../components/ui";
import { apiRequest } from "../../../../lib/api";

interface ResultQuestion {
  attemptQuestionId: string;
  order: number;
  answerStatus: "CORRECT" | "INCORRECT" | "SKIPPED";
  selectedOptionId: string | null;
  correctOptionId: string | null;
}

interface ExamResult {
  id: string;
  status: string;
  questionCount: number;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  scorePercentage: number;
  questions: ResultQuestion[];
}

export default function ExamResultPage() {
  const params = useParams<{ attemptId: string }>();
  const auth = useAuth();
  const [result, setResult] = useState<ExamResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.accessToken || !params.attemptId) return;

    setLoading(true);
    apiRequest<ExamResult>(`/exams/attempts/${params.attemptId}/result`, {
      accessToken: auth.accessToken,
    })
      .then(setResult)
      .catch((requestError) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "تعذر تحميل نتيجة الاختبار.",
        ),
      )
      .finally(() => setLoading(false));
  }, [auth.accessToken, params.attemptId]);

  return (
    <AppShell title="نتيجة الاختبار">
      {loading ? (
        <SkeletonRows />
      ) : error ? (
        <EmptyState title="تعذر عرض النتيجة" body={error} />
      ) : result ? (
        <div className="grid gap-5">
          <section className="rounded-lg border border-blue-100 bg-white p-5 shadow-sm">
            <StatusPill label="تم إنهاء المحاولة" tone="green" />
            <div className="mt-5 grid gap-4 sm:grid-cols-4">
              <Metric label="الدرجة" value={`${result.scorePercentage}%`} />
              <Metric label="الصحيحة" value={result.correctCount.toString()} />
              <Metric label="الخاطئة" value={result.incorrectCount.toString()} />
              <Metric label="المجابة" value={result.answeredCount.toString()} />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/exams/new"
                className="focus-ring rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white"
              >
                اختبار جديد
              </Link>
              <Link
                href="/dashboard"
                className="focus-ring rounded-lg border border-blue-200 px-4 py-2 text-sm font-bold text-blue-700"
              >
                العودة للرئيسية
              </Link>
            </div>
          </section>

          <section className="rounded-lg border border-blue-100 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-black text-slate-950">تفصيل الأسئلة</h2>
            <div className="mt-4 grid gap-2">
              {result.questions.map((question) => (
                <div
                  key={question.attemptQuestionId}
                  className="flex items-center justify-between rounded-lg border border-blue-100 p-3 text-sm"
                >
                  <span className="font-bold text-slate-800">
                    السؤال {question.order}
                  </span>
                  <span
                    className={
                      question.answerStatus === "CORRECT"
                        ? "font-black text-emerald-700"
                        : question.answerStatus === "INCORRECT"
                          ? "font-black text-red-700"
                          : "font-black text-slate-500"
                    }
                  >
                    {question.answerStatus === "CORRECT"
                      ? "صحيح"
                      : question.answerStatus === "INCORRECT"
                        ? "خطأ"
                        : "متروك"}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
      <p className="text-sm font-bold text-slate-600">{label}</p>
      <p className="mt-2 text-2xl font-black text-slate-950">{value}</p>
    </div>
  );
}
