"use client";

import { useEffect, useRef, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface UserRow {
  id: number;
  documentId: string;
  username: string;
  email: string;
  role_type: string | null;
  school_name?: string | null;
  grade?: string | null;
  address?: string | null;
  phone?: string | null;
  scope_students?: UserRow[];
  scope_my_tutors?: UserRow[];
  scope_tutors?: UserRow[];
  scope_admins?: UserRow[];
  parent?: Pick<UserRow, "id" | "username"> | null;
  children?: Pick<UserRow, "id" | "username">[];
}

export default function AdminDashboardPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<number | null>(null);
  const [assigningTutor, setAssigningTutor] = useState<number | null>(null);
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  const [scopeSaving, setScopeSaving] = useState(false);
  const [editingUser, setEditingUser] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ school_name: "", grade: "", address: "", phone: "", parent: 0 });
  const [editSaving, setEditSaving] = useState(false);
  const scopeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (assigningTutor !== null && scopeRef.current) {
      scopeRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [assigningTutor]);

  useEffect(() => {
    const u = getAuthUser();
    setUser(u);
    if (u?.role_type !== "admin" && u?.role_type !== "tutor") {
      setLoading(false);
      return;
    }
    fetchUsers(u);
  }, []);

  async function fetchUsers(u: AuthUser) {
    try {
      const res = await fetch(`${API_BASE}/api/users?populate[scope_students]=*&populate[scope_my_tutors]=*&populate[scope_tutors]=*&populate[scope_admins]=*&populate[parent]=*&populate[children]=*`, {
        headers: { Authorization: `Bearer ${u.jwt}` },
      });
      if (!res.ok) throw new Error("ユーザー一覧の取得に失敗しました");
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラー");
    } finally {
      setLoading(false);
    }
  }

  async function handleRoleChange(userId: number, newRole: string) {
    if (!user) return;
    setSaving(userId);
    try {
      const res = await fetch(`${API_BASE}/api/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({ role_type: newRole }),
      });
      if (!res.ok) throw new Error("ロール変更に失敗しました");
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role_type: newRole } : u))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "エラー");
    } finally {
      setSaving(null);
    }
  }

  function handleAssignStudents(tutorId: number) {
    setAssigningTutor(tutorId);
    const tutor = users.find(u => u.id === tutorId);
    const currentStudents = new Set((tutor?.scope_students ?? []).map(s => s.id));
    setSelectedStudents(currentStudents);
  }

  async function handleSaveScope() {
    if (!user || assigningTutor === null) return;
    setScopeSaving(true);
    try {
      const studentIds = Array.from(selectedStudents);
      // Update tutor's scope_students
      const res = await fetch(`${API_BASE}/api/users/${assigningTutor}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({ scope_students: studentIds }),
      });
      if (!res.ok) throw new Error("担当の保存に失敗しました");
      // Refresh users
      await fetchUsers(user);
      setAssigningTutor(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "エラー");
    } finally {
      setScopeSaving(false);
    }
  }

  function openEditUser(u: UserRow) {
    setEditingUser(u.id);
    setEditForm({
      school_name: u.school_name || "",
      grade: u.grade || "",
      address: u.address || "",
      phone: u.phone || "",
      parent: u.parent?.id ?? 0,
    });
  }

  async function handleSaveEdit() {
    if (!user || editingUser === null) return;
    setEditSaving(true);
    try {
      const body: Record<string, unknown> = {
        school_name: editForm.school_name || null,
        grade: editForm.grade || null,
        address: editForm.address || null,
        phone: editForm.phone || null,
      };
      if (editForm.parent) body.parent = editForm.parent;
      const res = await fetch(`${API_BASE}/api/users/${editingUser}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.jwt}` },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("保存に失敗しました");
      await fetchUsers(user);
      setEditingUser(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "エラー");
    } finally {
      setEditSaving(false);
    }
  }

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (!user || (user.role_type !== "admin" && user.role_type !== "tutor")) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">アクセス権限がありません</h2>
        <p className="mt-2 text-sm text-red-600">このページは管理者・講師のみアクセスできます。</p>
        <a href="/study-plan/" className="mt-4 inline-block text-blue-600 hover:underline">ダッシュボードに戻る</a>
      </div>
    );
  }

  const roleLabels: Record<string, string> = {
    student: "生徒",
    tutor: "講師",
    parent: "保護者",
    admin: "管理者",
  };

  const tutors = users.filter((u) => u.role_type === "tutor");
  const students = users.filter((u) => u.role_type === "student");
  const parents = users.filter((u) => u.role_type === "parent");
  const admins = users.filter((u) => u.role_type === "admin");

  return (
    <div>
      <a href="/study-plan/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        ← ダッシュボードに戻る
      </a>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-800">⚙️ 管理画面</h2>
        <p className="mt-1 text-sm text-slate-500">ユーザー管理とスコープ設定</p>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "管理者", count: admins.length, color: "bg-purple-100 text-purple-700" },
          { label: "講師", count: tutors.length, color: "bg-blue-100 text-blue-700" },
          { label: "生徒", count: students.length, color: "bg-green-100 text-green-700" },
          { label: "保護者", count: parents.length, color: "bg-amber-100 text-amber-700" },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-slate-200 bg-white p-4 text-center shadow-sm">
            <p className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${s.color}`}>{s.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">{s.count}</p>
          </div>
        ))}
      </div>

      {/* Scope Management */}
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4 shadow-sm" ref={scopeRef}>
        <h3 className="text-lg font-semibold text-slate-800">🔗 担当割り当て</h3>
        <p className="mt-1 text-sm text-slate-500">講師に生徒を割り当てます</p>
        {assigningTutor !== null && (
          <div id="scope-panel" className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <h4 className="font-medium text-blue-800">{users.find(u => u.id === assigningTutor)?.username} の担当生徒</h4>
            <div className="mt-3 space-y-2">
              {students.map(s => (
                <label key={s.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedStudents.has(s.id)}
                    onChange={() => {
                      const next = new Set(selectedStudents);
                      if (next.has(s.id)) next.delete(s.id); else next.add(s.id);
                      setSelectedStudents(next);
                    }}
                  />
                  <span className="text-sm">{s.username} ({s.email})</span>
                </label>
              ))}
              {students.length === 0 && <p className="text-sm text-slate-500">生徒がいません</p>}
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={handleSaveScope} disabled={scopeSaving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-blue-400">
                {scopeSaving ? "保存中..." : "保存"}
              </button>
              <button onClick={() => setAssigningTutor(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">
                キャンセル
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User management table */}
      <div className="mt-6 rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <h3 className="text-lg font-semibold text-slate-800">👥 ユーザー一覧</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-500">ユーザー名</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500">メール</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500">ロール</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500">学校</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500">学年</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500">担当</th>
                {user.role_type === "admin" && (
                  <th className="px-4 py-3 text-left font-medium text-slate-500">操作</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <>
                <tr key={u.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => editingUser === u.id ? setEditingUser(null) : openEditUser(u)}>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {u.username}
                    {editingUser === u.id && <span className="ml-1 text-xs text-blue-500">▼</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      u.role_type === "admin" ? "bg-purple-100 text-purple-700" :
                      u.role_type === "tutor" ? "bg-blue-100 text-blue-700" :
                      u.role_type === "parent" ? "bg-amber-100 text-amber-700" :
                      "bg-green-100 text-green-700"
                    }`}>
                      {roleLabels[u.role_type ?? "student"] ?? "生徒"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500">{u.school_name || "—"}</td>
                  <td className="px-4 py-3 text-sm text-slate-500">{u.grade || "—"}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {u.role_type === "tutor" && u.scope_students && u.scope_students.length > 0 && (
                      <span>{u.scope_students.map(s => s.username).join(", ")}</span>
                    )}
                    {u.role_type === "student" && u.scope_my_tutors && u.scope_my_tutors.length > 0 && (
                      <span>講師: {u.scope_my_tutors.map(t => t.username).join(", ")}</span>
                    )}
                    {u.role_type === "tutor" && (!u.scope_students || u.scope_students.length === 0) && (
                      <button onClick={(e) => { e.stopPropagation(); handleAssignStudents(u.id); }} className="text-blue-600 hover:underline">生徒を割り当て</button>
                    )}
                    {u.role_type === "tutor" && u.scope_students && u.scope_students.length > 0 && (
                      <button onClick={(e) => { e.stopPropagation(); handleAssignStudents(u.id); }} className="ml-2 text-blue-600 hover:underline">編集</button>
                    )}
                  </td>
                  {user.role_type === "admin" && u.id !== user.id && (
                    <td className="px-4 py-3">
                      <select
                        value={u.role_type ?? "student"}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        disabled={saving === u.id}
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                      >
                        <option value="student">生徒</option>
                        <option value="tutor">講師</option>
                        <option value="parent">保護者</option>
                        <option value="admin">管理者</option>
                      </select>
                    </td>
                  )}
                </tr>
                {editingUser === u.id && (
                  <tr key={`${u.id}-edit`}>
                    <td colSpan={user.role_type === "admin" ? 7 : 6} className="bg-slate-50 px-6 py-4">
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-500">学校名</label>
                          <input type="text" value={editForm.school_name} onChange={e => setEditForm({...editForm, school_name: e.target.value})} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500">学年</label>
                          <input type="text" value={editForm.grade} onChange={e => setEditForm({...editForm, grade: e.target.value})} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500">連絡先</label>
                          <input type="text" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-500">住所</label>
                          <input type="text" value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm" />
                        </div>
                        {u.role_type === "student" && parents.length > 0 && (
                          <div>
                            <label className="block text-xs font-medium text-slate-500">保護者</label>
                            <select value={editForm.parent} onChange={e => setEditForm({...editForm, parent: parseInt(e.target.value)})} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm">
                              <option value={0}>— 未設定 —</option>
                              {parents.map(p => <option key={p.id} value={p.id}>{p.username}</option>)}
                            </select>
                          </div>
                        )}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button onClick={e => { e.stopPropagation(); handleSaveEdit(); }} disabled={editSaving} className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:bg-blue-400">{editSaving ? "保存中..." : "保存"}</button>
                        <button onClick={e => { e.stopPropagation(); setEditingUser(null); }} className="rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100">キャンセル</button>
                      </div>
                    </td>
                  </tr>
                )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
