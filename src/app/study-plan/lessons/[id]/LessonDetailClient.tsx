"use client";

import { useEffect, useState } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";
import type { StrapiMeta, LessonType, DeliveryMode } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Student {
  id: number;
  firstName: string;
  lastName: string;
}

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
  students?: (Student & StrapiMeta)[];
  lessonType?: (LessonType & StrapiMeta) | null;
  deliveryMode?: (DeliveryMode & StrapiMeta) | null;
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

export default function LessonDetailClient({ id }: { id: string }) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const user = getAuthUser();
    setRole(user?.role_type ?? null);
  }, []);

  useEffect(() => {
    async function fetchLesson() {
      try {
        const res = await fetch(
          `${API_BASE}/api/lessons/${id}?populate=lessonType&populate=deliveryMode&populate=tutor&populate=students`
        );
        if (!res.ok) throw new Error("Not found");
        const json = await res.json();
        setLesson(json.data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchLesson();
  }, [id]);

  async function handleStatusChange(newStatus: string) {
    if (!lesson?.documentId) return;
    try {
      const res = await authFetch(`/lessons/${lesson.documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { status: newStatus } }),
      });
      if (!res.ok) throw new Error("状態更新に失敗しました");
      setLesson((prev) => (prev ? { ...prev, status: newStatus as Lesson["status"] } : null));
    } catch (err) {
      alert(err instanceof Error ? err.message : "状態更新に失敗しました");
    }
  }

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error || !lesson) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">授業が見つかりません</h2>
        <a href="/study-plan/lessons/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
          ← 授業一覧に戻る
        </a>
      </div>
    );
  }

  const isTutor = role === "tutor" || role === "admin";

  return (
    <div>
      <a href="/study-plan/lessons/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        ← 授業一覧に戻る
      </a>

      {/* Header */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold text-slate-800">{lesson.subject || "科目未設定"}</h2>
              {lesson.lessonType && (
                <span className="rounded-full bg-purple-100 px-2 py-0.5 text-sm font-medium text-purple-700">
                  {lesson.lessonType.icon} {lesson.lessonType.name}
                </span>
              )}
              {lesson.deliveryMode && (
                <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-sm font-medium text-cyan-700">
                  {lesson.deliveryMode.icon} {lesson.deliveryMode.name}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
              {lesson.tutor && <span>👨‍🏫 {lesson.tutor.name}</span>}
              <span>📅 {lesson.date || "—"} {lesson.startTime || ""}{lesson.endTime ? `〜${lesson.endTime}` : ""}</span>
              {lesson.rating && <span>⭐ {lesson.rating}/5</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${statusColors[lesson.status]}`}>
              {statusLabels[lesson.status]}
            </span>
            {isTutor && (
              <select
                value={lesson.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="scheduled">予定</option>
                <option value="completed">完了</option>
                <option value="cancelled">キャンセル</option>
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {/* Location info */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">📍 場所・URL</h3>
          <div className="mt-3 space-y-2 text-sm">
            {lesson.meetLink ? (
              <div>
                <span className="font-medium text-slate-600">オンラインURL:</span>
                <a href={lesson.meetLink} target="_blank" rel="noopener noreferrer" className="ml-2 text-blue-600 hover:underline break-all">
                  {lesson.meetLink}
                </a>
              </div>
            ) : (
              <p className="text-slate-400">オンラインURL未設定</p>
            )}
            {lesson.location ? (
              <div>
                <span className="font-medium text-slate-600">教室:</span>
                <span className="ml-2 text-slate-700">{lesson.location}</span>
              </div>
            ) : (
              <p className="text-slate-400">教室場所未設定</p>
            )}
          </div>
        </div>

        {/* Students */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">👨‍🎓 受講生徒</h3>
          <div className="mt-3">
            {lesson.students && lesson.students.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {lesson.students.map((s) => (
                  <li key={s.id} className="text-slate-700">
                    {s.lastName} {s.firstName}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-400">生徒未登録</p>
            )}
          </div>
        </div>
      </div>

      {/* Notes */}
      {lesson.notes && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">📝 メモ</h3>
          <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{lesson.notes}</p>
        </div>
      )}

      {/* Actions */}
      {isTutor && (
        <div className="mt-6 flex justify-end gap-3">
          <a
            href={`/study-plan/lessons/${lesson.id}/edit/`}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            編集
          </a>
        </div>
      )}
    </div>
  );
}
