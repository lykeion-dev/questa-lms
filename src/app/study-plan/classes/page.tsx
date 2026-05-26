"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

export default function ClassesClient() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = getAuthUser();
    if (!u) { window.location.href = "/study-plan/login/"; return; }
    setUser(u);
    fetchClasses(u);
  }, []);

  async function fetchClasses(u: AuthUser) {
    try {
      const res = await fetch(
        `${API_BASE}/api/classes?populate[course]=*&populate[tutors]=*&populate[students]=*&sort[0]=createdAt:desc`,
        { headers: { Authorization: `Bearer ${u.jwt}` } }
      );
      if (res.ok) setClasses((await res.json()).data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  if (loading) return <div className="flex min-h-[200px] items-center justify-center"><p className="text-slate-500">読み込み中...</p></div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">📚 全クラス</h1>
        <a href="/study-plan/classes/new/" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">＋ 新規クラス</a>
      </div>

      {classes.length === 0 ? (
        <div className="mt-6 flex min-h-[200px] items-center justify-center rounded-lg border-2 border-dashed border-slate-300">
          <p className="text-slate-500">クラスがありません</p>
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {classes.map((cls: any) => (
            <div key={cls.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold text-slate-800">{cls.title}</h2>
                <p className="text-xs text-slate-500">
                  コース: {cls.course?.title || "なし"} • 生徒: {cls.students?.length || 0}名 • 講師: {cls.tutors?.length || 0}名
                </p>
              </div>
              <a href={`/study-plan/classes/detail/edit/?documentId=${cls.documentId}`} className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
                編集
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
