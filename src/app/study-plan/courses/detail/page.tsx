"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface CourseDetailClientProps {}

export default function CourseDetailClient() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setDocumentId(new URLSearchParams(window.location.search).get("documentId"));
    const u = getAuthUser();
    if (!u) { window.location.href = "/study-plan/login/"; return; }
    setUser(u);
  }, []);

  useEffect(() => {
    if (!documentId || !user) return;
    fetchCourse();
  }, [documentId, user]);

  async function fetchCourse() {
    try {
      const res = await fetch(
        `${API_BASE}/api/courses/${documentId}?populate[classes][populate]=*&populate[image]=*`,
        { headers: { Authorization: `Bearer ${user!.jwt}` } }
      );
      if (!res.ok) throw new Error("Not found");
      setCourse((await res.json()).data);
    } catch {
      setCourse(null);
    } finally {
      setLoading(false);
    }
  }

  const levelLabel: Record<string, string> = {
    beginner: "初級", intermediate: "中級", advanced: "上級",
  };

  if (documentId === null) return <p className="py-8 text-center text-slate-500">読み込み中...</p>;
  if (loading) return <div className="flex min-h-[200px] items-center justify-center"><p className="text-slate-500">読み込み中...</p></div>;
  if (!course) return <div className="flex min-h-[200px] items-center justify-center"><p className="text-red-600">コースが見つかりません</p></div>;

  const classes = course.classes || [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <a href="/study-plan/courses/" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">← コース一覧に戻る</a>

      <h1 className="mb-2 text-2xl font-bold text-slate-800">{course.title}</h1>
      <div className="mb-6 flex flex-wrap gap-2">
        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">{levelLabel[course.level] || course.level}</span>
        <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700">講師: {course.instructor || "未設定"}</span>
        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">クラス: {classes.length}</span>
      </div>
      <p className="mb-8 text-slate-600">{course.description}</p>

      {/* Classes list */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800">📚 クラス</h2>
        <a href={`/study-plan/classes/new/?courseId=${documentId}`} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          ＋ クラスを作成
        </a>
      </div>

      {classes.length === 0 ? (
        <div className="mt-4 flex min-h-[120px] items-center justify-center rounded-lg border-2 border-dashed border-slate-300">
          <p className="text-slate-500">このコースにクラスはまだありません</p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {classes.map((cls: any) => (
            <div key={cls.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-slate-800">{cls.title}</h3>
                <p className="text-xs text-slate-500">
                  生徒: {cls.students?.length || 0}名 • 講師: {cls.tutors?.length || 0}名 • 授業: {cls.lessons?.length || 0}
                </p>
              </div>
              <div className="flex gap-2">
                <a href={`/study-plan/classes/detail/edit/?documentId=${cls.documentId}`} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
                  編集
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
