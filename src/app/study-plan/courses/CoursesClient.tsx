"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Course {
  id: number;
  documentId: string;
  title: string;
  description: string;
  level: string;
  instructor: string;
  status: string;
  classes?: { id: number }[];
}

export default function CoursesClient() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = getAuthUser();
    if (!u) { window.location.href = "/study-plan/login/"; return; }
    setUser(u);
    fetchCourses(u);
  }, []);

  async function fetchCourses(u: AuthUser) {
    try {
      const res = await fetch(`${API_BASE}/api/courses?populate=classes&sort[0]=createdAt:desc`, {
        headers: { Authorization: `Bearer ${u.jwt}` },
      });
      if (res.ok) setCourses((await res.json()).data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const levelLabel: Record<string, string> = {
    beginner: "初級", intermediate: "中級", advanced: "上級",
  };

  if (loading) return <div className="flex min-h-[200px] items-center justify-center"><p className="text-slate-500">読み込み中...</p></div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-800">📋 コース一覧</h1>

      {courses.length === 0 ? (
        <div className="flex min-h-[200px] items-center justify-center rounded-lg border-2 border-dashed border-slate-300">
          <p className="text-slate-500">コースがありません</p>
        </div>
      ) : (
        <div className="space-y-3">
          {courses.map((c) => (
            <div key={c.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold text-slate-800">{c.title}</h2>
                  <p className="mt-1 text-sm text-slate-500">{c.description}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                      {levelLabel[c.level] || c.level}
                    </span>
                    <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700">
                      講師: {c.instructor || "未設定"}
                    </span>
                    <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">
                      クラス: {c.classes?.length || 0}
                    </span>
                  </div>
                </div>
                <a
                  href={`/study-plan/courses/detail/?documentId=${c.documentId}`}
                  className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  詳細
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
