"use client";

import { useEffect, useState } from "react";
import { getAuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface TestResult {
  id: number;
  score?: number | null;
  status: string;
  submittedAt?: string | null;
  gradedAt?: string | null;
  feedback?: string | null;
  test?: { id: number; title: string; subject: string; testType: string; maxScore?: number | null; date: string } | null;
}

const statusLabels: Record<string, string> = {
  not_started: "未受験",
  in_progress: "受験中",
  submitted: "提出済",
  graded: "採点済",
};

export default function ParentTestsClient() {
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchResults() {
      try {
        const res = await fetch(`${API_BASE}/api/test-results?populate[test]=*&sort[0]=submittedAt:desc`);
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        setResults(data.data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchResults();
  }, []);

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">データの取得に失敗しました</h2>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800">子供のテスト結果</h2>
      <p className="mt-1 text-slate-500">全 {results.length} 件</p>

      <div className="mt-6 space-y-3">
        {results.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">テスト結果はまだありません</p>
        ) : (
          results.map((r) => (
            <div key={r.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">{r.test?.title || "テスト"}</h3>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span>📚 {r.test?.subject}</span>
                    <span>📅 {r.test?.date}</span>
                    {r.submittedAt && <span>📝 提出: {new Date(r.submittedAt).toLocaleDateString("ja-JP")}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                    r.status === "graded" ? "bg-green-100 text-green-700" :
                    r.status === "submitted" ? "bg-blue-100 text-blue-700" :
                    "bg-slate-100 text-slate-700"
                  }`}>
                    {statusLabels[r.status] ?? r.status}
                  </span>
                  {r.score !== null && r.score !== undefined && (
                    <span className="text-lg font-bold text-slate-700">
                      {r.score} / {r.test?.maxScore ?? "?"} 点
                    </span>
                  )}
                </div>
              </div>
              {r.feedback && (
                <div className="mt-3 rounded-md bg-blue-50 p-3 text-sm text-blue-800">
                  👨‍🏫 {r.feedback}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
