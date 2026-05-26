"use client";

import { useEffect, useState } from "react";

export default function TestEditPage() {
  const [documentId, setDocumentId] = useState<string | null>(null);

  useEffect(() => {
    setDocumentId(new URLSearchParams(window.location.search).get("documentId"));
  }, []);

  if (documentId === null) return <p className="py-8 text-center text-slate-500">読み込み中...</p>;
  if (!documentId) return <p className="py-8 text-center text-red-600">テストIDが指定されていません</p>;

  return <TestEditClient documentId={documentId} />;
}

import { getAuthUser, authFetch } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Choice { text: string; isCorrect: boolean }
interface Question {
  id: number;
  questionText: string;
  questionType: string;
  choices: Choice[];
  correctAnswer: string;
  score: number;
  explanation: string;
}

let _tid = 1000;
function tid() { return _tid++; }

function TestEditClient({ documentId }: { documentId: string }) {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number | "">("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/tests/${documentId}?populate[questions][populate]=*`);
        if (!res.ok) throw new Error("Not found");
        const d = (await res.json()).data;
        setTitle(d.title || "");
        setSubject(d.subject || "");
        setDescription(d.description || "");
        setDate(d.date || "");
        setTimeLimitMinutes(d.timeLimitMinutes ?? "");
        setQuestions((d.questions ?? []).map((q: Record<string, unknown>) => ({
          id: tid(),
          questionText: (q.questionText as string) || "",
          questionType: (q.questionType as string) || "multiple_choice",
          choices: ((q.choices as Choice[]) ?? []).map((c: Choice) => ({ text: c.text || "", isCorrect: !!c.isCorrect })),
          correctAnswer: (q.correctAnswer as string) || "",
          score: (q.score as number) || 1,
          explanation: (q.explanation as string) || "",
        })));
      } catch { setError("テストの読み込みに失敗しました"); }
      finally { setLoading(false); }
    })();
  }, [documentId]);

  function addQuestion() {
    setQuestions([...questions, {
      id: tid(), questionText: "", questionType: "multiple_choice",
      choices: [{ text: "", isCorrect: false }, { text: "", isCorrect: false }, { text: "", isCorrect: false }, { text: "", isCorrect: false }],
      correctAnswer: "", score: 1, explanation: "",
    }]);
  }

  function updateQ(i: number, field: string, value: unknown) {
    const u = [...questions];
    u[i] = { ...u[i], [field]: value };
    if (field === "questionType" && !["multiple_choice", "multi_choice"].includes(value as string)) u[i].choices = [];
    setQuestions(u);
  }

  function updateChoice(qi: number, ci: number, field: string, value: unknown) {
    const u = [...questions];
    const ch = [...u[qi].choices];
    ch[ci] = { ...ch[ci], [field]: value };
    if (field === "isCorrect" && value === true && u[qi].questionType === "multiple_choice") {
      ch.forEach((c, j) => { if (j !== ci) c.isCorrect = false; });
    }
    u[qi] = { ...u[qi], choices: ch };
    setQuestions(u);
  }

  function addChoice(qi: number) {
    const u = [...questions];
    u[qi] = { ...u[qi], choices: [...u[qi].choices, { text: "", isCorrect: false }] };
    setQuestions(u);
  }

  function removeChoice(qi: number, ci: number) {
    const u = [...questions];
    u[qi] = { ...u[qi], choices: u[qi].choices.filter((_, j) => j !== ci) };
    setQuestions(u);
  }

  async function handleSave() {
    setSaving(true); setError("");
    try {
      const qp = questions.filter(q => q.questionText.trim()).map(q => ({
        questionText: q.questionText,
        questionType: q.questionType,
        choices: q.choices.filter(c => c.text.trim()).map(c => ({ text: c.text, isCorrect: c.isCorrect })),
        correctAnswer: q.correctAnswer || null,
        score: q.score || 1,
        explanation: q.explanation || null,
      }));
      const res = await authFetch(`/tests/${documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { title, subject, description: description || null, date, timeLimitMinutes: timeLimitMinutes !== "" ? timeLimitMinutes : null, questions: qp } }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message || "保存に失敗"); }
      window.location.href = `/study-plan/tests/`;
    } catch (err) { setError(err instanceof Error ? err.message : "保存に失敗"); }
    finally { setSaving(false); }
  }

  if (loading) return <p className="py-8 text-center text-slate-500">読み込み中...</p>;

  return (
    <div>
      <a href="/study-plan/tests/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">← テスト一覧に戻る</a>
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-800">テストを編集</h2>
        {error && <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="block text-sm font-medium text-slate-700">タイトル *</label><input type="text" value={title} onChange={e => setTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
            <div><label className="block text-sm font-medium text-slate-700">科目 *</label><input type="text" value={subject} onChange={e => setSubject(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          </div>
          <div><label className="block text-sm font-medium text-slate-700">説明</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="block text-sm font-medium text-slate-700">実施日</label><input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
            <div><label className="block text-sm font-medium text-slate-700">制限時間（分）</label><input type="number" value={timeLimitMinutes} onChange={e => setTimeLimitMinutes(e.target.value ? parseInt(e.target.value) : "")} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          </div>
        </div>
      </div>

      {/* Questions */}
      <div className="mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-800">問題 ({questions.length})</h3>
          <button onClick={addQuestion} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">+ 問題を追加</button>
        </div>
        {questions.map((q, qi) => (
          <div key={q.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">問題 {qi + 1}</span>
              <button onClick={() => setQuestions(questions.filter((_, i) => i !== qi))} className="text-xs text-red-500 hover:text-red-700">削除</button>
            </div>
            <div className="mt-3 space-y-3">
              <textarea value={q.questionText} onChange={e => updateQ(qi, "questionText", e.target.value)} placeholder="問題文..." rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs text-slate-500">問題タイプ</label>
                  <select value={q.questionType} onChange={e => updateQ(qi, "questionType", e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    <option value="multiple_choice">択一</option>
                    <option value="multi_choice">複数選択</option>
                    <option value="short_answer">短答式</option>
                    <option value="essay">記述式</option>
                    <option value="reorder">並べ替え</option>
                    <option value="image_upload">画像提出</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500">配点</label>
                  <input type="number" value={q.score} onChange={e => updateQ(qi, "score", parseInt(e.target.value) || 0)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" min={0} />
                </div>
              </div>
              {(q.questionType === "multiple_choice" || q.questionType === "multi_choice") && (
                <div className="space-y-2">
                  <label className="block text-xs text-slate-500">選択肢</label>
                  {q.choices.map((c, ci) => (
                    <div key={ci} className="flex items-center gap-2">
                      <input type={q.questionType === "multiple_choice" ? "radio" : "checkbox"} checked={c.isCorrect} onChange={() => updateChoice(qi, ci, "isCorrect", !c.isCorrect)} />
                      <input type="text" value={c.text} onChange={e => updateChoice(qi, ci, "text", e.target.value)} placeholder={`選択肢 ${ci + 1}`} className="flex-1 rounded border border-slate-300 px-2 py-1 text-sm" />
                      <button onClick={() => removeChoice(qi, ci)} className="text-xs text-red-400">✕</button>
                    </div>
                  ))}
                  <button onClick={() => addChoice(qi)} className="text-xs text-blue-600 hover:underline">+ 選択肢を追加</button>
                </div>
              )}
              {q.questionType === "reorder" && (
                <div><label className="block text-xs text-slate-500">正しい順序（カンマ区切り）</label><input type="text" value={q.correctAnswer} onChange={e => updateQ(qi, "correctAnswer", e.target.value)} placeholder="A, B, C, D" className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm" /></div>
              )}
              {["short_answer", "essay"].includes(q.questionType) && (
                <div><label className="block text-xs text-slate-500">模範解答</label><input type="text" value={q.correctAnswer} onChange={e => updateQ(qi, "correctAnswer", e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm" /></div>
              )}
              {q.questionType === "image_upload" && (
                <p className="text-xs text-slate-400">生徒は画像をアップロードして提出します。講師が手動採点します。</p>
              )}
              <div><label className="block text-xs text-slate-500">解説</label><textarea value={q.explanation} onChange={e => updateQ(qi, "explanation", e.target.value)} rows={2} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm" /></div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button onClick={handleSave} disabled={saving} className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-blue-400">{saving ? "保存中..." : "保存"}</button>
        <a href={`/study-plan/tests/detail/?documentId=${documentId}`} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">キャンセル</a>
      </div>
    </div>
  );
}
