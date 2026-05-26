"use client";

import { useEffect, useState } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";
import type { StrapiMeta, LessonType, DeliveryMode } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Lesson {
  id: number;
  documentId: string;
  subject?: string | null;
  date?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  status: "scheduled" | "completed" | "cancelled";
  notes?: string | null;
  rating?: number | null;
  meetLink?: string | null;
  location?: string | null;
  tutor?: { name: string } | null;
  lessonType?: (LessonType & StrapiMeta) | null;
  deliveryMode?: (DeliveryMode & StrapiMeta) | null;
  class?: { id: number; documentId: string; title: string } | null;
}

const statusLabels: Record<string, string> = {
  scheduled: "予定",
  completed: "完了",
  cancelled: "キャンセル",
};

const statusColors: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function LessonsClient() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    const user = getAuthUser();
    setRole(user?.role_type ?? null);
  }, []);

  useEffect(() => {
    async function fetchLessons() {
      try {
        const res = await fetch(`${API_BASE}/api/lessons?populate=lessonType&populate=deliveryMode&populate=tutor&populate=class&sort[0]=date:desc&sort[1]=startTime:asc`);
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        setLessons(data.data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchLessons();
  }, []);

  async function handleDelete(documentId: string) {
    if (!confirm("この授業を削除してもよろしいですか？")) return;
    try {
      const res = await authFetch(`/lessons/${documentId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("削除に失敗しました");
      setLessons((prev) => prev.filter((l) => l.documentId !== documentId));
    } catch (err) {
      alert(err instanceof Error ? err.message : "削除に失敗しました");
    }
  }

  async function handleStatusChange(documentId: string, newStatus: string) {
    try {
      const res = await authFetch(`/lessons/${documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { status: newStatus } }),
      });
      if (!res.ok) throw new Error("状態更新に失敗しました");
      setLessons((prev) =>
        prev.map((l) => (l.documentId === documentId ? { ...l, status: newStatus as Lesson["status"] } : l))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "状態更新に失敗しました");
    }
  }

  const isTutor = role === "tutor" || role === "admin";

  const filtered = filter === "all" ? lessons : lessons.filter((l) => l.status === filter);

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
          <h2 className="text-2xl font-bold text-slate-800">授業一覧</h2>
          <p className="mt-1 text-slate-500">全 {lessons.length} 件の授業</p>
        </div>
        {isTutor && (
          <a
            href="/study-plan/lessons/new/"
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
          { key: "scheduled", label: "予定" },
          { key: "completed", label: "完了" },
          { key: "cancelled", label: "キャンセル" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === tab.key
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {filtered.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">授業はまだありません</p>
        ) : (
          filtered.map((lesson) => (
            <div key={lesson.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <a href={`/study-plan/lessons/${lesson.id}/`} className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-800">
                      {lesson.subject || "科目未設定"}
                    </h3>
                    {lesson.lessonType && (
                      <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                        {lesson.lessonType.icon} {lesson.lessonType.name}
                      </span>
                    )}
                    {lesson.deliveryMode && (
                      <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-xs font-medium text-cyan-700">
                        {lesson.deliveryMode.icon} {lesson.deliveryMode.name}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span>📅 {lesson.date || "—"} {lesson.startTime || ""}{lesson.endTime ? `〜${lesson.endTime}` : ""}</span>
                    {lesson.tutor && <span>👨‍🏫 {lesson.tutor.name}</span>}
                    {lesson.class && <span>📋 {lesson.class.title}</span>}
                    {lesson.meetLink && <span className="text-blue-600">🔗 オンラインURLあり</span>}
                    {lesson.location && <span>📍 {lesson.location}</span>}
                  </div>
                  {lesson.notes && (
                    <p className="mt-1 text-sm text-slate-500">📝 {lesson.notes}</p>
                  )}
                </a>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[lesson.status]}`}>
                    {statusLabels[lesson.status]}
                  </span>
                  {isTutor && (
                    <>
                      <select
                        value={lesson.status}
                        onChange={(e) => handleStatusChange(lesson.documentId, e.target.value)}
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="scheduled">予定</option>
                        <option value="completed">完了</option>
                        <option value="cancelled">キャンセル</option>
                      </select>
                      <a
                        href={`/study-plan/lessons/${lesson.id}/edit/`}
                        className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
                      >
                        編集
                      </a>
                      <button
                        onClick={() => handleDelete(lesson.documentId)}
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
