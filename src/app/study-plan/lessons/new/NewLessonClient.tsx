"use client";

import { useEffect, useState } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";
import type { StrapiMeta, LessonType, DeliveryMode } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface TutorProfile {
  id: number;
  documentId: string;
  name: string;
}

interface ClassItem {
  id: number;
  documentId: string;
  title: string;
}

export default function NewLessonClient() {
  const [tutors, setTutors] = useState<TutorProfile[]>([]);
  const [lessonTypes, setLessonTypes] = useState<(LessonType & StrapiMeta)[]>([]);
  const [deliveryModes, setDeliveryModes] = useState<(DeliveryMode & StrapiMeta)[]>([]);
  const [tutorId, setTutorId] = useState("");
  const [lessonTypeId, setLessonTypeId] = useState("");
  const [deliveryModeId, setDeliveryModeId] = useState("");
  const [classId, setClassId] = useState("");
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [meetLink, setMeetLink] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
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

    async function fetchData() {
      try {
        const [tutorsRes, ltRes, dmRes, clsRes] = await Promise.all([
          fetch(`${API_BASE}/api/tutor-profiles?sort[0]=name:asc`),
          fetch(`${API_BASE}/api/lesson-types?sort[0]=sortOrder:asc&filters[isActive][$eq]=true`),
          fetch(`${API_BASE}/api/delivery-modes?sort[0]=sortOrder:asc&filters[isActive][$eq]=true`),
          fetch(`${API_BASE}/api/classes?sort[0]=title:asc`),
        ]);
        if (tutorsRes.ok) setTutors((await tutorsRes.json()).data);
        if (ltRes.ok) setLessonTypes((await ltRes.json()).data);
        if (dmRes.ok) setDeliveryModes((await dmRes.json()).data);
        if (clsRes.ok) setClasses((await clsRes.json()).data);
      } catch {
        // Partial data is OK
      }
    }
    fetchData();
  }, []);

  const selectedDeliveryMode = deliveryModes.find((d) => d.documentId === deliveryModeId);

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

    try {
      const data: Record<string, unknown> = {
        subject,
        date,
        status: "scheduled",
      };
      if (tutorId) data.tutor = tutorId;
      if (lessonTypeId) data.lessonType = lessonTypeId;
      if (deliveryModeId) data.deliveryMode = deliveryModeId;
      if (startTime) data.startTime = startTime;
      if (endTime) data.endTime = endTime;
      if (meetLink) data.meetLink = meetLink;
      if (location) data.location = location;
      if (notes) data.notes = notes;
      if (classId) data.class = classId;

      const res = await authFetch("/lessons", {
        method: "POST",
        body: JSON.stringify({ data }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error?.message || "作成に失敗しました");
      }

      if (typeof window !== "undefined") {
        window.location.href = "/study-plan/lessons/";
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "作成に失敗しました");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <a href="/study-plan/lessons/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        ← 授業一覧に戻る
      </a>

      <h2 className="mt-4 text-2xl font-bold text-slate-800">授業 新規作成</h2>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Basic info */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">基本情報</h3>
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
                    {t.name}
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
            <div>
              <label className="block text-sm font-medium text-slate-700">クラス</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">選択してください</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.documentId}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Schedule */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">スケジュール</h3>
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
              <label className="block text-sm font-medium text-slate-700">開始時刻</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">終了時刻</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Location / Link */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">場所・URL</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {selectedDeliveryMode?.requiresLink && (
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">オンラインURL</label>
                <input
                  type="url"
                  value={meetLink}
                  onChange={(e) => setMeetLink(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="https://meet.google.com/xxx-xxxx-xxx"
                />
              </div>
            )}
            {selectedDeliveryMode?.requiresLocation && (
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">教室場所</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="教室A、3階 第2会議室 など"
                />
              </div>
            )}
            {!selectedDeliveryMode && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700">オンラインURL</label>
                  <input
                    type="url"
                    value={meetLink}
                    onChange={(e) => setMeetLink(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="https://meet.google.com/xxx-xxxx-xxx"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">教室場所</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="教室A など"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Notes */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">メモ</h3>
          <div className="mt-4">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="授業の内容や準備事項など"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3">
          <a
            href="/study-plan/lessons/"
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
