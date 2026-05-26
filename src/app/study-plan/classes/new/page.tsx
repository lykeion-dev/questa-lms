"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface Course {
  id: number;
  documentId: string;
  title: string;
}
interface Tutor {
  id: number;
  name: string;
}
interface Student {
  id: number;
  firstName: string;
  lastName: string;
}

export default function NewClassClient() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [courseId, setCourseId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedTutors, setSelectedTutors] = useState<Set<number>>(new Set());
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const u = getAuthUser();
    if (!u) { window.location.href = "/study-plan/login/"; return; }
    setUser(u);
    const prefillCourse = new URLSearchParams(window.location.search).get("courseId");
    if (prefillCourse) setCourseId(prefillCourse);
    fetchData(u);
  }, []);

  async function fetchData(u: AuthUser) {
    const headers = { Authorization: `Bearer ${u.jwt}` };
    try {
      const [cRes, tRes, sRes] = await Promise.all([
        fetch(`${API_BASE}/api/courses`, { headers }),
        fetch(`${API_BASE}/api/tutor-profiles?populate=*`, { headers }),
        fetch(`${API_BASE}/api/students`, { headers }),
      ]);
      if (cRes.ok) setCourses((await cRes.json()).data || []);
      if (tRes.ok) setTutors((await tRes.json()).data || []);
      if (sRes.ok) setStudents((await sRes.json()).data || []);
    } catch { setError("データの取得に失敗"); }
  }

  async function handleSave() {
    if (!title.trim()) { setError("クラス名を入力してください"); return; }
    if (!courseId) { setError("コースを選択してください"); return; }
    if (!user) return;
    setSaving(true);
    setError("");
    try {
      const body: any = {
        title: title.trim(),
        description: description.trim(),
        course: Number(courseId),
      };
      if (selectedTutors.size > 0) body.tutors = Array.from(selectedTutors);
      if (selectedStudents.size > 0) body.students = Array.from(selectedStudents);
      const res = await fetch(`${API_BASE}/api/classes`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.jwt}` },
        body: JSON.stringify({ data: body }),
      });
      if (!res.ok) throw new Error((await res.json()).error?.message || "作成に失敗");
      window.location.href = `/study-plan/courses/detail/?documentId=${courses.find(c => c.id === Number(courseId))?.documentId || ""}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラー");
    } finally {
      setSaving(false);
    }
  }

  function toggleId(set: Set<number>, val: number): Set<number> {
    const next = new Set(set);
    if (next.has(val)) next.delete(val); else next.add(val);
    return next;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <a href="/study-plan/courses/" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">← コース一覧に戻る</a>
      <h1 className="mb-6 text-2xl font-bold text-slate-800">＋ 新規クラス</h1>

      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-slate-700">コース *</label>
          <select value={courseId} onChange={e => setCourseId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" disabled={saving}>
            <option value="">選択してください</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">クラス名 *</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="例: 月曜Aクラス" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" disabled={saving} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">説明</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" disabled={saving} />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">担当講師</label>
          <div className="mt-2 space-y-1.5">
            {tutors.map(t => (
              <label key={t.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={selectedTutors.has(t.id)} onChange={() => setSelectedTutors(toggleId(selectedTutors, t.id))} disabled={saving} />
                {t.name}
              </label>
            ))}
            {tutors.length === 0 && <p className="text-xs text-slate-400">講師が登録されていません</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">生徒</label>
          <div className="mt-2 space-y-1.5">
            {students.map(s => (
              <label key={s.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={selectedStudents.has(s.id)} onChange={() => setSelectedStudents(toggleId(selectedStudents, s.id))} disabled={saving} />
                {s.lastName} {s.firstName}
              </label>
            ))}
            {students.length === 0 && <p className="text-xs text-slate-400">生徒が登録されていません</p>}
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <button onClick={handleSave} disabled={saving} className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-blue-400">
            {saving ? "保存中..." : "保存"}
          </button>
        </div>
      </div>
    </div>
  );
}
