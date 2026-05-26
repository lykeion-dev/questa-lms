"use client";

import { useEffect, useState } from "react";
import type { Notification, StrapiMeta } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

type NotificationWithMeta = Notification & StrapiMeta;

const typeLabels: Record<string, string> = {
  assignment: "課題",
  grade: "採点",
  reminder: "リマインダー",
  announcement: "お知らせ",
};

const typeIcons: Record<string, string> = {
  assignment: "📝",
  grade: "✅",
  reminder: "⏰",
  announcement: "📢",
};

const sentViaLabels: Record<string, string> = {
  app: "アプリ内",
  line: "LINE",
  both: "アプリ内・LINE",
};

export default function NotificationDetailClient({ id }: { id: string }) {
  const [notification, setNotification] = useState<NotificationWithMeta | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchAndMarkRead() {
      try {
        // Fetch notification
        const res = await fetch(
          `${API_BASE}/api/notifications/${id}?populate=*`
        );
        if (!res.ok) throw new Error("Not found");
        const json = await res.json();
        setNotification(json.data);

        // Mark as read if unread
        if (!json.data.read) {
          await fetch(`${API_BASE}/api/notifications/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ data: { read: true } }),
          });
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchAndMarkRead();
  }, [id]);

  if (loading) {
    return <p className="p-8 text-center text-slate-500">読み込み中...</p>;
  }

  if (error || !notification) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">
          通知が見つかりません
        </h2>
        <p className="mt-2 text-sm text-red-600">
          指定された通知が存在しないか、Strapiサーバーが起動していません。
        </p>
      </div>
    );
  }

  return (
    <div>
      <a
        href="/study-plan/notifications/"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        ← 通知一覧に戻る
      </a>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="text-3xl">
            {typeIcons[notification.type] ?? "📌"}
          </span>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-800">
                {notification.title}
              </h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                {typeLabels[notification.type] ?? notification.type}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-500">
              <span>
                📅{" "}
                {new Date(notification.createdAt).toLocaleString("ja-JP")}
              </span>
              <span>
                📨 {sentViaLabels[notification.sentVia] ?? notification.sentVia}
              </span>
              {notification.recipient && (
                <span>
                  👤{" "}
                  {notification.recipient.firstName}{" "}
                  {notification.recipient.lastName}
                </span>
              )}
            </div>

            {notification.body && (
              <div className="mt-6 rounded-lg bg-slate-50 p-4">
                <p className="whitespace-pre-wrap text-slate-700">
                  {notification.body}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
