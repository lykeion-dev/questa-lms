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

export default function NewBookingClient() {
  const [tutors, setTutors] = useState<TutorProfile[]>([]);
  const [lessonTypes, setLessonTypes] = useState<(LessonType & StrapiMeta)[]>([]);
  const [deliveryModes, setDeliveryModes] = useState<(DeliveryMode & StrapiMeta)[]>([]);
  const [tutorId, setTutorId] = useState("");
  const [lessonTypeId, setLessonTypeId] = useState("");
  const [deliveryModeId, setDeliveryModeId] = useState("");
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getAuthUser();
    if (!user || (user.role_type !== "parent" && user.role_type !== "admin")) {
      if (typeof window !== "undefined") {
        window.location.href = "/study-plan/login/";
      }
      return;
    }

    async function fetchData() {
      try {
        const [tutorsRes, ltRes, dmRes] = await Promise.all([
          fetch(`${API_BASE}/api/tutor-profiles?filters[status][$eq]=approved&sort[0]=name:asc`),
          fetch(`${API_BASE}/api/lesson-types?sort[0]=sortOrder:asc&filters[isActive][$eq]=true`),
          fetch(`${API_BASE}/api/delivery-modes?sort[0]=sortOrder:asc&filters[isActive][$eq]=true`),
        ]);
        if (tutorsRes.ok) setTutors((await tutorsRes.json()).data);
        if (ltRes.ok) setLessonTypes((await ltRes.json()).data);
        if (dmRes.ok) setDeliveryModes((await dmRes.json()).data);
      } catch {
        // Partial data is OK
      }
    }
    fetchData();
  }, []);

  const selectedTutor = tutors.find((t) => t.documentId === tutorId);
  const selectedDeliveryMode = deliveryModes.find((d) => d.documentId === deliveryModeId);

  // Calculate estimated price
  const estimatedPrice = selectedTutor ? selectedTutor.pricePerHour : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!subject.trim()) {
      setError("科目を入力してください");
      setLoading(false);
      return;
    }
    if (!date) {
      setError("日付を入力してください");
      setLoading(false);
      return;
    }
    if (!startTime || !endTime) {
      setError("開始時刻と終了時刻を入力してください");
      setLoading(false);
      return;
    }

    try {
      const data: Record<string, unknown> = {
        subject,
        date,
        startTime,
        endTime,
        status: "pending",
      };
      if (tutorId) data.tutor = tutorId;
      if (lessonTypeId) data.lessonType = lessonTypeId;
      if (deliveryModeId) data.deliveryMode = deliveryModeId;
      if (notes) data.notes = notes;
      if (estimatedPrice) data.price = estimatedPrice;

      const res = await authFetch("/lesson-bookings", {
        method: "POST",
        body: JSON.stringify({ data }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error?.message || "予約に失敗しました");
      }

      if (typeof window !== "undefined") {
        window.location.href = "/study-plan/bookings/";
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "予約に失敗しました");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <a href="/study-plan/bookings/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        ← 予約一覧に戻る
      </a>

      <h2 className="mt-4 text-2xl font-bold text-slate-800">個別指導 新規予約</h2>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Basic info */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">予約情報</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">科目 *</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="数学"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">講師</label>
              <select
                value={tutorId}
                onChange={(e) => setTutorId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">選択してください</option>
                {tutors.map((t) => (
                  <option key={t.id} value={t.documentId}>
                    {t.name}（¥{t.pricePerHour.toLocaleString()}/時）
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">授業タイプ</label>
              <select
                value={lessonTypeId}
                onChange={(e) => setLessonTypeId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">選択してください</option>
                {lessonTypes.map((lt) => (
                  <option key={lt.id} value={lt.documentId}>
                    {lt.icon} {lt.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">実施モード</label>
              <select
                value={deliveryModeId}
                onChange={(e) => setDeliveryModeId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">選択してください</option>
                {deliveryModes.map((dm) => (
                  <option key={dm.id} value={dm.documentId}>
                    {dm.icon} {dm.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Schedule */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">希望日時</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">日付 *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">開始時刻 *</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">終了時刻 *</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Price estimate */}
        {estimatedPrice > 0 && startTime && endTime && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
            <h3 className="text-sm font-medium text-blue-800">料金目安</h3>
            <p className="mt-1 text-lg font-bold text-blue-900">
              ¥{estimatedPrice.toLocaleString()} / 時間
            </p>
            {selectedTutor && (
              <p className="mt-1 text-xs text-blue-600">
                講師: {selectedTutor.name}（{selectedTutor.subjects.join("・")}）
              </p>
            )}
          </div>
        )}

        {/* Notes */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">備考・要望</h3>
          <div className="mt-4">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="教えてほしい内容、苦手な分野など"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3">
          <a
            href="/study-plan/bookings/"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            キャンセル
          </a>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
          >
            {loading ? "予約中..." : "予約する"}
          </button>
        </div>
      </form>
    </div>
  );
}
