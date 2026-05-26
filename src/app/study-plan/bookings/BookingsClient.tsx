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

export default function BookingsClient() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    const user = getAuthUser();
    setRole(user?.role_type ?? null);
  }, []);

  useEffect(() => {
    async function fetchBookings() {
      try {
        const res = await fetch(`${API_BASE}/api/lesson-bookings?populate=tutor&populate=lessonType&populate=deliveryMode&populate=student&sort[0]=createdAt:desc`);
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        setBookings(data.data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchBookings();
  }, []);

  async function handleCancel(documentId: string) {
    if (!confirm("この予約をキャンセルしてもよろしいですか？")) return;
    try {
      const res = await authFetch(`/lesson-bookings/${documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { status: "cancelled" } }),
      });
      if (!res.ok) throw new Error("キャンセルに失敗しました");
      setBookings((prev) =>
        prev.map((b) => (b.documentId === documentId ? { ...b, status: "cancelled" as const } : b))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "キャンセルに失敗しました");
    }
  }

  const isParent = role === "parent" || role === "admin";
  const filtered = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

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
          <h2 className="text-2xl font-bold text-slate-800">個別指導 予約一覧</h2>
          <p className="mt-1 text-slate-500">全 {bookings.length} 件の予約</p>
        </div>
        {isParent && (
          <a
            href="/study-plan/bookings/new/"
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            ＋ 新規予約
          </a>
        )}
      </div>

      {/* Filter tabs */}
      <div className="mt-4 flex gap-2">
        {[
          { key: "all", label: "すべて" },
          { key: "pending", label: "申請中" },
          { key: "confirmed", label: "確認済" },
          { key: "completed", label: "完了" },
          { key: "cancelled", label: "キャンセル" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === tab.key ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {filtered.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">予約はまだありません</p>
        ) : (
          filtered.map((booking) => (
            <div key={booking.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <a href={`/study-plan/bookings/${booking.id}/`} className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-800">{booking.subject || "科目未設定"}</h3>
                    {booking.lessonType && (
                      <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                        {booking.lessonType.icon} {booking.lessonType.name}
                      </span>
                    )}
                    {booking.deliveryMode && (
                      <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-xs font-medium text-cyan-700">
                        {booking.deliveryMode.icon} {booking.deliveryMode.name}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span>📅 {booking.date} {booking.startTime}〜{booking.endTime}</span>
                    {booking.tutor && <span>👨‍🏫 {booking.tutor.name}</span>}
                    {booking.price && <span>💰 ¥{booking.price.toLocaleString()}</span>}
                    {booking.meetLink && <span className="text-blue-600">🔗 URLあり</span>}
                  </div>
                  {booking.notes && <p className="mt-1 text-sm text-slate-500">📝 {booking.notes}</p>}
                </a>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[booking.status]}`}>
                    {statusLabels[booking.status]}
                  </span>
                  {isParent && booking.status === "pending" && (
                    <button
                      onClick={() => handleCancel(booking.documentId)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-red-500 hover:bg-red-50"
                    >
                      キャンセル
                    </button>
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
