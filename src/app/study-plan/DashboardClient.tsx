"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Plan {
  id: number;
  documentId: string;
  title: string;
  weekStart: string;
  status: string;
}

interface Stats {
  totalStudents: number;
  totalTutors: number;
  totalPlans: number;
  activePlans: number;
  completedPlans: number;
  recentPlans: Plan[];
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

export default function DashboardClient() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(getAuthUser());
  }, []);

  useEffect(() => {
    if (!user) return;
    const currentUser = user;
    async function fetchStats() {
      try {
        // Students see only their own plans — skip student/tutor counts
        const isStudent = currentUser.role_type === "student";
        const plansParams = new URLSearchParams();
        plansParams.set("populate", "*");
        if (isStudent) plansParams.set("filters[student][user][id][$eq]", String(currentUser.id));
        const headers: Record<string, string> = {};
        if (currentUser.jwt) headers["Authorization"] = `Bearer ${currentUser.jwt}`;
        const plansRes = await fetch(`${API_BASE}/api/study-plans?${plansParams.toString()}`, { headers });
        if (!plansRes.ok) throw new Error("API error");
        const plans = await plansRes.json();

        let totalStudents = 0, totalTutors = 0;
        if (!isStudent) {
          const [studentsRes, tutorsRes] = await Promise.all([
            fetch(`${API_BASE}/api/students?populate=*`, { headers }),
            fetch(`${API_BASE}/api/tutors?populate=*`, { headers }),
          ]);
          if (studentsRes.ok && tutorsRes.ok) {
            const [studentsData, tutorsData] = await Promise.all([studentsRes.json(), tutorsRes.json()]);
            totalStudents = studentsData.meta.pagination.total;
            totalTutors = tutorsData.meta.pagination.total;
          }
        }

        setStats({
          totalStudents,
          totalTutors,
          totalPlans: plans.meta.pagination.total,
          activePlans: plans.data.filter((p: Plan & { status: string }) => p.status === "active").length,
          completedPlans: plans.data.filter((p: Plan & { status: string }) => p.status === "completed").length,
          recentPlans: plans.data.slice(0, 5),
        });
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, [user]);

  if (loading) {
    return <p className="p-8 text-center text-slate-500">読み込み中...</p>;
  }

  if (error || !stats) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">
          データの取得に失敗しました
        </h2>
        <p className="mt-2 text-sm text-red-600">
          Strapiサーバー (http://localhost:1337) が起動していることを確認してください。
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800">ダッシュボード</h2>
      <p className="mt-1 text-slate-500">学習管理システムの概要</p>

      {/* Stats cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {user?.role_type !== "student" && (
          <StatCard label="生徒数" value={stats.totalStudents} icon="👨‍🎓" color="bg-blue-50 text-blue-600" />
        )}
        {user?.role_type !== "student" && (
          <StatCard label="講師数" value={stats.totalTutors} icon="👨‍🏫" color="bg-purple-50 text-purple-600" />
        )}
        <StatCard label="進行中の計画" value={stats.activePlans} icon="📋" color="bg-green-50 text-green-600" />
        <StatCard label="完了した計画" value={stats.completedPlans} icon="✅" color="bg-amber-50 text-amber-600" />
      </div>

      {/* Recent plans */}
      <div className="mt-10">
        <h3 className="text-lg font-semibold text-slate-800">最近の学習計画</h3>
        <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          {stats.recentPlans.length === 0 ? (
            <p className="p-6 text-center text-slate-500">学習計画はまだありません</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-4 py-3 font-medium text-slate-600">タイトル</th>
                  <th className="hidden px-4 py-3 font-medium text-slate-600 sm:table-cell">週開始日</th>
                  <th className="px-4 py-3 font-medium text-slate-600">ステータス</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentPlans.map((plan) => (
                  <tr key={plan.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <a href={`/study-plan/plans/detail/?documentId=${plan.documentId}`} className="font-medium text-blue-600 hover:underline">
                        {plan.title}
                      </a>
                    </td>
                    <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">{plan.weekStart}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[plan.status] ?? "bg-slate-100 text-slate-700"}`}>
                        {statusLabels[plan.status] ?? plan.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: string; color: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-lg text-xl ${color}`}>{icon}</span>
      </div>
      <p className="mt-3 text-3xl font-bold text-slate-800">{value}</p>
    </div>
  );
}
