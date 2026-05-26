"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface HandoutFile {
  id: number;
  url: string;
  name: string;
  mime: string;
  size: number;
  formats?: Record<string, { url: string }>;
}

interface Handout {
  id: number;
  documentId: string;
  title: string;
  description: string;
  file: HandoutFile | null;
  createdAt: string;
  createdBy?: { id: number; username: string };
}

export default function HandoutsClient() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [handouts, setHandouts] = useState<Handout[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isTutorOrAdmin = user?.role_type === "tutor" || user?.role_type === "admin";

  useEffect(() => {
    const u = getAuthUser();
    if (!u) {
      if (typeof window !== "undefined") {
        window.location.href = "/study-plan/login/";
      }
      return;
    }
    setUser(u);
    fetchHandouts(u);
  }, []);

  async function fetchHandouts(u: AuthUser) {
    try {
      setLoading(true);
      const res = await fetch(
        `${API_BASE}/api/handouts?populate=file&sort[0]=createdAt:desc`,
        { headers: { Authorization: `Bearer ${u.jwt}` } }
      );
      if (!res.ok) throw new Error("配布物の取得に失敗");
      const data = await res.json();
      setHandouts(data.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload() {
    if (!title.trim()) { setError("タイトルを入力してください"); return; }
    if (!selectedFile) { setError("ファイルを選択してください"); return; }
    if (!user) return;

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      // Step 1: Upload file
      const formData = new FormData();
      formData.append("files", selectedFile);
      const uploadRes = await fetch(`${API_BASE}/api/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${user.jwt}` },
        body: formData,
      });
      if (!uploadRes.ok) throw new Error("ファイルのアップロードに失敗");
      const uploaded = await uploadRes.json();
      const fileId = uploaded[0]?.id;
      if (!fileId) throw new Error("ファイルIDの取得に失敗");

      // Step 2: Create handout
      const createRes = await fetch(`${API_BASE}/api/handouts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({
          data: {
            title: title.trim(),
            description: description.trim(),
            file: fileId,
          },
        }),
      });
      if (!createRes.ok) {
        const errData = await createRes.json();
        throw new Error(errData.error?.message || "配布物の作成に失敗");
      }

      setSuccess("配布物をアップロードしました");
      setTitle("");
      setDescription("");
      setSelectedFile(null);
      fetchHandouts(user);
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました");
    } finally {
      setUploading(false);
    }
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString("ja-JP", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  }

  function getFileUrl(handout: Handout): string {
    if (!handout.file) return "#";
    const file = handout.file;
    const baseUrl = `${API_BASE}`;
    return file.formats?.thumbnail
      ? `${baseUrl}${file.formats.thumbnail.url}`
      : `${baseUrl}${file.url}`;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-800">📁 配布物</h1>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Upload form — tutors and admins only */}
      {isTutorOrAdmin && (
        <div className="mb-8 rounded-lg border border-blue-200 bg-blue-50 p-6">
          <h2 className="mb-4 text-lg font-semibold text-blue-800">配布物をアップロード</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-blue-700">タイトル *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="配布物のタイトル"
                className="mt-1 w-full rounded-lg border border-blue-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                disabled={uploading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-blue-700">説明</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="説明（任意）"
                rows={3}
                className="mt-1 w-full rounded-lg border border-blue-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                disabled={uploading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-blue-700">ファイル *</label>
              <input
                type="file"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="mt-1 text-sm"
                disabled={uploading}
              />
            </div>
            <button
              onClick={handleUpload}
              disabled={uploading || !title.trim() || !selectedFile}
              className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-blue-400"
            >
              {uploading ? "アップロード中..." : "📤 アップロード"}
            </button>
          </div>
        </div>
      )}

      {/* Handouts list */}
      {loading ? (
        <div className="flex min-h-[200px] items-center justify-center">
          <p className="text-slate-500">読み込み中...</p>
        </div>
      ) : handouts.length === 0 ? (
        <div className="flex min-h-[200px] items-center justify-center rounded-lg border-2 border-dashed border-slate-300">
          <p className="text-slate-500">配布物はまだありません</p>
        </div>
      ) : (
        <div className="space-y-3">
          {handouts.map((handout) => (
            <div
              key={handout.id}
              className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
            >
              {/* File icon */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-2xl">
                {handout.file?.mime?.startsWith("image/") ? "🖼️" : "📄"}
              </div>

              {/* Info */}
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-slate-800">
                  {handout.title}
                </h3>
                {handout.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                    {handout.description}
                  </p>
                )}
                <p className="mt-1 text-xs text-slate-400">
                  追加日: {formatDate(handout.createdAt)}
                  {handout.file && ` • ${formatFileSize(handout.file.size)}`}
                </p>
              </div>

              {/* Download button */}
              {handout.file && (
                <a
                  href={`${API_BASE}${handout.file.url}`}
                  download={handout.file.name}
                  className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ⬇ ダウンロード
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
