"use client";

import { useState, useEffect } from "react";
import { getAuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

export default function NewAssignmentClient() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [maxScore, setMaxScore] = useState("");
  const [studentId, setStudentId] = useState("");
  const [students, setStudents] = useState<{ id: number; firstName: string; lastName: string; documentId: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [createdDocId, setCreatedDocId] = useState("");

  // Fetch students on mount
  useEffect(() => {
    const user = getAuthUser();
    if (!user) return;
    fetch(`${API_BASE}/api/students?pagination[pageSize]=100&fields[0]=firstName&fields[1]=lastName`, {
      headers: { Authorization: `Bearer ${user.jwt}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.data && Array.isArray(data.data)) setStudents(data.data);
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const user = getAuthUser();
    if (!user) {
      setError("ログインが必要です");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const body: Record<string, unknown> = {
        title,
        description: description || undefined,
        subject: subject || undefined,
        dueDate: dueDate || undefined,
        maxScore: maxScore ? parseInt(maxScore, 10) : undefined,
        status: "assigned",
        student: studentId ? studentId : undefined,
      };

      const res = await fetch(`${API_BASE}/api/assignments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({ data: body }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error?.message || "作成に失敗しました");
      }
      const data = await res.json();
      setCreatedDocId(data.data.documentId);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-green-800">課題を作成しました</h2>
        <div className="mt-4 flex items-center justify-center gap-3">
          <a
            href={`/study-plan/assignments/detail/?documentId=${createdDocId}`}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            課題を確認
          </a>
          <a
            href="/study-plan/assignments/"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            一覧に戻る
          </a>
        </div>
      </div>
    );
  }

  return (
    <div>
      <a
        href="/study-plan/assignments/"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        ← 課題一覧に戻る
      </a>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-800">新規課題を作成</h2>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700">タイトル *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="例: 二次関数 課題#4"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">科目</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="例: 数学"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">満点</label>
              <input
                type="number"
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="例: 100"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">期限</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">生徒を選択</label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">-- 生徒を選択 --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.lastName} {s.firstName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">課題内容</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="課題の詳細な説明を入力..."
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
            >
              {loading ? "作成中..." : "課題を作成"}
            </button>
            <a
              href="/study-plan/assignments/"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              キャンセル
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}
