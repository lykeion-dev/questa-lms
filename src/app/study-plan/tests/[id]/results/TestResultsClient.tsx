"use client";

import { useEffect, useState } from "react";
import { getAuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Student {
  id: number;
  firstName: string;
  lastName: string;
}

interface TestResult {
  id: number;
  documentId: string;
  score?: number | null;
  status: "not_started" | "in_progress" | "submitted" | "graded";
  submittedAt?: string | null;
  gradedAt?: string | null;
  feedback?: string | null;
  student?: (Student & { id: number }) | null;
}

interface Test {
  id: number;
  title: string;
  subject: string;
  testType: string;
  maxScore?: number | null;
}

export default function TestResultsClient({ id }: { id: string }) {
  const [test, setTest] = useState<Test | null>(null);
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const user = getAuthUser();
    setRole(user?.role_type ?? null);
  }, []);

  useEffect(() => {
    async function fetchData() {
      try {
        const [testRes, resultsRes] = await Promise.all([
          fetch(`${API_BASE}/api/tests/${id}`),
          fetch(`${API_BASE}/api/test-results?filters[test][documentId][$eq]=${id}&populate=student&sort[0]=submittedAt:desc`),
        ]);
        if (!testRes.ok) throw new Error("テストの取得に失敗しました");
        setTest(await testRes.json().then((d) => d.data));

        if (resultsRes.ok) {
          const data = await resultsRes.json();
          setResults(data.data);
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error || !test) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">テストが見つかりません</h2>
        <a href="/study-plan/tests/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">← テスト一覧に戻る</a>
      </div>
    );
  }

  const gradedCount = results.filter((r) => r.status === "graded").length;
  const submittedCount = results.filter((r) => r.status === "submitted").length;
  const avgScore = results.filter((r) => r.score !== null).length > 0
    ? Math.round(results.filter((r) => r.score !== null).reduce((sum, r) => sum + (r.score ?? 0), 0) / results.filter((r) => r.score !== null).length)
    : null;

  return (
    <div>
      <a href="/study-plan/tests/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">← テスト一覧に戻る</a>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800">{test.title} — 受験結果</h2>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
          <span>📚 {test.subject}</span>
          <span>📝 {test.testType === "online" ? "💻 オンライン" : "📄 紙"}</span>
          {test.maxScore && <span>💯 満点: {test.maxScore}点</span>}
        </div>

        {/* Stats */}
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <StatCard label="受験者数" value={results.length} />
          <StatCard label="提出済" value={submittedCount} />
          <StatCard label="採点済" value={gradedCount} />
          <StatCard label="平均点" value={avgScore !== null ? `${avgScore}点` : "—"} />
        </div>
      </div>

      {/* Results table */}
      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="px-4 py-3 font-medium text-slate-600">生徒</th>
              <th className="px-4 py-3 font-medium text-slate-600">状態</th>
              <th className="px-4 py-3 font-medium text-slate-600">得点</th>
              <th className="px-4 py-3 font-medium text-slate-600">提出日時</th>
              <th className="px-4 py-3 font-medium text-slate-600">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {results.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">まだ受験者がいません</td></tr>
            ) : (
              results.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    {r.student ? `${r.student.lastName} ${r.student.firstName}` : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3">
                    {r.score !== null && r.score !== undefined ? (
                      <span className="font-semibold">{r.score} / {test.maxScore ?? "?"}</span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {r.submittedAt ? new Date(r.submittedAt).toLocaleString("ja-JP") : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {r.status === "submitted" && (
                      <a
                        href={`/study-plan/tests/${id}/results/${r.id}/`}
                        className="rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        採点
                      </a>
                    )}
                    {r.status === "graded" && (
                      <a
                        href={`/study-plan/tests/${id}/results/${r.id}/`}
                        className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
                      >
                        確認
                      </a>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-800">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = {
    not_started: "未受験",
    in_progress: "受験中",
    submitted: "提出済",
    graded: "採点済",
  };
  const colors: Record<string, string> = {
    not_started: "bg-slate-100 text-slate-700",
    in_progress: "bg-amber-100 text-amber-700",
    submitted: "bg-blue-100 text-blue-700",
    graded: "bg-green-100 text-green-700",
  };
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] ?? "bg-slate-100 text-slate-700"}`}>{labels[status] ?? status}</span>;
}
