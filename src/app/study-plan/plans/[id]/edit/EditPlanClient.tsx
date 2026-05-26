"use client";

import { useEffect, useState } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Student {
  id: number;
  documentId: string;
  firstName: string;
  lastName: string;
}

interface PlanItem {
  id?: number;
  documentId?: string;
  subject: string;
  task: string;
  estimatedMinutes: number;
  dueDate: string;
  status: string;
  _deleted?: boolean;
}

export default function EditPlanClient({ id }: { id: string }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [title, setTitle] = useState("");
  const [studentDocId, setStudentDocId] = useState("");
  const [weekStart, setWeekStart] = useState("");
  const [status, setStatus] = useState<"draft" | "active" | "completed">("draft");
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getAuthUser();
    if (!user || (user.role_type !== "tutor" && user.role_type !== "admin")) {
      if (typeof window !== "undefined") {
        window.location.href = "/study-plan/login/";
      }
      return;
    }

    async function fetchData() {
      try {
        // Fetch students
        const studentsParams = new URLSearchParams();
        studentsParams.set("sort[0]", "lastName:asc");
        studentsParams.set("sort[1]", "firstName:asc");
        studentsParams.set("pagination[pageSize]", "100");
        const studentsRes = await fetch(`${API_BASE}/api/students?${studentsParams.toString()}`);
        if (studentsRes.ok) {
          const data = await studentsRes.json();
          setStudents(data.data);
        }

        // Fetch plan
        const planRes = await fetch(
          `${API_BASE}/api/study-plans/${id}?populate=items&populate=student`
        );
        if (!planRes.ok) throw new Error("計画の取得に失敗しました");
        const planJson = await planRes.json();
        const plan = planJson.data;

        setTitle(plan.title || "");
        setWeekStart(plan.weekStart || "");
        setStatus(plan.status || "draft");
        if (plan.student?.documentId) {
          setStudentDocId(plan.student.documentId);
        }

        const fetchedItems: PlanItem[] = (plan.items ?? []).map((item: Record<string, unknown>) => ({
          id: item.id as number,
          documentId: item.documentId as string,
          subject: (item.subject as string) || "",
          task: (item.task as string) || "",
          estimatedMinutes: (item.estimatedMinutes as number) || 30,
          dueDate: (item.dueDate as string) || "",
          status: (item.status as string) || "pending",
        }));
        setItems(fetchedItems.length > 0 ? fetchedItems : [{ subject: "", task: "", estimatedMinutes: 30, dueDate: "", status: "pending" }]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  function addItem() {
    setItems([...items, { subject: "", task: "", estimatedMinutes: 30, dueDate: "", status: "pending" }]);
  }

  function removeItem(index: number) {
    if (items.length <= 1) return;
    // Mark existing items as deleted instead of removing
    if (items[index].id) {
      const updated = [...items];
      updated[index] = { ...updated[index], _deleted: true };
      setItems(updated);
    } else {
      setItems(items.filter((_, i) => i !== index));
    }
  }

  function updateItem(index: number, field: keyof PlanItem, value: string | number) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    if (!title.trim()) {
      setError("タイトルを入力してください");
      setSaving(false);
      return;
    }

    try {
      // Update the plan
      const planData: Record<string, unknown> = {
        title,
        weekStart,
        status,
      };
      if (studentDocId) {
        planData.student = studentDocId;
      }

      const planRes = await authFetch(`/study-plans/${id}`, {
        method: "PUT",
        body: JSON.stringify({ data: planData }),
      });

      if (!planRes.ok) {
        const errData = await planRes.json();
        throw new Error(errData.error?.message || "計画の更新に失敗しました");
      }

      // Update/create/delete items
      for (const item of items) {
        if (item._deleted && item.documentId) {
          // Delete existing item
          await authFetch(`/study-plan-items/${item.documentId}`, { method: "DELETE" });
        } else if (item.documentId) {
          // Update existing item
          await authFetch(`/study-plan-items/${item.documentId}`, {
            method: "PUT",
            body: JSON.stringify({
              data: {
                subject: item.subject,
                task: item.task,
                estimatedMinutes: item.estimatedMinutes,
                dueDate: item.dueDate,
                status: item.status,
              },
            }),
          });
        } else if (item.subject.trim() || item.task.trim()) {
          // Create new item
          await authFetch("/study-plan-items", {
            method: "POST",
            body: JSON.stringify({
              data: {
                subject: item.subject,
                task: item.task,
                estimatedMinutes: item.estimatedMinutes,
                dueDate: item.dueDate,
                status: item.status,
                studyPlan: id,
              },
            }),
          });
        }
      }

      // Navigate to the plan detail page
      if (typeof window !== "undefined") {
        window.location.href = `/study-plan/plans/detail/?documentId=${id}`;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新に失敗しました");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error && items.length === 0) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">{error}</h2>
        <a href="/study-plan/plans/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
          ← 学習計画一覧に戻る
        </a>
      </div>
    );
  }

  const activeItems = items.filter((item) => !item._deleted);

  return (
    <div>
      <a href="/study-plan/plans/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        ← 学習計画一覧に戻る
      </a>

      <h2 className="mt-4 text-2xl font-bold text-slate-800">学習計画 編集</h2>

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
                value={studentDocId}
                onChange={(e) => setStudentDocId(e.target.value)}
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
                onChange={(e) => setStatus(e.target.value as "draft" | "active" | "completed")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="draft">下書き</option>
                <option value="active">進行中</option>
                <option value="completed">完了</option>
              </select>
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800">学習項目 ({activeItems.length}件)</h3>
            <button
              type="button"
              onClick={addItem}
              className="rounded-md bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-100"
            >
              ＋ 追加
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {activeItems.map((item, index) => (
              <div key={item.id ?? index} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">項目 {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeItem(items.indexOf(item))}
                    className="text-sm text-red-500 hover:text-red-700"
                  >
                    削除
                  </button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600">科目</label>
                    <input
                      type="text"
                      value={item.subject}
                      onChange={(e) => updateItem(items.indexOf(item), "subject", e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="数学"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">期限</label>
                    <input
                      type="date"
                      value={item.dueDate}
                      onChange={(e) => updateItem(items.indexOf(item), "dueDate", e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">目安時間（分）</label>
                    <input
                      type="number"
                      value={item.estimatedMinutes}
                      onChange={(e) => updateItem(items.indexOf(item), "estimatedMinutes", parseInt(e.target.value) || 0)}
                      min={0}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">状態</label>
                    <select
                      value={item.status}
                      onChange={(e) => updateItem(items.indexOf(item), "status", e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="pending">未着手</option>
                      <option value="in_progress">進行中</option>
                      <option value="completed">完了</option>
                      <option value="skipped">スキップ</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600">課題内容</label>
                    <textarea
                      value={item.task}
                      onChange={(e) => updateItem(items.indexOf(item), "task", e.target.value)}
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
            href={`/study-plan/plans/detail/?documentId=${id}`}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            キャンセル
          </a>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
          >
            {saving ? "保存中..." : "保存する"}
          </button>
        </div>
      </form>
    </div>
  );
}
