"use client";

import { useEffect, useState } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Plan {
  id: number;
  documentId: string;
  title: string;
  weekStart: string;
  status: string;
  completionConfirmedAt?: string | null;
  student?: { firstName: string; lastName: string } | null;
  items?: unknown[];
}

const statusLabels: Record<string, string> = {
  draft: "下書き",
  active: "進行中",
  completed: "完了",
};

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  active: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
};

export default function PlansClient() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const user = getAuthUser();
    setRole(user?.role_type ?? null);
  }, []);

  useEffect(() => {
    async function fetchPlans() {
      try {
        const user = getAuthUser();
        const params = new URLSearchParams();
        params.set("populate", "*");
        params.set("sort[0]", "createdAt:desc");
        // Students only see their own plans
        if (role === "student" && user) {
          params.set("filters[student][user][id][$eq]", String(user.id));
        }
        const headers: Record<string, string> = {};
        if (user?.jwt) headers["Authorization"] = `Bearer ${user.jwt}`;
        const res = await fetch(`${API_BASE}/api/study-plans?${params.toString()}`, { headers });
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        setPlans(data.data);
        setTotal(data.meta.pagination.total);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchPlans();
  }, [role]);

  async function handleDelete(documentId: string) {
    if (!confirm("この学習計画を削除してもよろしいですか？")) return;
    try {
      const res = await authFetch(`/study-plans/${documentId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("削除に失敗しました");
      setPlans((prev) => prev.filter((p) => p.documentId !== documentId));
      setTotal((prev) => prev - 1);
    } catch (err) {
      alert(err instanceof Error ? err.message : "削除に失敗しました");
    }
  }

  const isTutor = role === "tutor" || role === "admin";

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
          <h2 className="text-2xl font-bold text-slate-800">学習計画一覧</h2>
          <p className="mt-1 text-slate-500">全 {total} 件の学習計画</p>
        </div>
        {isTutor && (
          <a
            href="/study-plan/plans/new/"
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            ＋ 新規作成
          </a>
        )}
      </div>

      <div className="mt-6 space-y-4">
        {plans.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">学習計画はまだありません</p>
        ) : (
          plans.map((plan) => (
            <div key={plan.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <a href={`/study-plan/plans/detail/?documentId=${plan.documentId}`} className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-800 hover:text-blue-600">{plan.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span>👨‍🎓 {plan.student ? `${plan.student.firstName} ${plan.student.lastName}` : "—"}</span>
                    <span>📅 週開始: {plan.weekStart}</span>
                    <span>📝 {plan.items?.length ?? 0} 項目</span>
                    {plan.completionConfirmedAt && (
                      <span className="text-green-600">✅ 完了確認済: {new Date(plan.completionConfirmedAt).toLocaleDateString("ja-JP")}</span>
                    )}
                  </div>
                </a>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[plan.status] ?? "bg-slate-100 text-slate-700"}`}>
                    {statusLabels[plan.status] ?? plan.status}
                  </span>
                  {isTutor && (
                    <>
                      <a
                        href={`/study-plan/plans/detail/edit/?documentId=${plan.documentId}`}
                        className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
                      >
                        編集
                      </a>
                      <button
                        onClick={() => handleDelete(plan.documentId)}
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
