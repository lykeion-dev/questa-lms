"use client";

import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Notification {
  id: number;
  title: string;
  body?: string;
  type: string;
  read: boolean;
  sentVia: string;
  createdAt: string;
}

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

export default function NotificationsClient() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await fetch(
          `${API_BASE}/api/notifications?populate=*&sort=createdAt:desc`
        );
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        setNotifications(data.data);
        setTotal(data.meta.pagination.total);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchNotifications();
  }, []);

  if (loading) {
    return <p className="p-8 text-center text-slate-500">読み込み中...</p>;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">
          データの取得に失敗しました
        </h2>
        <p className="mt-2 text-sm text-red-600">
          Strapiサーバーが起動していることを確認してください。
        </p>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div>
      <div>
        <h2 className="text-2xl font-bold text-slate-800">通知一覧</h2>
        <p className="mt-1 text-slate-500">
          全 {total} 件（未読 {unreadCount} 件）
        </p>
      </div>

      <div className="mt-6 space-y-3">
        {notifications.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">
            通知はまだありません
          </p>
        ) : (
          notifications.map((notification) => (
            <a
              key={notification.id}
              href={`/study-plan/notifications/${notification.id}/`}
              className={`block rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md ${
                notification.read
                  ? "border-slate-200 bg-white"
                  : "border-blue-200 bg-blue-50"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="text-xl">
                    {typeIcons[notification.type] ?? "📌"}
                  </span>
                  <div>
                    <h3
                      className={`text-base ${
                        notification.read
                          ? "font-medium text-slate-700"
                          : "font-bold text-slate-900"
                      }`}
                    >
                      {notification.title}
                    </h3>
                    {notification.body && (
                      <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                        {notification.body}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                    {typeLabels[notification.type] ?? notification.type}
                  </span>
                  {!notification.read && (
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                  )}
                </div>
              </div>
              <div className="mt-2 ml-8 text-xs text-slate-400">
                {new Date(notification.createdAt).toLocaleString("ja-JP")}
              </div>
            </a>
          ))
        )}
      </div>
    </div>
  );
}
