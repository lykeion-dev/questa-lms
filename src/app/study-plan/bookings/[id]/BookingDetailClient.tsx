"use client";

import { useEffect, useState } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";
import type { StrapiMeta, LessonType, DeliveryMode } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface TutorProfile {
  id: number;
  documentId: string;
  name: string;
  subjects: string[];
  pricePerHour: number;
}

interface Booking {
  id: number;
  documentId: string;
  date: string;
  startTime: string;
  endTime: string;
  subject?: string | null;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  meetLink?: string | null;
  notes?: string | null;
  price?: number | null;
  tutor?: (TutorProfile & StrapiMeta) | null;
  lessonType?: (LessonType & StrapiMeta) | null;
  deliveryMode?: (DeliveryMode & StrapiMeta) | null;
}

const statusLabels: Record<string, string> = {
  pending: "予約申請中",
  confirmed: "確認済",
  completed: "完了",
  cancelled: "キャンセル",
};

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function BookingDetailClient({ id }: { id: string }) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const user = getAuthUser();
    setRole(user?.role_type ?? null);
  }, []);

  useEffect(() => {
    async function fetchBooking() {
      try {
        const res = await fetch(
          `${API_BASE}/api/lesson-bookings/${id}?populate=tutor&populate=lessonType&populate=deliveryMode&populate=student`
        );
        if (!res.ok) throw new Error("Not found");
        const json = await res.json();
        setBooking(json.data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchBooking();
  }, [id]);

  async function handleCancel() {
    if (!booking?.documentId) return;
    if (!confirm("この予約をキャンセルしてもよろしいですか？")) return;
    try {
      const res = await authFetch(`/lesson-bookings/${booking.documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { status: "cancelled" } }),
      });
      if (!res.ok) throw new Error("キャンセルに失敗しました");
      setBooking((prev) => (prev ? { ...prev, status: "cancelled" as const } : null));
    } catch (err) {
      alert(err instanceof Error ? err.message : "キャンセルに失敗しました");
    }
  }

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error || !booking) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">予約が見つかりません</h2>
        <a href="/study-plan/bookings/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
          ← 予約一覧に戻る
        </a>
      </div>
    );
  }

  const isParent = role === "parent" || role === "admin";

  return (
    <div>
      <a href="/study-plan/bookings/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        ← 予約一覧に戻る
      </a>

      {/* Header */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold text-slate-800">{booking.subject || "科目未設定"}</h2>
              {booking.lessonType && (
                <span className="rounded-full bg-purple-100 px-2 py-0.5 text-sm font-medium text-purple-700">
                  {booking.lessonType.icon} {booking.lessonType.name}
                </span>
              )}
              {booking.deliveryMode && (
                <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-sm font-medium text-cyan-700">
                  {booking.deliveryMode.icon} {booking.deliveryMode.name}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
              {booking.tutor && <span>👨‍🏫 {booking.tutor.name}</span>}
              <span>📅 {booking.date} {booking.startTime}〜{booking.endTime}</span>
              {booking.price && <span>💰 ¥{booking.price.toLocaleString()}</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${statusColors[booking.status]}`}>
              {statusLabels[booking.status]}
            </span>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {/* Tutor info */}
        {booking.tutor && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800">👨‍🏫 講師情報</h3>
            <div className="mt-3 space-y-2 text-sm">
              <p><span className="font-medium text-slate-600">名前:</span> {booking.tutor.name}</p>
              <p><span className="font-medium text-slate-600">担当科目:</span> {booking.tutor.subjects.join("・")}</p>
              <p><span className="font-medium text-slate-600">料金:</span> ¥{booking.tutor.pricePerHour.toLocaleString()}/時間</p>
            </div>
          </div>
        )}

        {/* Location info */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">📍 場所・URL</h3>
          <div className="mt-3 space-y-2 text-sm">
            {booking.meetLink ? (
              <div>
                <span className="font-medium text-slate-600">オンラインURL:</span>
                <a href={booking.meetLink} target="_blank" rel="noopener noreferrer" className="ml-2 text-blue-600 hover:underline break-all">
                  {booking.meetLink}
                </a>
              </div>
            ) : (
              <p className="text-slate-400">URLは講師确认后に設定されます</p>
            )}
          </div>
        </div>
      </div>

      {/* Notes */}
      {booking.notes && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">📝 備考</h3>
          <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{booking.notes}</p>
        </div>
      )}

      {/* Actions */}
      {isParent && booking.status === "pending" && (
        <div className="mt-6 flex justify-end">
          <button
            onClick={handleCancel}
            className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            予約をキャンセル
          </button>
        </div>
      )}
    </div>
  );
}
