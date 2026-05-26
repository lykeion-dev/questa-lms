"use client";

import { useEffect, useState } from "react";

export default function AssignmentDetailPage() {
  const [documentId, setDocumentId] = useState<string | null>(null);

  useEffect(() => {
    setDocumentId(new URLSearchParams(window.location.search).get("documentId"));
  }, []);

  if (documentId === null) return <p className="py-8 text-center text-slate-500">読み込み中...</p>;

  if (!documentId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">課題IDが指定されていません</h2>
        <p className="mt-2 text-sm text-red-600">
          URLに ?documentId= パラメータを指定してください。
        </p>
      </div>
    );
  }

  return <AssignmentDetailClient documentId={documentId} />;
}

// Import in same file to avoid circular issues
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";
import type { Assignment, StrapiMeta } from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

type AssignmentWithMeta = Assignment & StrapiMeta;

const statusLabels: Record<string, string> = {
  assigned: "未提出",
  submitted: "提出済",
  reviewed: "添削済",
  completed: "完了",
};

const statusColors: Record<string, string> = {
  assigned: "bg-amber-100 text-amber-700",
  submitted: "bg-blue-100 text-blue-700",
  reviewed: "bg-purple-100 text-purple-700",
  completed: "bg-green-100 text-green-700",
};

function AssignmentDetailClient({ documentId }: { documentId: string }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [assignment, setAssignment] = useState<AssignmentWithMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [submissionText, setSubmissionText] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newComment, setNewComment] = useState("");

  useEffect(() => {
    setUser(getAuthUser());
  }, []);

  useEffect(() => {
    async function fetchAssignment() {
      try {
        const res = await fetch(`${API_BASE}/api/assignments/${documentId}?populate[student][populate]=*&populate[tutor][populate]=*&populate[images][populate]=*&populate[comments][populate]=*`);
        if (!res.ok) throw new Error("Not found");
        const json = await res.json();
        setAssignment(json.data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchAssignment();
  }, [documentId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !assignment) return;
    setSubmitting(true);
    setActionError("");

    try {
      const res = await fetch(`${API_BASE}/api/assignments/${documentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({
          data: {
            submission: submissionText,
            submittedAt: new Date().toISOString(),
            status: "submitted",
          },
        }),
      });
      if (!res.ok) throw new Error("提出に失敗しました");
      const json = await res.json();
      setAssignment(json.data);
      setSubmissionText("");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !assignment) return;
    setSubmitting(true);
    setActionError("");

    try {
      const res = await fetch(`${API_BASE}/api/assignments/${documentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({
          data: {
            reviewNotes: reviewText,
            reviewedAt: new Date().toISOString(),
            status: "reviewed",
          },
        }),
      });
      if (!res.ok) throw new Error("添削に失敗しました");
      const json = await res.json();
      setAssignment(json.data);
      setReviewText("");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleComplete() {
    if (!user || !assignment) return;
    setSubmitting(true);
    setActionError("");

    try {
      const res = await fetch(`${API_BASE}/api/assignments/${documentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({
          data: {
            completionConfirmedAt: new Date().toISOString(),
            status: "completed",
          },
        }),
      });
      if (!res.ok) throw new Error("完了確認に失敗しました");
      const json = await res.json();
      setAssignment(json.data);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setSubmitting(false);
    }
  }

  async function refreshAssignment() {
    const res = await fetch(`${API_BASE}/api/assignments/${documentId}?populate[student][populate]=*&populate[tutor][populate]=*&populate[images][populate]=*&populate[comments][populate]=*`);
    if (res.ok) setAssignment((await res.json()).data);
  }

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files?.length) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      Array.from(e.target.files).forEach((f) => formData.append("files", f));
      const uploadRes = await fetch(`${API_BASE}/api/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${user!.jwt}` },
        body: formData,
      });
      if (!uploadRes.ok) throw new Error("画像アップロードに失敗しました");
      const uploaded = await uploadRes.json();
      const existing = (assignment!.images ?? []).map((img: { id: number; image: { id: number }; caption?: string; uploadedBy?: { id: number }; createdAt?: string }) => ({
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
          uploadedBy: user!.id,
          createdAt: new Date().toISOString(),
        })),
      ];
      const res = await fetch(`${API_BASE}/api/assignments/${documentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user!.jwt}` },
        body: JSON.stringify({ data: { images: updated } }),
      });
      if (!res.ok) throw new Error("画像の保存に失敗しました");
      await refreshAssignment();
    } catch (err) {
      alert(err instanceof Error ? err.message : "画像アップロードに失敗しました");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleAddComment() {
    if (!newComment.trim()) return;
    try {
      const existing = (assignment!.comments ?? []).map((c: { id: number; text: string; createdAt?: string }) => ({
        id: c.id, text: c.text, createdAt: c.createdAt,
      }));
      const updated = [...existing, { text: newComment.trim(), createdAt: new Date().toISOString() }];
      const res = await fetch(`${API_BASE}/api/assignments/${documentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user!.jwt}` },
        body: JSON.stringify({ data: { comments: updated } }),
      });
      if (!res.ok) throw new Error("コメント投稿に失敗しました");
      await refreshAssignment();
      setNewComment("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "コメント投稿に失敗しました");
    }
  }

  if (loading) return <p className="py-8 text-center text-slate-500">読み込み中...</p>;

  if (error || !assignment) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">課題が見つかりません</h2>
        <p className="mt-2 text-sm text-red-600">
          指定された課題データが存在しないか、サーバーが起動していません。
        </p>
      </div>
    );
  }

  const isTutor = user?.role_type === "tutor" || user?.role_type === "admin";
  const isStudent = user?.role_type === "student";
  const isOverdue = assignment.dueDate && new Date(assignment.dueDate) < new Date() && assignment.status === "assigned";

  return (
    <div>
      <a
        href="/study-plan/assignments/"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        ← 課題一覧に戻る
      </a>

      {/* Header */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">{assignment.title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
              {assignment.subject && <span>📖 {assignment.subject}</span>}
              {assignment.maxScore != null && <span>🎯 {assignment.maxScore}点</span>}
              {assignment.tutor && (
                <span>👨‍🏫 {assignment.tutor.firstName} {assignment.tutor.lastName}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {assignment.dueDate && (
              <span className={`rounded-lg px-3 py-1.5 text-sm font-medium ${isOverdue ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}`}>
                期限: {assignment.dueDate} {isOverdue && "⚠️"}
              </span>
            )}
            <span className={`rounded-lg px-3 py-1.5 text-sm font-medium ${statusColors[assignment.status]}`}>
              {statusLabels[assignment.status]}
            </span>
          </div>
        </div>

        {assignment.student && (
          <p className="mt-3 text-sm text-slate-500">
            対象生徒: {assignment.student.firstName} {assignment.student.lastName} ({assignment.student.grade})
          </p>
        )}
      </div>

      {/* Description */}
      {assignment.description && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">課題内容</h3>
          <div className="mt-3 whitespace-pre-wrap text-slate-700">{assignment.description}</div>
        </div>
      )}

      {/* Images */}
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800">🖼️ 画像</h3>
        {(assignment.images ?? []).length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
{(assignment.images as { id: number; image: { url: string; alternativeText?: string; mime?: string; name?: string; size?: number }; caption?: string }[]).map((img, i) => {
              const isImage = img.image.mime?.startsWith("image/");
              return (
                <div key={i} className="group relative overflow-hidden rounded-lg border border-slate-200">
                  {isImage ? (
                    <img src={`${API_BASE}${img.image.url}`} alt={img.caption || img.image.alternativeText || ""} className="h-32 w-full object-cover" />
                  ) : (
                    <div className="flex h-32 w-full flex-col items-center justify-center bg-slate-100 p-3">
                      <span className="text-3xl">📄</span>
                      <p className="mt-1 max-w-full truncate text-xs font-medium text-slate-700">{img.image.name || "ファイル"}</p>
                      {img.image.size != null && (
                        <p className="text-xs text-slate-400">{(img.image.size / 1024).toFixed(1)} KB</p>
                      )}
                    </div>
                  )}
                  {img.caption && <p className="p-1 text-xs text-slate-500">{img.caption}</p>}
                  <a href={`${API_BASE}${img.image.url}`} target="_blank" download className="absolute right-1 top-1 rounded bg-black/50 px-1.5 py-0.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">⬇</a>
                </div>
              );
            })}
          </div>
        )}
        {(isTutor || isStudent) && (
          <div className="mt-4">
            <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white ${uploadingImage ? "bg-blue-400" : "bg-blue-600 hover:bg-blue-700"}`}>
              {uploadingImage ? "アップロード中..." : "📷 画像を追加"}
              <input type="file" accept="image/*,.pdf" multiple onChange={handleUploadImage} disabled={uploadingImage} className="hidden" />
            </label>
          </div>
        )}
      </div>

      {/* Comments */}
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800">💬 コメント</h3>
        <div className="mt-4 space-y-3">
          {(assignment.comments ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">まだコメントはありません</p>
          ) : (
            (assignment.comments as { id: number; text: string; createdAt?: string }[]).map((c, i) => (
              <div key={i} className="rounded-md bg-slate-50 p-3">
                <p className="text-sm text-slate-700">{c.text}</p>
                {c.createdAt && <p className="mt-1 text-xs text-slate-400">{new Date(c.createdAt).toLocaleString("ja-JP")}</p>}
              </div>
            ))
          )}
        </div>
        {(isTutor || isStudent) && (
          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="コメントを入力..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              onClick={handleAddComment}
              disabled={!newComment.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-blue-300"
            >
              投稿
            </button>
          </div>
        )}
      </div>

      {/* Submission (student view) */}
      {isStudent && assignment.status === "assigned" && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">回答を提出</h3>
          <form onSubmit={handleSubmit} className="mt-3 space-y-4">
            {actionError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{actionError}</div>
            )}
            <textarea
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              required
              rows={6}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="回答を入力してください..."
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
            >
              {submitting ? "提出中..." : "提出する"}
            </button>
          </form>
        </div>
      )}

      {/* Submission content (when submitted/reviewed/completed) */}
      {assignment.submission && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            提出内容
            {assignment.submittedAt && (
              <span className="ml-2 font-normal normal-case text-slate-400">
                — {new Date(assignment.submittedAt).toLocaleString("ja-JP")}
              </span>
            )}
          </h3>
          <div className="mt-3 whitespace-pre-wrap text-slate-700">{assignment.submission}</div>
        </div>
      )}

      {/* Review (tutor view) */}
      {isTutor && (assignment.status === "submitted" || assignment.status === "reviewed") && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">添削・コメント</h3>
          <form onSubmit={handleReview} className="mt-3 space-y-4">
            {actionError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{actionError}</div>
            )}
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder={assignment.reviewNotes ? "添削を編集..." : "添削・コメントを入力..."}
              defaultValue={assignment.reviewNotes ?? ""}
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-700 disabled:bg-purple-400"
              >
                {submitting ? "送信中..." : "添削を送信"}
              </button>
              {assignment.status === "reviewed" && (
                <button
                  type="button"
                  onClick={handleComplete}
                  disabled={submitting}
                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:bg-green-400"
                >
                  完了確認
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Review notes (when reviewed/completed, visible to all) */}
      {assignment.reviewNotes && (
        <div className="mt-6 rounded-lg border border-purple-200 bg-purple-50 p-6 shadow-sm">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-purple-600">
            講師からのコメント
            {assignment.reviewedAt && (
              <span className="ml-2 font-normal normal-case text-purple-400">
                — {new Date(assignment.reviewedAt).toLocaleString("ja-JP")}
              </span>
            )}
          </h3>
          <div className="mt-3 whitespace-pre-wrap text-purple-800">{assignment.reviewNotes}</div>
        </div>
      )}

      {/* Tutor action bar */}
      {isTutor && (
        <div className="mt-6 flex items-center gap-3">
          <a
            href={`/study-plan/assignments/detail/edit/?documentId=${documentId}`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            課題を編集
          </a>
          {assignment.status === "submitted" && (
            <span className="text-sm text-slate-400">生徒の提出を確認して添削してください</span>
          )}
        </div>
      )}
    </div>
  );
}
