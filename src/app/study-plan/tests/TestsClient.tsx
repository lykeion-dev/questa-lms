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

interface Test {
  id: number;
  documentId: string;
  title: string;
  subject: string;
  testType: "online" | "paper";
  date: string;
  status: "draft" | "published" | "completed";
  maxScore?: number | null;
  tutor?: (TutorProfile & StrapiMeta) | null;
}

const statusLabels: Record<string, string> = {
  draft: "下書き",
  published: "公開済",
  completed: "完了",
};

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  published: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
};

const typeLabels: Record<string, string> = {
  online: "💻 オンライン",
  paper: "📄 紙",
};

export default function TestsClient() {
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    const user = getAuthUser();
    setRole(user?.role_type ?? null);
  }, []);

  useEffect(() => {
    async function fetchTests() {
      try {
        const res = await fetch(`${API_BASE}/api/tests?populate=tutor&sort[0]=date:desc`);
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        setTests(data.data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchTests();
  }, []);

  async function handleDelete(documentId: string) {
    if (!confirm("このテストを削除してもよろしいですか？")) return;
    try {
      const res = await authFetch(`/tests/${documentId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("削除に失敗しました");
      setTests((prev) => prev.filter((t) => t.documentId !== documentId));
    } catch (err) {
      alert(err instanceof Error ? err.message : "削除に失敗しました");
    }
  }

  async function handleStatusChange(documentId: string, newStatus: string) {
    try {
      const res = await authFetch(`/tests/${documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { status: newStatus } }),
      });
      if (!res.ok) throw new Error("状態更新に失敗しました");
      setTests((prev) =>
        prev.map((t) => (t.documentId === documentId ? { ...t, status: newStatus as Test["status"] } : t))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "状態更新に失敗しました");
    }
  }

  const isTutor = role === "tutor" || role === "admin";
  const filtered = filter === "all" ? tests : tests.filter((t) => t.status === filter);

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">データの取得に失敗しました</h2>
        <p className="mt-2 text-sm text-red-600">Strapiサーバーが起動していることを確認してください。</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">テスト管理</h2>
          <p className="mt-1 text-slate-500">全 {tests.length} 件のテスト</p>
        </div>
        {isTutor && (
          <a
            href="/study-plan/tests/new/"
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            ＋ 新規作成
          </a>
        )}
      </div>

      {/* Filter tabs */}
      <div className="mt-4 flex gap-2">
        {[
          { key: "all", label: "すべて" },
          { key: "draft", label: "下書き" },
          { key: "published", label: "公開済" },
          { key: "completed", label: "完了" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === tab.key ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {filtered.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">テストはまだありません</p>
        ) : (
          filtered.map((test) => (
            <div key={test.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <a href={`/study-plan/tests/${test.id}/`} className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-800">{test.title}</h3>
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                      {typeLabels[test.testType]}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span>📚 {test.subject}</span>
                    <span>📅 {test.date}</span>
                    {test.maxScore && <span>💯 満点: {test.maxScore}点</span>}
                    {test.tutor && <span>👨‍🏫 {test.tutor.name}</span>}
                  </div>
                </a>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[test.status]}`}>
                    {statusLabels[test.status]}
                  </span>
                  {isTutor && (
                    <>
                      <select
                        value={test.status}
                        onChange={(e) => handleStatusChange(test.documentId, e.target.value)}
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="draft">下書き</option>
                        <option value="published">公開済</option>
                        <option value="completed">完了</option>
                      </select>
                      <a
                        href={`/study-plan/tests/detail/edit/?documentId=${test.documentId}`}
                        className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
                      >
                        編集
                      </a>
                      <a
                        href={`/study-plan/tests/${test.id}/results/`}
                        className="rounded-md px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
                      >
                        結果
                      </a>
                      <button
                        onClick={() => handleDelete(test.documentId)}
                        className="rounded-md px-2 py-1 text-xs font-medium text-red-500 hover:bg-red-50"
                      >
                        削除
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
