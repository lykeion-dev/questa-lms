"use client";

import { useEffect, useState } from "react";
import { getAuthUser, authFetch } from "@/lib/study-plan-auth";
import type { StudyPlan, StrapiMeta, StudyPlanItem, TutorComment, StudentComment } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

type StudyPlanWithMeta = StudyPlan & StrapiMeta;
type StudyPlanItemWithMeta = StudyPlanItem & StrapiMeta;

const statusLabels: Record<string, string> = {
  draft: "下書き",
  active: "進行中",
  completed: "完了",
};

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  active: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
};

const itemStatusLabels: Record<string, string> = {
  pending: "未着手",
  in_progress: "進行中",
  completed: "完了",
  skipped: "スキップ",
};

const itemStatusColors: Record<string, string> = {
  pending: "bg-slate-100 text-slate-700",
  in_progress: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  skipped: "bg-amber-100 text-amber-700",
};

export default function PlanDetailClient({ id }: { id: string }) {
  const [plan, setPlan] = useState<StudyPlanWithMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [newTutorComment, setNewTutorComment] = useState("");
  const [newStudentComment, setNewStudentComment] = useState("");
  const [itemStatuses, setItemStatuses] = useState<Record<number, string>>({});
  const [itemNotes, setItemNotes] = useState<Record<number, string>>({});
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    const user = getAuthUser();
    setRole(user?.role_type ?? null);
  }, []);

  useEffect(() => {
    async function fetchPlan() {
      try {
        const res = await fetch(
          `${API_BASE}/api/study-plans/${id}?populate=items&populate=tutorComments&populate=studentComments&populate=student&populate=images`
        );
        if (!res.ok) throw new Error("Not found");
        const json = await res.json();
        setPlan(json.data);
        // Initialize item statuses
        const statuses: Record<number, string> = {};
        const notes: Record<number, string> = {};
        (json.data.items ?? []).forEach((item: StudyPlanItemWithMeta) => {
          statuses[item.id] = item.status;
          notes[item.id] = item.studentNote ?? "";
        });
        setItemStatuses(statuses);
        setItemNotes(notes);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchPlan();
  }, [id]);

  async function handleConfirmCompletion() {
    if (!plan?.documentId) return;
    if (!confirm("このプランを完了として確認しますか？")) return;
    setConfirming(true);
    try {
      const res = await authFetch(`/study-plans/${plan.documentId}`, {
        method: "PUT",
        body: JSON.stringify({
          data: {
            status: "completed",
            completionConfirmedAt: new Date().toISOString(),
          },
        }),
      });
      if (!res.ok) throw new Error("完了確認に失敗しました");
      const json = await res.json();
      setPlan(json.data);
    } catch (err) {
      alert(err instanceof Error ? err.message : "完了確認に失敗しました");
    } finally {
      setConfirming(false);
    }
  }

  async function handleAddTutorComment() {
    if (!plan?.documentId || !newTutorComment.trim()) return;
    try {
      // Send full component array with __component on each item
      const existing = (plan.tutorComments ?? []).map((c: TutorComment) => ({
        id: c.id,
        text: c.text,
        createdAt: c.createdAt,
      }));
      const updated = [
        ...existing,
        {
          text: newTutorComment.trim(),
          createdAt: new Date().toISOString(),
        },
      ];
      const res = await authFetch(`/study-plans/${plan.documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { tutorComments: updated } }),
      });
      if (!res.ok) throw new Error("コメント投稿に失敗しました");
      // Re-fetch to get populated comments
      const refetch = await fetch(
        `${API_BASE}/api/study-plans/${plan.documentId}?populate=items&populate=tutorComments&populate=studentComments&populate=student&populate=images`
      );
      if (refetch.ok) setPlan((await refetch.json()).data);
      setNewTutorComment("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "コメント投稿に失敗しました");
    }
  }

  async function handleAddStudentComment() {
    if (!plan?.documentId || !newStudentComment.trim()) return;
    try {
      // Send full component array with __component on each item
      const existing = (plan.studentComments ?? []).map((c: StudentComment) => ({
        id: c.id,
        text: c.text,
        createdAt: c.createdAt,
      }));
      const updated = [
        ...existing,
        {
          text: newStudentComment.trim(),
          createdAt: new Date().toISOString(),
        },
      ];
      const res = await authFetch(`/study-plans/${plan.documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { studentComments: updated } }),
      });
      if (!res.ok) throw new Error("コメント投稿に失敗しました");
      // Re-fetch to get populated comments
      const refetch = await fetch(
        `${API_BASE}/api/study-plans/${plan.documentId}?populate=items&populate=tutorComments&populate=studentComments&populate=student&populate=images`
      );
      if (refetch.ok) setPlan((await refetch.json()).data);
      setNewStudentComment("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "コメント投稿に失敗しました");
    }
  }

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    if (!plan?.documentId || !e.target.files?.length) return;
    const user = getAuthUser();
    if (!user) return;
    setUploadingImage(true);
    try {
      // Upload file to Strapi
      const formData = new FormData();
      Array.from(e.target.files).forEach((f) => formData.append("files", f));
      const uploadRes = await fetch(`${API_BASE}/api/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${user.jwt}` },
        body: formData,
      });
      if (!uploadRes.ok) throw new Error("画像アップロードに失敗しました");
      const uploaded = await uploadRes.json();
      // Append to images component array
      const existing = (plan.images ?? []).map((img: { id: number; image: { id: number }; caption?: string; uploadedBy?: { id: number }; createdAt?: string }) => ({
        id: img.id,
        image: img.image.id,
        caption: img.caption,
        uploadedBy: img.uploadedBy?.id,
        createdAt: img.createdAt,
      }));
      const updated = [
        ...existing,
        ...uploaded.map((f: { id: number }) => ({
          image: f.id,
          uploadedBy: user.id,
          createdAt: new Date().toISOString(),
        })),
      ];
      const res = await authFetch(`/study-plans/${plan.documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { images: updated } }),
      });
      if (!res.ok) throw new Error("画像の保存に失敗しました");
      // Re-fetch
      const refetch = await fetch(
        `${API_BASE}/api/study-plans/${plan.documentId}?populate=items&populate=tutorComments&populate=studentComments&populate=student&populate=images`
      );
      if (refetch.ok) setPlan((await refetch.json()).data);
    } catch (err) {
      alert(err instanceof Error ? err.message : "画像アップロードに失敗しました");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleItemStatusChange(itemId: number, newStatus: string) {
    const documentId = plan?.items?.find((i) => i.id === itemId)?.documentId;
    if (!documentId) return;
    try {
      const updateData: Record<string, unknown> = { status: newStatus };
      if (newStatus === "completed") {
        updateData.completedAt = new Date().toISOString();
      }
      const res = await authFetch(`/study-plan-items/${documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: updateData }),
      });
      if (!res.ok) throw new Error("状態更新に失敗しました");
      setItemStatuses((prev) => ({ ...prev, [itemId]: newStatus }));
      // Refresh plan to get updated counts
      const planRes = await fetch(
        `${API_BASE}/api/study-plans/${id}?populate=items&populate=tutorComments&populate=studentComments&populate=student&populate=images`
      );
      if (planRes.ok) {
        const json = await planRes.json();
        setPlan(json.data);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "状態更新に失敗しました");
    }
  }

  async function handleItemNoteSave(itemId: number) {
    const documentId = plan?.items?.find((i) => i.id === itemId)?.documentId;
    if (!documentId) return;
    try {
      const res = await authFetch(`/study-plan-items/${documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { studentNote: itemNotes[itemId] || null } }),
      });
      if (!res.ok) throw new Error("メモ保存に失敗しました");
      alert("メモを保存しました");
    } catch (err) {
      alert(err instanceof Error ? err.message : "メモ保存に失敗しました");
    }
  }

  if (loading) return <p className="p-8 text-center text-slate-500">読み込み中...</p>;

  if (error || !plan) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">学習計画が見つかりません</h2>
        <p className="mt-2 text-sm text-red-600">指定された学習計画が存在しないか、Strapiサーバーが起動していません。</p>
      </div>
    );
  }

  const items: StudyPlanItemWithMeta[] = plan.items ?? [];
  const completedCount = items.filter((i) => i.status === "completed").length;
  const progress = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;
  const isTutor = role === "tutor" || role === "admin";
  const isStudent = role === "student";

  return (
    <div>
      <a href="/study-plan/plans/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        ← 学習計画一覧に戻る
      </a>

      {/* Plan header */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">{plan.title}</h2>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
              <span>👨‍🎓 生徒: {plan.student ? `${plan.student.firstName} ${plan.student.lastName}` : "—"}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${statusColors[plan.status] ?? "bg-slate-100 text-slate-700"}`}>
              {statusLabels[plan.status] ?? plan.status}
            </span>
            {isTutor && plan.status !== "completed" && (
              <button
                onClick={handleConfirmCompletion}
                disabled={confirming}
                className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:bg-green-400"
              >
                {confirming ? "確認中..." : "📋 完了確認"}
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-6 text-sm text-slate-600">
          <div>
            <span className="font-medium">週開始日:</span> {plan.weekStart}
          </div>
          {plan.completionConfirmedAt && (
            <div className="text-green-600">
              <span className="font-medium">完了確認日:</span>{" "}
              {new Date(plan.completionConfirmedAt).toLocaleDateString("ja-JP")}
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-600">進捗</span>
            <span className="text-slate-500">
              {completedCount} / {items.length} 完了 ({progress}%)
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200">
            <div className="h-2.5 rounded-full bg-blue-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {/* Study plan items */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-slate-800">学習項目</h3>
        {items.length === 0 ? (
          <p className="mt-4 text-center text-slate-500">学習項目はまだありません</p>
        ) : (
          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className={`rounded-lg border p-4 shadow-sm ${
                  item.status === "completed" ? "border-green-200 bg-green-50" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{item.status === "completed" ? "✅" : "⬜"}</span>
                    <div>
                      <h4 className="font-medium text-slate-800">{item.subject}</h4>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                        <span>⏱️ {item.estimatedMinutes}分</span>
                        {item.dueDate && <span>📅 {item.dueDate}</span>}
                        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${itemStatusColors[item.status] ?? "bg-slate-100 text-slate-700"}`}>
                          {itemStatusLabels[item.status] ?? item.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  {/* Status change for students */}
                  {isStudent && (
                    <select
                      value={itemStatuses[item.id] ?? item.status}
                      onChange={(e) => handleItemStatusChange(item.id, e.target.value)}
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="pending">未着手</option>
                      <option value="in_progress">進行中</option>
                      <option value="completed">完了</option>
                      <option value="skipped">スキップ</option>
                    </select>
                  )}
                </div>
                {item.task && <p className="mt-2 ml-8 text-sm text-slate-600">💬 {item.task}</p>}

                {/* Student note */}
                {isStudent && (
                  <div className="mt-3 ml-8">
                    <label className="block text-xs font-medium text-slate-600">完了メモ</label>
                    <div className="mt-1 flex gap-2">
                      <textarea
                        value={itemNotes[item.id] ?? ""}
                        onChange={(e) => setItemNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        rows={2}
                        className="flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder="工夫した点、難しかった点など"
                      />
                      <button
                        onClick={() => handleItemNoteSave(item.id)}
                        className="self-end rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        保存
                      </button>
                    </div>
                  </div>
                )}
                {item.studentNote && !isStudent && (
                  <div className="mt-2 ml-8 rounded-md bg-blue-50 p-2 text-sm text-blue-800">
                    📝 生徒メモ: {item.studentNote}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Comments section */}
      <div className="mt-8 space-y-6">
        {/* Images section */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">🖼️ 画像</h3>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {(plan.images ?? []).map((img: { id: number; image: { url: string; alternativeText?: string }; caption?: string }, i: number) => (
              <div key={i} className="group relative overflow-hidden rounded-lg border border-slate-200">
                <img
                  src={`${API_BASE}${img.image.url}`}
                  alt={img.caption || img.image.alternativeText || ""}
                  className="h-32 w-full object-cover"
                />
                {img.caption && <p className="p-1 text-xs text-slate-500">{img.caption}</p>}
                <a
                  href={`${API_BASE}${img.image.url}`}
                  download
                  className="absolute right-1 top-1 rounded bg-black/50 px-1.5 py-0.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100"
                >
                  ⬇
                </a>
              </div>
            ))}
          </div>
          {(role === "tutor" || role === "admin") && (
            <div className="mt-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                {uploadingImage ? "アップロード中..." : "📷 画像を追加"}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  multiple
                  onChange={handleUploadImage}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </div>

        {/* Tutor comments */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">👨‍🏫 講師コメント</h3>
          <div className="mt-4 space-y-3">
            {(plan.tutorComments ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">まだコメントはありません</p>
            ) : (
              (plan.tutorComments ?? []).map((c: TutorComment, i: number) => (
                <div key={i} className="rounded-md bg-slate-50 p-3">
                  <p className="text-sm text-slate-700">{c.text}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {c.createdAt ? new Date(c.createdAt).toLocaleString("ja-JP") : ""}
                  </p>
                </div>
              ))
            )}
          </div>
          {isTutor && (
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={newTutorComment}
                onChange={(e) => setNewTutorComment(e.target.value)}
                placeholder="コメントを入力..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                onClick={handleAddTutorComment}
                disabled={!newTutorComment.trim()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-blue-400"
              >
                投稿
              </button>
            </div>
          )}
        </div>

        {/* Student comments */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800">👨‍🎓 生徒コメント</h3>
          <div className="mt-4 space-y-3">
            {(plan.studentComments ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">まだコメントはありません</p>
            ) : (
              (plan.studentComments ?? []).map((c: StudentComment, i: number) => (
                <div key={i} className="rounded-md bg-blue-50 p-3">
                  <p className="text-sm text-slate-700">{c.text}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {c.createdAt ? new Date(c.createdAt).toLocaleString("ja-JP") : ""}
                  </p>
                </div>
              ))
            )}
          </div>
          {isStudent && (
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={newStudentComment}
                onChange={(e) => setNewStudentComment(e.target.value)}
                placeholder="質問や報告を入力..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                onClick={handleAddStudentComment}
                disabled={!newStudentComment.trim()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-blue-400"
              >
                投稿
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
