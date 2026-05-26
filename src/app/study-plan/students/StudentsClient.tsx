"use client";

import { useEffect, useState } from "react";
import { getAuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const PAGE_SIZE = 25;

interface Student {
  id: number;
  documentId: string;
  firstName: string;
  lastName: string;
  grade: string;
  school: string;
  tutor?: { firstName: string; lastName: string } | null;
  studyPlans?: unknown[];
}

export default function StudentsClient() {
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Block student access
  const user = getAuthUser();
  if (user?.role_type === "student" || user?.role_type === "parent") {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">アクセス権限がありません</h2>
      </div>
    );
  }

  useEffect(() => {
    async function fetchStudents() {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/students?populate=*&pagination[page]=${page}&pagination[pageSize]=${PAGE_SIZE}`);
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        setStudents(data.data);
        setTotal(data.meta.pagination.total);
        setPageCount(data.meta.pagination.pageCount);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchStudents();
  }, [page]);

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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">生徒一覧</h2>
          <p className="mt-1 text-slate-500">全 {total} 名の生徒</p>
        </div>
      </div>
      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {students.length === 0 ? (
          <p className="p-8 text-center text-slate-500">生徒データがありません</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-4 py-3 font-medium text-slate-600">名前</th>
                  <th className="px-4 py-3 font-medium text-slate-600">学年</th>
                  <th className="hidden px-4 py-3 font-medium text-slate-600 md:table-cell">学校</th>
                  <th className="hidden px-4 py-3 font-medium text-slate-600 lg:table-cell">講師</th>
                  <th className="px-4 py-3 font-medium text-slate-600">計画数</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <a href={`/study-plan/students/detail/?documentId=${s.documentId}`} className="font-medium text-blue-600 hover:underline">
                        {s.firstName} {s.lastName}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.grade}</td>
                    <td className="hidden px-4 py-3 text-slate-600 md:table-cell">{s.school ?? "—"}</td>
                    <td className="hidden px-4 py-3 text-slate-600 lg:table-cell">
                      {s.tutor ? `${s.tutor.firstName} ${s.tutor.lastName}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.studyPlans?.length ?? 0} 件</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pageCount > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} / 全 {total} 名
          </p>
          <div className="flex gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >← 前へ</button>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`rounded-lg px-3 py-1.5 text-sm ${p === page ? "bg-blue-600 text-white" : "border border-slate-300 text-slate-600 hover:bg-slate-50"}`}
              >{p}</button>
            ))}
            <button
              onClick={() => setPage(p => Math.min(pageCount, p + 1))}
              disabled={page === pageCount}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >次へ →</button>
          </div>
        </div>
      )}
    </div>
  );
}
