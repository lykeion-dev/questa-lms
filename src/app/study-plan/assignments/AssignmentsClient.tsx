"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";
import type { Assignment, StrapiMeta } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

type AssignmentWithMeta = Assignment & StrapiMeta;

const statusLabels: Record<string, string> = {
  assigned: "未提出",
  submitted: "提出済",
  reviewed: "添削済",
  completed: "完了",
};

const statusColors: Record<string, string> = {
  assigned: "bg-amber-100 text-amber-700",
  submitted: "bg-blue-100 text-blue-700",
  reviewed: "bg-purple-100 text-purple-700",
  completed: "bg-green-100 text-green-700",
};

export default function AssignmentsClient() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [assignments, setAssignments] = useState<AssignmentWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const u = getAuthUser();
    setUser(u);
  }, []);

  useEffect(() => {
    if (!user) return;
    async function fetchAssignments() {
      try {
        const params = new URLSearchParams();
        params.set("populate[student][populate]", "*");
        params.set("populate[tutor][populate]", "*");
        params.set("sort", "dueDate:asc");
        
        // Students only see their own assignments
        if (user!.role_type === "student") {
          params.set("filters[student][user][id][$eq]", String(user!.id));
        }

        const headers: Record<string, string> = {};
        if (user!.jwt) headers["Authorization"] = `Bearer ${user!.jwt}`;
        const res = await fetch(`${API_BASE}/api/assignments?${params.toString()}`, { headers });
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        setAssignments(data.data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchAssignments();
  }, [user]);

  function filteredAssignments() {
    if (!user) return assignments;
    // Server-side filtering handles student role now
    return assignments;
  }

  if (loading) return <p className="py-8 text-center text-slate-500">読み込み中...</p>;

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">データの取得に失敗しました</h2>
        <p className="mt-2 text-sm text-red-600">サーバーが起動していることを確認してください。</p>
      </div>
    );
  }

  const visibleAssignments = filteredAssignments();

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">課題一覧</h2>
          <p className="mt-1 text-slate-500">全 {visibleAssignments.length} 件の課題</p>
        </div>
        {(user?.role_type === "tutor" || user?.role_type === "admin") && (
          <a
            href="/study-plan/assignments/new/"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            ＋ 新規課題
          </a>
        )}
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {visibleAssignments.length === 0 ? (
          <p className="p-8 text-center text-slate-500">課題はまだありません</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-4 py-3 font-medium text-slate-600">タイトル</th>
                  <th className="px-4 py-3 font-medium text-slate-600">科目</th>
                  <th className="hidden px-4 py-3 font-medium text-slate-600 md:table-cell">対象生徒</th>
                  <th className="hidden px-4 py-3 font-medium text-slate-600 sm:table-cell">期限</th>
                  <th className="px-4 py-3 font-medium text-slate-600">状況</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleAssignments.map((a) => (
                  <tr key={a.documentId} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <a
                        href={`/study-plan/assignments/detail/?documentId=${a.documentId}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {a.title}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{a.subject ?? "—"}</td>
                    <td className="hidden px-4 py-3 text-slate-600 md:table-cell">
                      {a.student ? `${a.student.firstName} ${a.student.lastName}` : "—"}
                    </td>
                    <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">
                      {a.dueDate ? (
                        <span className={new Date(a.dueDate) < new Date() && a.status === "assigned" ? "text-red-600 font-medium" : ""}>
                          {a.dueDate}
                          {new Date(a.dueDate) < new Date() && a.status === "assigned" && " ⚠️"}
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          statusColors[a.status] ?? "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {statusLabels[a.status] ?? a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
