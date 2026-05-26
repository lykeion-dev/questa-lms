"use client";

import { useEffect, useState, useCallback } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface TestChoice {
  id: number;
  text: string;
  isCorrect: boolean;
}

interface TestQuestion {
  id: number;
  questionText: string;
  questionType: "multiple_choice" | "multi_choice" | "short_answer" | "essay" | "reorder" | "image_upload";
  choices?: TestChoice[];
  correctAnswer?: string | null;
  score?: number | null;
  explanation?: string | null;
}

interface Test {
  id: number;
  documentId: string;
  title: string;
  subject: string;
  testType: "online" | "paper";
  description?: string | null;
  timeLimitMinutes?: number | null;
  maxScore?: number | null;
  questions?: TestQuestion[];
  status: "draft" | "published" | "completed";
}

export default function TestTakeClient({ id }: { id: string }) {
  const [test, setTest] = useState<Test | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Load saved answers from localStorage
  const loadSavedAnswers = useCallback((testDocId: string) => {
    try {
      const saved = localStorage.getItem(`test_answers_${testDocId}`);
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return {};
  }, []);

  // Save answers to localStorage
  const saveAnswers = useCallback((testDocId: string, ans: Record<number, string>) => {
    try {
      localStorage.setItem(`test_answers_${testDocId}`, JSON.stringify(ans));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const user = getAuthUser();
    if (!user || user.role_type !== "student") {
      if (typeof window !== "undefined") {
        window.location.href = "/study-plan/login/";
      }
      return;
    }

    async function fetchTest() {
      try {
        const res = await fetch(`${API_BASE}/api/tests/${id}?populate=questions`);
        if (!res.ok) throw new Error("テストの取得に失敗しました");
        const json = await res.json();
        const testData = json.data;

        if (testData.status !== "published") {
          throw new Error("このテストは現在受験できません");
        }
        if (testData.testType !== "online") {
          throw new Error("このテストは紙テストです");
        }

        setTest(testData);

        // Load saved answers
        const saved = loadSavedAnswers(testData.documentId);
        setAnswers(saved);

        // Set timer
        if (testData.timeLimitMinutes) {
          const savedTime = localStorage.getItem(`test_timer_${testData.documentId}`);
          if (savedTime) {
            const remaining = parseInt(savedTime) - Math.floor((Date.now() - parseInt(localStorage.getItem(`test_timer_start_${testData.documentId}`) || "0")) / 1000);
            if (remaining > 0) {
              setTimeLeft(remaining);
            } else {
              setTimeLeft(0);
            }
          } else {
            const totalSeconds = testData.timeLimitMinutes * 60;
            setTimeLeft(totalSeconds);
            localStorage.setItem(`test_timer_${testData.documentId}`, totalSeconds.toString());
            localStorage.setItem(`test_timer_start_${testData.documentId}`, Date.now().toString());
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    }
    fetchTest();
  }, [id, loadSavedAnswers]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || submitted) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          // Auto-submit
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, submitted]);

  const handleAutoSubmit = async () => {
    if (!test) return;
    setSubmitting(true);
    try {
      const answersPayload = Object.entries(answers).map(([qId, answer]) => ({
        questionId: parseInt(qId),
        answer,
      }));

      const res = await authFetch("/test-results", {
        method: "POST",
        body: JSON.stringify({
          data: {
            test: test.documentId,
            answers: answersPayload,
            status: "submitted",
            submittedAt: new Date().toISOString(),
          },
        }),
      });
      if (!res.ok) throw new Error("提出に失敗しました");
      setSubmitted(true);
      // Clear saved answers
      localStorage.removeItem(`test_answers_${test.documentId}`);
      localStorage.removeItem(`test_timer_${test.documentId}`);
      localStorage.removeItem(`test_timer_start_${test.documentId}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "提出に失敗しました");
    } finally {
      setSubmitting(false);
    }
  };

  function handleAnswer(questionId: number, value: string) {
    const updated = { ...answers, [questionId]: value };
    setAnswers(updated);
    if (test) saveAnswers(test.documentId, updated);
  }

  async function handleSubmit() {
    if (!test) return;
    if (!confirm("テストを提出しますか？提出後の変更はできません。")) return;
    setSubmitting(true);
    try {
      const answersPayload = Object.entries(answers).map(([qId, answer]) => ({
        questionId: parseInt(qId),
        answer,
      }));

      const res = await authFetch("/test-results", {
        method: "POST",
        body: JSON.stringify({
          data: {
            test: test.documentId,
            answers: answersPayload,
            status: "submitted",
            submittedAt: new Date().toISOString(),
          },
        }),
      });
      if (!res.ok) throw new Error("提出に失敗しました");
      setSubmitted(true);
      localStorage.removeItem(`test_answers_${test.documentId}`);
      localStorage.removeItem(`test_timer_${test.documentId}`);
      localStorage.removeItem(`test_timer_start_${test.documentId}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "提出に失敗しました");
    } finally {
      setSubmitting(false);
    }
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">{error}</h2>
        <a href="/study-plan/tests/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
          ← テスト一覧に戻る
        </a>
      </div>
    );
  }

  if (!test) return null;

  if (submitted) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-8 text-center">
        <h2 className="text-2xl font-bold text-green-800">✅ 提出完了</h2>
        <p className="mt-2 text-slate-600">テストが正常に提出されました。採点結果は後日確認できます。</p>
        <a href="/study-plan/tests/" className="mt-4 inline-block rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
          テスト一覧に戻る
        </a>
      </div>
    );
  }

  const questions = test.questions ?? [];
  const answeredCount = Object.keys(answers).filter((k) => answers[parseInt(k)]?.trim()).length;

  return (
    <div>
      {/* Header */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">{test.title}</h2>
            <p className="mt-1 text-sm text-slate-500">📚 {test.subject} {test.maxScore ? `| 💯 満点: ${test.maxScore}点` : ""}</p>
          </div>
          {timeLeft !== null && (
            <div className={`rounded-lg px-4 py-2 text-lg font-bold ${timeLeft <= 60 ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>
              ⏱️ {formatTime(timeLeft)}
            </div>
          )}
        </div>
        {test.description && <p className="mt-3 text-sm text-slate-600">{test.description}</p>}
        <div className="mt-3 flex items-center gap-4 text-sm text-slate-500">
          <span>📝 {questions.length}問中 {answeredCount}問回答済み</span>
        </div>
      </div>

      {/* Questions */}
      <div className="mt-6 space-y-6">
        {questions.map((q, index) => (
          <div key={q.id} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                {index + 1}
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-slate-800">{q.questionText}</p>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                    {q.score ?? 1}点
                  </span>
                </div>

                {/* Multiple choice / Multi choice */}
                {(q.questionType === "multiple_choice" || q.questionType === "multi_choice") && q.choices && (
                  <div className="mt-3 space-y-2">
                    {q.choices.map((c) => (
                      <label key={c.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50 has-[:checked]:border-blue-300 has-[:checked]:bg-blue-50">
                        <input
                          type={q.questionType === "multiple_choice" ? "radio" : "checkbox"}
                          name={`q-${q.id}`}
                          value={c.text}
                          checked={q.questionType === "multiple_choice" ? answers[q.id] === c.text : (answers[q.id] || "").split("||").includes(c.text)}
                          onChange={() => {
                            if (q.questionType === "multiple_choice") {
                              handleAnswer(q.id, c.text);
                            } else {
                              const selected = (answers[q.id] || "").split("||").filter(Boolean);
                              const idx = selected.indexOf(c.text);
                              if (idx >= 0) selected.splice(idx, 1);
                              else selected.push(c.text);
                              handleAnswer(q.id, selected.join("||"));
                            }
                          }}
                          className="h-4 w-4 text-blue-600"
                        />
                        <span className="text-sm text-slate-700">{c.text}</span>
                      </label>
                    ))}
                  </div>
                )}

                {/* Reorder */}
                {q.questionType === "reorder" && q.choices && (
                  <div className="mt-3 space-y-2">
                    {(answers[q.id] ? (answers[q.id] as string).split("||") : q.choices.map(c => c.text)).map((item, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{oi + 1}</span>
                        <span className="text-sm text-slate-700">{item}</span>
                        {oi > 0 && <button onClick={() => {
                          const items = (answers[q.id] ? (answers[q.id] as string).split("||") : q.choices!.map(c => c.text));
                          [items[oi - 1], items[oi]] = [items[oi], items[oi - 1]];
                          handleAnswer(q.id, items.join("||"));
                        }} className="text-xs text-blue-600">↑</button>}
                        {oi < ((answers[q.id] ? (answers[q.id] as string).split("||") : q.choices!.map(c => c.text)).length - 1) && <button onClick={() => {
                          const items = (answers[q.id] ? (answers[q.id] as string).split("||") : q.choices!.map(c => c.text));
                          [items[oi], items[oi + 1]] = [items[oi + 1], items[oi]];
                          handleAnswer(q.id, items.join("||"));
                        }} className="text-xs text-blue-600">↓</button>}
                      </div>
                    ))}
                    {!answers[q.id] && q.choices.map(c => c.text).join("||") !== (answers[q.id] || "") && (
                      <button onClick={() => handleAnswer(q.id, q.choices!.map(c => c.text).join("||"))} className="text-xs text-blue-600 hover:underline">順序を初期化</button>
                    )}
                  </div>
                )}

                {/* Image upload */}
                {q.questionType === "image_upload" && (
                  <div className="mt-3">
                    {answers[q.id] && answers[q.id].startsWith("http") && (
                      <img src={answers[q.id]} alt="uploaded" className="mb-2 max-h-48 rounded border" />
                    )}
                    <input type="file" accept="image/*,.pdf" onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const formData = new FormData();
                      formData.append("files", file);
                      const res = await authFetch("/upload", { method: "POST", body: formData as unknown as BodyInit });
                      if (res.ok) {
                        const data = await res.json();
                        handleAnswer(q.id, data[0].url);
                      }
                    }} className="text-sm" />
                  </div>
                )}

                {/* Short answer / Essay */}
                {(q.questionType === "short_answer" || q.questionType === "essay") && (
                  <textarea
                    value={answers[q.id] || ""}
                    onChange={(e) => handleAnswer(q.id, e.target.value)}
                    rows={q.questionType === "essay" ? 6 : 2}
                    className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder={q.questionType === "essay" ? "答案を入力..." : "解答を入力..."}
                  />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Submit */}
      <div className="mt-8 flex justify-end gap-3">
        <a
          href="/study-plan/tests/"
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          一時保存して戻る
        </a>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
        >
          {submitting ? "提出中..." : "提出する"}
        </button>
      </div>
    </div>
  );
}
