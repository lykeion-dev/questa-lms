"use client";

import { useEffect, useState } from "react";
import type { Student, StrapiMeta, StudyPlan } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

type StudentWithMeta = Student & StrapiMeta;
type StudyPlanWithMeta = StudyPlan & StrapiMeta;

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

export default function StudentDetailClient({ documentId }: { documentId: string }) {
  const [student, setStudent] = useState<StudentWithMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchStudent() {
      try {
        const res = await fetch(`${API_BASE}/api/students/${documentId}?populate=*`);
        if (!res.ok) throw new Error("Not found");
        const json = await res.json();
        setStudent(json.data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchStudent();
  }, [documentId]);

  if (loading) {
    return <p className="p-8 text-center text-slate-500">読み込み中...</p>;
  }

  if (error || !student) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">
          生徒が見つかりません
        </h2>
        <p className="mt-2 text-sm text-red-600">
          指定された生徒データが存在しないか、Strapiサーバーが起動していません。
        </p>
      </div>
    );
  }

  const plans = student.studyPlans ?? [];

  return (
    <div>
      <a
        href="/study-plan/students/"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        ← 生徒一覧に戻る
      </a>

      {/* Student info card */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {student.firstName} {student.lastName}
            </h2>
            <p className="mt-1 text-slate-500">
              {student.grade} · {student.school}
            </p>
          </div>
          <div className="rounded-lg bg-blue-50 px-4 py-2 text-center">
            <p className="text-2xl font-bold text-blue-600">{plans.length}</p>
            <p className="text-xs text-blue-600">学習計画</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <InfoItem
            label="担当講師"
            value={student.tutor ? `${student.tutor.firstName} ${student.tutor.lastName}` : "未設定"}
          />
          <InfoItem
            label="保護者"
            value={student.parent ? `${student.parent.firstName} ${student.parent.lastName}` : "未設定"}
          />
        </div>
      </div>

      {/* Study plans */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-slate-800">学習計画一覧</h3>
        {plans.length === 0 ? (
          <p className="mt-4 text-center text-slate-500">
            学習計画はまだありません
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {plans.map((plan) => (
              <a
                key={plan.id}
                href={`/study-plan/plans/detail/?documentId=${plan.documentId}`}
                className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-slate-800">
                    {plan.title}
                  </h4>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      statusColors[plan.status] ??
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {statusLabels[plan.status] ??
                      plan.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  週開始: {plan.weekStart}
                </p>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-sm text-slate-700">{value}</p>
    </div>
  );
}
