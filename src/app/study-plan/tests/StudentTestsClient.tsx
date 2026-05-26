"use client";

import { useEffect, useState } from "react";
import { getAuthUser } from "@/lib/study-plan-auth";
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
  timeLimitMinutes?: number | null;
  maxScore?: number | null;
  status: "draft" | "published" | "completed";
  tutor?: (TutorProfile & StrapiMeta) | null;
}

interface TestResult {
  testDocumentId: string;
  score?: number | null;
  status: "not_started" | "in_progress" | "submitted" | "graded";
}

const statusLabels: Record<string, string> = {
  draft: "下書き",
  published: "受験可能",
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

const resultStatusLabels: Record<string, string> = {
  not_started: "未受験",
  in_progress: "受験中",
  submitted: "提出済",
  graded: "採点済",
};

export default function StudentTestsClient() {
  const [tests, setTests] = useState<Test[]>([]);
  const [results, setResults] = useState<Record<string, TestResult>>({});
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
        const [testsRes, resultsRes] = await Promise.all([
          fetch(`${API_BASE}/api/tests?populate=tutor&filters[status][$ne]=draft&sort[0]=date:desc`),
          fetch(`${API_BASE}/api/test-results?populate=test&sort[0]=submittedAt:desc`),
        ]);
        if (!testsRes.ok) throw new Error("API error");
        const testsData = await testsRes.json();
        setTests(testsData.data);

        if (resultsRes.ok) {
          const resultsData = await resultsRes.json();
          const resultMap: Record<string, TestResult> = {};
          resultsData.data.forEach((r: Record<string, unknown>) => {
            const testDocId = (r.test as Record<string, unknown> | null)?.documentId as string | undefined;
            if (testDocId) {
              resultMap[testDocId] = {
                testDocumentId: testDocId,
                score: r.score as number | null,
                status: (r.status as TestResult["status"]) || "not_started",
              };
            }
          });
          setResults(resultMap);
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const isStudent = role === "student";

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
      <h2 className="text-2xl font-bold text-slate-800">テスト一覧</h2>
      <p className="mt-1 text-slate-500">全 {tests.length} 件のテスト</p>

      <div className="mt-6 space-y-3">
        {tests.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">テストはまだありません</p>
        ) : (
          tests.map((test) => {
            const result = results[test.documentId];
            return (
              <div key={test.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1">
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
                      {test.timeLimitMinutes && <span>⏱️ {test.timeLimitMinutes}分</span>}
                      {test.tutor && <span>👨‍🏫 {test.tutor.name}</span>}
                    </div>
                    {result && (
                      <div className="mt-2 flex items-center gap-2 text-sm">
                        <span className={`rounded-full px-2 py-0.5 font-medium ${
                          result.status === "graded" ? "bg-green-100 text-green-700" :
                          result.status === "submitted" ? "bg-blue-100 text-blue-700" :
                          result.status === "in_progress" ? "bg-amber-100 text-amber-700" :
                          "bg-slate-100 text-slate-700"
                        }`}>
                          {resultStatusLabels[result.status]}
                        </span>
                        {result.score !== null && result.score !== undefined && (
                          <span className="font-semibold text-slate-700">
                            {result.score} / {test.maxScore ?? "?"} 点
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[test.status]}`}>
                      {statusLabels[test.status]}
                    </span>
                    {isStudent && test.status === "published" && test.testType === "online" && (
                      <a
                        href={`/study-plan/tests/${test.id}/`}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        {result?.status === "in_progress" ? "再開する" : "受験する"}
                      </a>
                    )}
                    {result?.status === "graded" && (
                      <a
                        href={`/study-plan/tests/${test.id}/result/`}
                        className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700"
                      >
                        結果を見る
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
