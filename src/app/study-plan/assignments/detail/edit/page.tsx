"use client";

import { useEffect, useState } from "react";
import { getAuthUser } from "@/lib/study-plan-auth";
import type { Assignment, StrapiMeta } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

type AssignmentWithMeta = Assignment & StrapiMeta;

export default function EditAssignmentPage() {
  const [documentId, setDocumentId] = useState<string | null>(null);

  useEffect(() => {
    setDocumentId(new URLSearchParams(window.location.search).get("documentId"));
  }, []);

  if (documentId === null) return <p className="py-8 text-center text-slate-500">読み込み中...</p>;

  if (!documentId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">課題IDが指定されていません</h2>
        <p className="mt-2 text-sm text-red-600">URLに ?documentId= パラメータを指定してください。</p>
      </div>
    );
  }

  return <EditAssignmentClient documentId={documentId} />;
}

function EditAssignmentClient({ documentId }: { documentId: string }) {
  const [assignment, setAssignment] = useState<AssignmentWithMeta | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [maxScore, setMaxScore] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function fetchAssignment() {
      try {
        const res = await fetch(`${API_BASE}/api/assignments/${documentId}`);
        if (!res.ok) throw new Error("Not found");
        const json = await res.json();
        const a = json.data;
        setAssignment(a);
        setTitle(a.title);
        setDescription(a.description ?? "");
        setSubject(a.subject ?? "");
        setDueDate(a.dueDate ?? "");
        setMaxScore(a.maxScore != null ? String(a.maxScore) : "");
      } catch {
        setError("課題が見つかりません");
      } finally {
        setLoading(false);
      }
    }
    fetchAssignment();
  }, [documentId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const user = getAuthUser();
    if (!user) {
      setError("ログインが必要です");
      return;
    }
    setSaving(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE}/api/assignments/${documentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({
          data: {
            title,
            description: description || null,
            subject: subject || null,
            dueDate: dueDate || null,
            maxScore: maxScore ? parseInt(maxScore, 10) : null,
          },
        }),
      });
      if (!res.ok) throw new Error("更新に失敗しました");
      const json = await res.json();
      setAssignment(json.data);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="py-8 text-center text-slate-500">読み込み中...</p>;

  if (error && !assignment) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">{error}</h2>
      </div>
    );
  }

  return (
    <div>
      <a
        href={`/study-plan/assignments/detail/?documentId=${documentId}`}
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        ← 課題詳細に戻る
      </a>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-800">課題を編集</h2>

        {success && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            課題を更新しました。
          </div>
        )}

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
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">満点</label>
              <input
                type="number"
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
            <label className="block text-sm font-medium text-slate-700">課題内容</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
            >
              {saving ? "保存中..." : "更新を保存"}
            </button>
            <a
              href={`/study-plan/assignments/detail/?documentId=${documentId}`}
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
