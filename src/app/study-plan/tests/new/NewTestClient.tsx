"use client";

import { useEffect, useState } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";
import type { StrapiMeta } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface TutorProfile {
  id: number;
  documentId: string;
  name: string;
}

interface QuestionChoice {
  id: number; // local temp id
  text: string;
  isCorrect: boolean;
}

interface TestQuestion {
  id: number; // local temp id
  questionText: string;
  questionType: "multiple_choice" | "multi_choice" | "short_answer" | "essay" | "reorder" | "image_upload";
  choices: QuestionChoice[];
  correctAnswer: string;
  score: number;
  explanation: string;
}

let nextTempId = 1000;
function tempId() { return nextTempId++; }

export default function NewTestClient() {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [testType, setTestType] = useState<"online" | "paper">("online");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number | "">("");
  const [maxScore, setMaxScore] = useState<number | "">("");
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getAuthUser();
    if (!user || (user.role_type !== "tutor" && user.role_type !== "admin")) {
      if (typeof window !== "undefined") {
        window.location.href = "/study-plan/login/";
      }
      return;
    }
  }, []);

  function addQuestion() {
    setQuestions([{
      id: tempId(),
      questionText: "",
      questionType: "multiple_choice",
      choices: [
        { id: tempId(), text: "", isCorrect: false },
        { id: tempId(), text: "", isCorrect: false },
        { id: tempId(), text: "", isCorrect: false },
        { id: tempId(), text: "", isCorrect: false },
      ],
      correctAnswer: "",
      score: 1,
      explanation: "",
    }, ...questions]);
  }

  function removeQuestion(index: number) {
    setQuestions(questions.filter((_, i) => i !== index));
  }

  function updateQuestion(index: number, field: keyof TestQuestion, value: unknown) {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    // Reset choices if switching away from choice types
    if (field === "questionType" && !['multiple_choice', 'multi_choice'].includes(value as string)) {
      updated[index].choices = [];
    }
    setQuestions(updated);
  }

  function updateChoice(qIndex: number, cIndex: number, field: keyof QuestionChoice, value: unknown) {
    const updated = [...questions];
    const choices = [...updated[qIndex].choices];
    choices[cIndex] = { ...choices[cIndex], [field]: value };
    // If marking as correct, unmark others
    if (field === "isCorrect" && value === true) {
      choices.forEach((c, i) => { if (i !== cIndex) c.isCorrect = false; });
    }
    updated[qIndex] = { ...updated[qIndex], choices };
    setQuestions(updated);
  }

  function addChoice(qIndex: number) {
    const updated = [...questions];
    updated[qIndex] = {
      ...updated[qIndex],
      choices: [...updated[qIndex].choices, { id: tempId(), text: "", isCorrect: false }],
    };
    setQuestions(updated);
  }

  function removeChoice(qIndex: number, cIndex: number) {
    const updated = [...questions];
    updated[qIndex] = {
      ...updated[qIndex],
      choices: updated[qIndex].choices.filter((_, i) => i !== cIndex),
    };
    setQuestions(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!title.trim()) { setError("タイトルを入力してください"); setLoading(false); return; }
    if (!subject.trim()) { setError("科目を入力してください"); setLoading(false); return; }
    if (!date) { setError("実施日を入力してください"); setLoading(false); return; }

    try {
      // Calculate maxScore from questions if not set
      const calculatedMaxScore = questions.reduce((sum, q) => sum + (q.score || 0), 0);
      const finalMaxScore = maxScore !== "" ? maxScore : calculatedMaxScore;

      // Build questions payload
      const questionsPayload = questions
        .filter((q) => q.questionText.trim())
        .map((q) => ({
          questionText: q.questionText,
          questionType: q.questionType,
          choices: q.choices.filter((c) => c.text.trim()).map((c) => ({
            text: c.text,
            isCorrect: c.isCorrect,
          })),
          correctAnswer: q.correctAnswer || null,
          score: q.score || 1,
          explanation: q.explanation || null,
        }));

      const data: Record<string, unknown> = {
        title,
        subject,
        testType,
        date,
        status: "draft",
        maxScore: finalMaxScore,
      };
      if (description) data.description = description;
      if (startTime) data.startTime = startTime;
      if (endTime) data.endTime = endTime;
      if (timeLimitMinutes !== "") data.timeLimitMinutes = timeLimitMinutes;
      if (questionsPayload.length > 0) data.questions = questionsPayload;

      const res = await authFetch("/tests", {
        method: "POST",
        body: JSON.stringify({ data }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error?.message || "作成に失敗しました");
      }

      if (typeof window !== "undefined") {
        window.location.href = "/study-plan/tests/";
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "作成に失敗しました");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <a href="/study-plan/tests/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        ← テスト一覧に戻る
      </a>

      <h2 className="mt-4 text-2xl font-bold text-slate-800">テスト 新規作成</h2>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Basic info */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">基本情報</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">タイトル *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="例: 第1回 数学実力テスト" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">科目 *</label>
              <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="数学" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">テスト形式 *</label>
              <select value={testType} onChange={(e) => setTestType(e.target.value as "online" | "paper")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="online">💻 オンライン</option>
                <option value="paper">📄 紙</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">実施日 *</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">開始時刻</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">終了時刻</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">制限時間（分）</label>
              <input type="number" value={timeLimitMinutes} onChange={(e) => setTimeLimitMinutes(e.target.value ? parseInt(e.target.value) : "")} min={1}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="60" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">満点</label>
              <input type="number" value={maxScore} onChange={(e) => setMaxScore(e.target.value ? parseInt(e.target.value) : "")} min={1}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="未設定なら自動計算" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700">説明</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="テストの範囲や注意事項など" />
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800">問題 ({questions.length}問)</h3>
            <button type="button" onClick={addQuestion}
              className="rounded-md bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-100">
              ＋ 問題追加
            </button>
          </div>

          <div className="mt-4 space-y-6">
            {questions.map((q, qIndex) => (
              <div key={q.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700">問題 {qIndex + 1}</span>
                  <button type="button" onClick={() => removeQuestion(qIndex)}
                    className="text-sm text-red-500 hover:text-red-700">削除</button>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600">問題文 *</label>
                    <textarea value={q.questionText} onChange={(e) => updateQuestion(qIndex, "questionText", e.target.value)}
                      rows={2} required
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="問題を入力..." />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">問題タイプ</label>
                    <select value={q.questionType} onChange={(e) => updateQuestion(qIndex, "questionType", e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="multiple_choice">択一（単一選択）</option>
                      <option value="multi_choice">複数選択</option>
                      <option value="short_answer">短答式</option>
                      <option value="essay">記述式</option>
                      <option value="reorder">並べ替え</option>
                      <option value="image_upload">画像提出</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">配点</label>
                    <input type="number" value={q.score} onChange={(e) => updateQuestion(qIndex, "score", parseInt(e.target.value) || 1)}
                      min={1}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>

                  {/* Choices for multiple choice */}
                  {(q.questionType === "multiple_choice" || q.questionType === "multi_choice") && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600">選択肢（正解にチェック）</label>
                      <div className="mt-2 space-y-2">
                        {q.choices.map((c, cIndex) => (
                          <div key={c.id} className="flex items-center gap-2">
                            <input type="radio" name={`correct-${qIndex}`} checked={c.isCorrect}
                              onChange={() => updateChoice(qIndex, cIndex, "isCorrect", true)}
                              className="h-4 w-4 text-blue-600" />
                            <input type="text" value={c.text} onChange={(e) => updateChoice(qIndex, cIndex, "text", e.target.value)}
                              className="flex-1 rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                              placeholder={`選択肢 ${cIndex + 1}`} />
                            {q.choices.length > 2 && (
                              <button type="button" onClick={() => removeChoice(qIndex, cIndex)}
                                className="text-xs text-red-400 hover:text-red-600">×</button>
                            )}
                          </div>
                        ))}
                        <button type="button" onClick={() => addChoice(qIndex)}
                          className="text-xs text-blue-600 hover:text-blue-800">＋ 選択肢追加</button>
                      </div>
                    </div>
                  )}

                  {/* Correct answer for short answer / essay */}
                  {q.questionType !== "multiple_choice" && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600">正解・解答例</label>
                      <textarea value={q.correctAnswer} onChange={(e) => updateQuestion(qIndex, "correctAnswer", e.target.value)}
                        rows={2}
                        className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder="正解または解答例を入力..." />
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600">解説</label>
                    <textarea value={q.explanation} onChange={(e) => updateQuestion(qIndex, "explanation", e.target.value)}
                      rows={2}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="解説を入力..." />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3">
          <a href="/study-plan/tests/"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
            キャンセル
          </a>
          <button type="submit" disabled={loading}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400">
            {loading ? "作成中..." : "作成する"}
          </button>
        </div>
      </form>
    </div>
  );
}
