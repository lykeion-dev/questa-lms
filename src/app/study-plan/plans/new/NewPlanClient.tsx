"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Student {
  id: number;
  documentId: string;
  firstName: string;
  lastName: string;
}

interface PlanItem {
  subject: string;
  task: string;
  estimatedMinutes: number;
  dueDate: string;
}

export default function NewPlanClient() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [title, setTitle] = useState("");
  const [studentId, setStudentId] = useState("");
  const [weekStart, setWeekStart] = useState("");
  const [status, setStatus] = useState<"draft" | "active">("draft");
  const [items, setItems] = useState<PlanItem[]>([{ subject: "", task: "", estimatedMinutes: 30, dueDate: "" }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getAuthUser();
    if (!user || (user.role_type !== "tutor" && user.role_type !== "admin")) {
      if (typeof window !== "undefined") {
        window.location.href = "/study-plan/login/";
      }
      return;
    }

    async function fetchStudents() {
      try {
        const params = new URLSearchParams();
        params.set("sort[0]", "lastName:asc");
        params.set("sort[1]", "firstName:asc");
        params.set("pagination[pageSize]", "100");
        const res = await fetch(`${API_BASE}/api/students?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setStudents(data.data);
        }
      } catch {
        // Students fetch failed, but form can still be used
      }
    }
    fetchStudents();
  }, []);

  function addItem() {
    setItems([...items, { subject: "", task: "", estimatedMinutes: 30, dueDate: "" }]);
  }

  function removeItem(index: number) {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, field: keyof PlanItem, value: string | number) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!title.trim()) {
      setError("タイトルを入力してください");
      setLoading(false);
      return;
    }

    try {
      // Create the plan
      const planData: Record<string, unknown> = {
        title,
        weekStart,
        status,
      };
      if (studentId) {
        planData.student = studentId;
      }

      const planRes = await authFetch("/study-plans", {
        method: "POST",
        body: JSON.stringify({ data: planData }),
      });

      if (!planRes.ok) {
        const errData = await planRes.json();
        throw new Error(errData.error?.message || "計画の作成に失敗しました");
      }

      const planJson = await planRes.json();
      const planDocId = planJson.data.documentId;

      // Create items
      const validItems = items.filter((item) => item.subject.trim() || item.task.trim());
      for (const item of validItems) {
        await authFetch("/study-plan-items", {
          method: "POST",
          body: JSON.stringify({
            data: {
              ...item,
              studyPlan: planDocId,
            },
          }),
        });
      }

      // Navigate to the plan detail page
      if (typeof window !== "undefined") {
        window.location.href = `/study-plan/plans/detail/?documentId=${planJson.data.documentId}`;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "作成に失敗しました");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <a href="/study-plan/plans/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        ← 学習計画一覧に戻る
      </a>

      <h2 className="mt-4 text-2xl font-bold text-slate-800">学習計画 新規作成</h2>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Basic info */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">基本情報</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">タイトル *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="例: 3月第4週 自習計画"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">生徒</label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">選択してください</option>
                {students.map((s) => (
                  <option key={s.id} value={s.documentId}>
                    {s.lastName} {s.firstName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">週開始日</label>
              <input
                type="date"
                value={weekStart}
                onChange={(e) => setWeekStart(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">ステータス</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "draft" | "active")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="draft">下書き</option>
                <option value="active">進行中</option>
              </select>
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800">学習項目</h3>
            <button
              type="button"
              onClick={addItem}
              className="rounded-md bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-100"
            >
              ＋ 追加
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {items.map((item, index) => (
              <div key={index} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">項目 {index + 1}</span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="text-sm text-red-500 hover:text-red-700"
                    >
                      削除
                    </button>
                  )}
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600">科目</label>
                    <input
                      type="text"
                      value={item.subject}
                      onChange={(e) => updateItem(index, "subject", e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="数学"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">期限</label>
                    <input
                      type="date"
                      value={item.dueDate}
                      onChange={(e) => updateItem(index, "dueDate", e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">目安時間（分）</label>
                    <input
                      type="number"
                      value={item.estimatedMinutes}
                      onChange={(e) => updateItem(index, "estimatedMinutes", parseInt(e.target.value) || 0)}
                      min={0}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600">課題内容</label>
                    <textarea
                      value={item.task}
                      onChange={(e) => updateItem(index, "task", e.target.value)}
                      rows={2}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="チャプター5の例題を解く"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3">
          <a
            href="/study-plan/plans/"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            キャンセル
          </a>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
          >
            {loading ? "作成中..." : "作成する"}
          </button>
        </div>
      </form>
    </div>
  );
}
