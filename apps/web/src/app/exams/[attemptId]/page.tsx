"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../../../components/app-shell";
import { useAuth } from "../../../components/auth-provider";
import { EmptyState, SkeletonRows, StatusPill } from "../../../components/ui";
import { apiRequest } from "../../../lib/api";

interface AttemptQuestion {
  attemptQuestionId: string;
  order: number;
  answered: boolean;
  question: {
    id: string;
    text: string;
    type: string;
    options: Array<{
      id: string;
      key: string;
      text: string;
    }>;
  };
}

interface Attempt {
  id: string;
  mode: "TRAINING" | "EXAM";
  status: string;
  questionCount: number;
  answeredCount: number;
  questions: AttemptQuestion[];
}

interface AnswerResponse {
  attemptQuestionId: string;
  status: string;
  correct?: boolean;
  correctOptionId?: string | null;
}

export default function ExamAttemptPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const auth = useAuth();
  const attemptId = params.attemptId;
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [lastAnswer, setLastAnswer] = useState<AnswerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentQuestion = attempt?.questions[currentIndex];
  const answeredQuestions = useMemo(
    () => attempt?.questions.filter((question) => question.answered).length ?? 0,
    [attempt],
  );

  useEffect(() => {
    if (!auth.accessToken || !attemptId) return;

    setLoading(true);
    apiRequest<Attempt>(`/exams/attempts/${attemptId}`, {
      accessToken: auth.accessToken,
    })
      .then((response) => {
        setAttempt(response);
        const firstOpen = response.questions.findIndex((item) => !item.answered);
        setCurrentIndex(firstOpen >= 0 ? firstOpen : 0);
      })
      .catch((requestError) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "تعذر تحميل محاولة الاختبار.",
        ),
      )
      .finally(() => setLoading(false));
  }, [auth.accessToken, attemptId]);

  async function submitAnswer() {
    if (!auth.accessToken || !attempt || !currentQuestion || !selectedOptionId) {
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await apiRequest<AnswerResponse>(
        `/exams/attempts/${attempt.id}/answers`,
        {
          method: "POST",
          accessToken: auth.accessToken,
          body: JSON.stringify({
            attemptQuestionId: currentQuestion.attemptQuestionId,
            selectedOptionId,
          }),
        },
      );
      setLastAnswer(response);
      setAttempt({
        ...attempt,
        answeredCount: attempt.answeredCount + 1,
        questions: attempt.questions.map((question) =>
          question.attemptQuestionId === currentQuestion.attemptQuestionId
            ? { ...question, answered: true }
            : question,
        ),
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "تعذر إرسال الإجابة.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function finishAttempt() {
    if (!auth.accessToken || !attempt) return;

    setSubmitting(true);
    setError(null);
    try {
      await apiRequest(`/exams/attempts/${attempt.id}/finish`, {
        method: "POST",
        accessToken: auth.accessToken,
      });
      router.push(`/exams/${attempt.id}/result`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "تعذر إنهاء الاختبار.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function goToQuestion(index: number) {
    setCurrentIndex(index);
    setSelectedOptionId("");
    setLastAnswer(null);
  }

  return (
    <AppShell title="محاولة الاختبار">
      {loading ? (
        <SkeletonRows />
      ) : error && !attempt ? (
        <EmptyState title="تعذر فتح الاختبار" body={error} />
      ) : attempt && currentQuestion ? (
        <div className="grid gap-5 xl:grid-cols-[1fr_16rem]">
          <section className="rounded-lg border border-blue-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusPill
                label={
                  attempt.mode === "TRAINING" ? "تدريب" : "اختبار رسمي"
                }
              />
              <p className="text-sm font-bold text-slate-600">
                السؤال {currentIndex + 1} من {attempt.questionCount}
              </p>
            </div>

            <h2 className="mt-5 text-xl font-black leading-9 text-slate-950">
              {currentQuestion.question.text}
            </h2>

            <div className="mt-5 grid gap-3">
              {currentQuestion.question.options.map((option) => {
                const isSelected = selectedOptionId === option.id;
                const isCorrect =
                  lastAnswer?.correctOptionId &&
                  lastAnswer.correctOptionId === option.id;
                return (
                  <button
                    key={option.id}
                    className={`focus-ring rounded-lg border p-4 text-right text-sm font-bold transition ${
                      isCorrect
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : isSelected
                          ? "border-blue-700 bg-blue-50 text-blue-900"
                          : "border-blue-100 bg-white text-slate-800 hover:bg-blue-50"
                    }`}
                    disabled={currentQuestion.answered}
                    onClick={() => setSelectedOptionId(option.id)}
                    type="button"
                  >
                    <span className="ml-2 text-blue-700">{option.key}</span>
                    {option.text}
                  </button>
                );
              })}
            </div>

            {lastAnswer ? (
              <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-bold text-slate-800">
                {lastAnswer.correct === true
                  ? "إجابة صحيحة."
                  : lastAnswer.correct === false
                    ? "إجابة غير صحيحة."
                    : "تم حفظ الإجابة."}
              </div>
            ) : null}

            {error ? (
              <div className="mt-4">
                <EmptyState title="حدث خطأ" body={error} />
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                className="focus-ring rounded-lg bg-blue-700 px-5 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                disabled={
                  submitting || currentQuestion.answered || !selectedOptionId
                }
                onClick={() => void submitAnswer()}
                type="button"
              >
                {currentQuestion.answered ? "تمت الإجابة" : "تأكيد الإجابة"}
              </button>
              <button
                className="focus-ring rounded-lg border border-blue-200 px-5 py-3 text-sm font-black text-blue-700"
                onClick={() =>
                  goToQuestion(
                    Math.min(currentIndex + 1, attempt.questions.length - 1),
                  )
                }
                type="button"
              >
                السؤال التالي
              </button>
              <button
                className="focus-ring rounded-lg border border-emerald-200 px-5 py-3 text-sm font-black text-emerald-700"
                disabled={submitting}
                onClick={() => void finishAttempt()}
                type="button"
              >
                إنهاء الاختبار
              </button>
            </div>
          </section>

          <aside className="rounded-lg border border-blue-100 bg-white p-4 shadow-sm">
            <p className="text-sm font-black text-slate-950">
              التقدم: {answeredQuestions} / {attempt.questionCount}
            </p>
            <div className="mt-4 grid grid-cols-5 gap-2 xl:grid-cols-4">
              {attempt.questions.map((question, index) => (
                <button
                  key={question.attemptQuestionId}
                  className={`focus-ring h-10 rounded-lg text-sm font-black ${
                    index === currentIndex
                      ? "bg-blue-700 text-white"
                      : question.answered
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-700"
                  }`}
                  onClick={() => goToQuestion(index)}
                  type="button"
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </aside>
        </div>
      ) : (
        <EmptyState
          title="لا توجد أسئلة"
          body="أنشئ محاولة جديدة من صفحة اختبار جديد."
        />
      )}
    </AppShell>
  );
}
