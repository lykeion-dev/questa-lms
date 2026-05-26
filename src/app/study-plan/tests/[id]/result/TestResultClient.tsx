"use client";

import { useEffect, useState } from "react";
import { getAuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface TestQuestion {
  id: number;
  questionText: string;
  questionType: string;
  choices?: { text: string; isCorrect: boolean }[];
  correctAnswer?: string | null;
  score?: number | null;
  explanation?: string | null;
}

interface Test {
  id: number;
  title: string;
  subject: string;
  testType: string;
  maxScore?: number | null;
  questions?: TestQuestion[];
}

interface TestResult {
  id: number;
  score?: number | null;
  answers?: Record<string, unknown>[] | null;
  feedback?: string | null;
  status: string;
  submittedAt?: string | null;
  gradedAt?: string | null;
  test?: (Test & { id: number }) | null;
}

export default function TestResultClient({ id }: { id: string }) {
  const [result, setResult] = useState<TestResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const user = getAuthUser();
    if (!user) {
      if (typeof window !== "undefined") window.location.href = "/study-plan/login/";
      return;
    }

    async function fetchResult() {
      try {
        const res = await fetch(`${API_BASE}/api/test-results?filters[test][documentId][$eq]=${id}&populate=test&populate=questions`);
        if (!res.ok) throw new Error("Not found");
        const json = await res.json();
        if (json.data.length === 0) throw new Error("結果が見つかりません");
        setResult(json.data[0]);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchResult();
  }, [id]);

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error || !result) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">結果が見つかりません</h2>
        <a href="/study-plan/tests/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">← テスト一覧に戻る</a>
      </div>
    );
  }

  const test = result.test;
  const questions = test?.questions ?? [];
  const answers = result.answers ?? [];
  const percentage = test?.maxScore && result.score ? Math.round((result.score / test.maxScore) * 100) : null;

  return (
    <div>
      <a href="/study-plan/tests/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">← テスト一覧に戻る</a>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800">{test?.title || "テスト結果"}</h2>
        <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-500">
          <span>📚 {test?.subject}</span>
          {result.submittedAt && <span>📅 提出: {new Date(result.submittedAt).toLocaleDateString("ja-JP")}</span>}
          {result.gradedAt && <span>✅ 採点: {new Date(result.gradedAt).toLocaleDateString("ja-JP")}</span>}
        </div>

        {/* Score */}
        <div className="mt-6 flex items-center gap-6">
          <div className="text-center">
            <div className={`text-4xl font-bold ${percentage !== null && percentage >= 80 ? "text-green-600" : percentage !== null && percentage >= 60 ? "text-amber-600" : "text-red-600"}`}>
              {result.score ?? "—"} / {test?.maxScore ?? "?"}
            </div>
            {percentage !== null && <div className="mt-1 text-sm text-slate-500">{percentage}%</div>}
          </div>
          <div className="flex-1">
            <div className="h-3 w-full rounded-full bg-slate-200">
              <div className={`h-3 rounded-full transition-all ${percentage !== null && percentage >= 80 ? "bg-green-500" : percentage !== null && percentage >= 60 ? "bg-amber-500" : "bg-red-500"}`}
                style={{ width: `${percentage ?? 0}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Questions review */}
      <div className="mt-6 space-y-4">
        {questions.map((q, index) => {
          const userAnswer = answers.find((a: Record<string, unknown>) => a.questionId === q.id);
          const answerText = (userAnswer?.answer as string) || "無回答";
          const isCorrect = q.questionType === "multiple_choice" && q.choices
            ? q.choices.find(c => c.text === answerText)?.isCorrect ?? false
            : answerText === q.correctAnswer;

          return (
            <div key={q.id} className={`rounded-lg border p-4 shadow-sm ${isCorrect ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
              <div className="flex items-start gap-3">
                <span className="text-xl">{isCorrect ? "✅" : "❌"}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-500">問{index + 1}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{q.score ?? 1}点</span>
                  </div>
                  <p className="mt-1 font-medium text-slate-800">{q.questionText}</p>
                  <div className="mt-2 space-y-1 text-sm">
                    <p><span className="font-medium text-slate-600">あなたの回答:</span> <span className={isCorrect ? "text-green-700" : "text-red-700"}>{answerText}</span></p>
                    {!isCorrect && q.correctAnswer && <p><span className="font-medium text-slate-600">正解:</span> <span className="text-green-700">{q.correctAnswer}</span></p>}
                    {q.explanation && <p className="mt-1 text-slate-600">💡 {q.explanation}</p>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Feedback */}
      {result.feedback && (
        <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-blue-800">👨‍🏫 講師フィードバック</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-blue-900">{result.feedback}</p>
        </div>
      )}
    </div>
  );
}
