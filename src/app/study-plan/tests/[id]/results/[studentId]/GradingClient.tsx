"use client";

import { useEffect, useState } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";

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
  documentId: string;
  title: string;
  subject: string;
  maxScore?: number | null;
  questions?: TestQuestion[];
}

interface TestResult {
  id: number;
  documentId: string;
  score?: number | null;
  answers?: Record<string, unknown>[] | null;
  feedback?: string | null;
  status: string;
  student?: { firstName: string; lastName: string } | null;
}

export default function GradingClient({ testId, resultId }: { testId: string; resultId: string }) {
  const [test, setTest] = useState<Test | null>(null);
  const [result, setResult] = useState<TestResult | null>(null);
  const [scores, setScores] = useState<Record<number, number>>({});
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getAuthUser();
    if (!user || (user.role_type !== "tutor" && user.role_type !== "admin")) {
      if (typeof window !== "undefined") window.location.href = "/study-plan/login/";
      return;
    }

    async function fetchData() {
      try {
        const [testRes, resultRes] = await Promise.all([
          fetch(`${API_BASE}/api/tests/${testId}?populate=questions`),
          fetch(`${API_BASE}/api/test-results/${resultId}?populate=test&populate=questions`),
        ]);
        if (!testRes.ok || !resultRes.ok) throw new Error("データの取得に失敗しました");
        const testData = await testRes.json().then((d) => d.data);
        const resultData = await resultRes.json().then((d) => d.data);
        setTest(testData);
        setResult(resultData);
        setFeedback(resultData.feedback || "");

        // Pre-fill scores for already graded
        if (resultData.status === "graded" && resultData.answers) {
          const preScores: Record<number, number> = {};
          resultData.answers.forEach((a: Record<string, unknown>) => {
            preScores[a.questionId as number] = a.score as number;
          });
          setScores(preScores);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [testId, resultId]);

  function handleScoreChange(questionId: number, value: number) {
    setScores((prev) => ({ ...prev, [questionId]: value }));
  }

  async function handleSave() {
    if (!result?.documentId || !test) return;
    setSaving(true);
    try {
      const totalScore = Object.values(scores).reduce((sum, s) => sum + s, 0);
      const answersPayload = (result.answers ?? []).map((a: Record<string, unknown>) => ({
        ...a,
        score: scores[a.questionId as number] ?? 0,
      }));

      const res = await authFetch(`/test-results/${result.documentId}`, {
        method: "PUT",
        body: JSON.stringify({
          data: {
            score: totalScore,
            answers: answersPayload,
            feedback: feedback || null,
            status: "graded",
            gradedAt: new Date().toISOString(),
          },
        }),
      });
      if (!res.ok) throw new Error("保存に失敗しました");
      alert("採点を保存しました");
      if (typeof window !== "undefined") {
        window.location.href = `/study-plan/tests/${testId}/results/`;
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error || !test || !result) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">{error || "データが見つかりません"}</h2>
        <a href={`/study-plan/tests/${testId}/results/`} className="mt-4 inline-block text-sm text-blue-600 hover:underline">← 結果一覧に戻る</a>
      </div>
    );
  }

  const questions = test.questions ?? [];
  const answers = result.answers ?? [];
  const totalScore = Object.values(scores).reduce((sum, s) => sum + s, 0);

  return (
    <div>
      <a href={`/study-plan/tests/${testId}/results/`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">← 結果一覧に戻る</a>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800">採点: {test.title}</h2>
        <p className="mt-1 text-sm text-slate-500">
          生徒: {result.student ? `${result.student.lastName} ${result.student.firstName}` : "—"}
        </p>
        <div className="mt-3 flex items-center gap-4">
          <span className="text-2xl font-bold text-blue-600">{totalScore} / {test.maxScore ?? "?"} 点</span>
        </div>
      </div>

      {/* Questions */}
      <div className="mt-6 space-y-4">
        {questions.map((q, index) => {
          const userAnswer = answers.find((a: Record<string, unknown>) => a.questionId === q.id);
          const answerText = (userAnswer?.answer as string) || "無回答";
          const isCorrect = q.questionType === "multiple_choice" && q.choices
            ? q.choices.find(c => c.text === answerText)?.isCorrect ?? false
            : answerText === q.correctAnswer;

          return (
            <div key={q.id} className={`rounded-lg border p-4 shadow-sm ${isCorrect ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-500">問{index + 1}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">配点: {q.score ?? 1}点</span>
                    {isCorrect && <span className="text-green-600">✅</span>}
                  </div>
                  <p className="mt-1 font-medium text-slate-800">{q.questionText}</p>
                  <div className="mt-2 space-y-1 text-sm">
                    <p><span className="font-medium text-slate-600">回答:</span> <span className={isCorrect ? "text-green-700" : "text-red-700"}>{answerText}</span></p>
                    {!isCorrect && q.correctAnswer && <p><span className="font-medium text-slate-600">正解:</span> <span className="text-green-700">{q.correctAnswer}</span></p>}
                    {q.explanation && <p className="text-slate-600">💡 {q.explanation}</p>}
                  </div>
                </div>
                <div className="ml-4">
                  <label className="block text-xs font-medium text-slate-600">得点</label>
                  <input
                    type="number"
                    value={scores[q.id] ?? 0}
                    onChange={(e) => handleScoreChange(q.id, parseInt(e.target.value) || 0)}
                    min={0}
                    max={q.score ?? 1}
                    className="mt-1 w-20 rounded-md border border-slate-300 px-2 py-1 text-center text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Feedback */}
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800">フィードバック</h3>
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          rows={4}
          className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          placeholder="生徒へのフィードバックを入力..."
        />
      </div>

      {/* Save */}
      <div className="mt-6 flex justify-end gap-3">
        <a
          href={`/study-plan/tests/${testId}/results/`}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          キャンセル
        </a>
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
        >
          {saving ? "保存中..." : "採点を保存"}
        </button>
      </div>
    </div>
  );
}
