"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

interface StrapiUser {
  id: number;
  username: string;
  email: string;
  role_type: "student" | "tutor" | "parent" | "admin";
}

interface Message {
  id: number;
  documentId: string;
  subject: string;
  body: string;
  read: boolean;
  createdAt: string;
  sender: StrapiUser | null;
  recipient: StrapiUser | null;
}

type Tab = "inbox" | "sent" | "compose";

export default function MessagesClient() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("inbox");
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<StrapiUser[]>([]);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Compose form
  const [recipientId, setRecipientId] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState("");

  useEffect(() => {
    const u = getAuthUser();
    if (!u) {
      if (typeof window !== "undefined") window.location.href = "/study-plan/login/";
      return;
    }
    setUser(u);
    fetchUsers(u);
    fetchMessages(u, "inbox");
  }, []);

  async function fetchUsers(u: AuthUser) {
    try {
      const res = await fetch(`${API_BASE}/api/users`, {
        headers: { Authorization: `Bearer ${u.jwt}` },
      });
      if (res.ok) setUsers(await res.json());
    } catch { /* ignore */ }
  }

  async function fetchMessages(u: AuthUser, t: Tab) {
    if (t === "compose") return;
    setLoading(true);
    setError("");
    try {
      const filterKey = t === "inbox" ? "recipient" : "sender";
      const populateKey = t === "inbox" ? "sender" : "recipient";
      const res = await fetch(
        `${API_BASE}/api/messages?filters[${filterKey}][id][$eq]=${u.id}&populate=${populateKey}&sort[0]=createdAt:desc`,
        { headers: { Authorization: `Bearer ${u.jwt}` } }
      );
      if (!res.ok) throw new Error("メッセージの取得に失敗");
      const data = await res.json();
      setMessages(data.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラー");
    } finally {
      setLoading(false);
    }
  }

  function switchTab(t: Tab) {
    setTab(t);
    setExpandedId(null);
    setSendSuccess("");
    if (t !== "compose") fetchMessages(user!, t);
  }

  async function handleSend() {
    if (!user || !recipientId || !subject.trim() || !body.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({
          data: {
            subject: subject.trim(),
            body: body.trim(),
            sender: user.id,
            recipient: recipientId,
            read: false,
          },
        }),
      });
      if (!res.ok) throw new Error("送信に失敗");
      setSendSuccess("メッセージを送信しました");
      setSubject("");
      setBody("");
      setRecipientId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラー");
    } finally {
      setSending(false);
    }
  }

  async function markRead(msg: Message) {
    if (!user || msg.read) return;
    try {
      await fetch(`${API_BASE}/api/messages/${msg.documentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.jwt}`,
        },
        body: JSON.stringify({ data: { read: true } }),
      });
    } catch { /* ignore */ }
  }

  function formatDate(d: string): string {
    return new Date(d).toLocaleDateString("ja-JP", {
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit",
    });
  }

  const unreadCount = messages.filter((m) => !m.read).length;
  const otherUsers = users.filter((u) => u.id !== user?.id);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-800">✉️ メッセージ</h1>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      {sendSuccess && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{sendSuccess}</div>
      )}

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          onClick={() => switchTab("inbox")}
          className={`px-4 py-2 text-sm font-medium ${tab === "inbox" ? "border-b-2 border-blue-600 text-blue-700" : "text-slate-500 hover:text-slate-700"}`}
        >
          📥 受信トレイ{unreadCount > 0 && tab !== "inbox" ? ` (${unreadCount})` : ""}
        </button>
        <button
          onClick={() => switchTab("sent")}
          className={`px-4 py-2 text-sm font-medium ${tab === "sent" ? "border-b-2 border-blue-600 text-blue-700" : "text-slate-500 hover:text-slate-700"}`}
        >
          📤 送信済み
        </button>
        <button
          onClick={() => switchTab("compose")}
          className={`px-4 py-2 text-sm font-medium ${tab === "compose" ? "border-b-2 border-blue-600 text-blue-700" : "text-slate-500 hover:text-slate-700"}`}
        >
          ✏️ 新規作成
        </button>
      </div>

      {/* Compose form */}
      {tab === "compose" && (
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">新しいメッセージ</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">宛先 *</label>
              <select
                value={recipientId ?? ""}
                onChange={(e) => setRecipientId(e.target.value ? Number(e.target.value) : null)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                disabled={sending}
              >
                <option value="">選択してください</option>
                {otherUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username} ({u.role_type === "student" ? "生徒" : u.role_type === "tutor" ? "講師" : u.role_type === "parent" ? "保護者" : "管理者"})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">件名 *</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="件名"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                disabled={sending}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">本文 *</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="メッセージ本文"
                rows={6}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                disabled={sending}
              />
            </div>
            <button
              onClick={handleSend}
              disabled={sending || !recipientId || !subject.trim() || !body.trim()}
              className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-blue-400"
            >
              {sending ? "送信中..." : "📤 送信"}
            </button>
          </div>
        </div>
      )}

      {/* Message list */}
      {tab !== "compose" && (
        <>
          {loading ? (
            <div className="flex min-h-[200px] items-center justify-center">
              <p className="text-slate-500">読み込み中...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-[200px] items-center justify-center rounded-lg border-2 border-dashed border-slate-300">
              <p className="text-slate-500">メッセージはまだありません</p>
            </div>
          ) : (
            <div className="space-y-2">
              {messages.map((msg) => {
                const counterpart = tab === "inbox" ? msg.sender : msg.recipient;
                const isExpanded = expandedId === msg.id;
                return (
                  <div
                    key={msg.id}
                    className={`cursor-pointer rounded-lg border p-4 shadow-sm transition-colors ${
                      !msg.read && tab === "inbox"
                        ? "border-blue-200 bg-blue-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                    onClick={() => {
                      setExpandedId(isExpanded ? null : msg.id);
                      if (tab === "inbox") markRead(msg);
                    }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {!msg.read && tab === "inbox" && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                          )}
                          <h3 className={`truncate text-sm ${!msg.read && tab === "inbox" ? "font-bold text-slate-900" : "font-medium text-slate-800"}`}>
                            {msg.subject}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {counterpart?.username || "不明"} • {formatDate(msg.createdAt)}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">
                        {isExpanded ? "▲" : "▼"}
                      </span>
                    </div>
                    {isExpanded && (
                      <div className="mt-3 whitespace-pre-wrap rounded bg-slate-50 p-3 text-sm text-slate-700">
                        {msg.body}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
