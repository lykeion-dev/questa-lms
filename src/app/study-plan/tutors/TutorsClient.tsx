"use client";

import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Tutor {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  subjects: string;
  students?: unknown[];
}

export default function TutorsClient() {
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchTutors() {
      try {
        const res = await fetch(`${API_BASE}/api/tutors?populate=*`);
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        setTutors(data.data);
        setTotal(data.meta.pagination.total);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchTutors();
  }, []);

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
      <div>
        <h2 className="text-2xl font-bold text-slate-800">講師一覧</h2>
        <p className="mt-1 text-slate-500">全 {total} 名の講師</p>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tutors.length === 0 ? (
          <p className="col-span-full text-center text-slate-500">講師データがありません</p>
        ) : (
          tutors.map((t) => (
            <div key={t.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 text-lg font-bold text-purple-600">
                  {t.firstName.charAt(0)}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">{t.firstName} {t.lastName}</h3>
                  <p className="text-xs text-slate-500">{t.email}</p>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">担当科目</p>
                <p className="mt-1 text-sm text-slate-600">{t.subjects}</p>
              </div>
              <div className="mt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">担当生徒</p>
                <p className="mt-1 text-sm text-slate-600">{t.students?.length ?? 0} 名</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
