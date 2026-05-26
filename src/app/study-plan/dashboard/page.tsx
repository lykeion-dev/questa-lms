"use client";

import { useEffect, useState } from "react";
import { getAuthUser, logout, type AuthUser } from "@/lib/study-plan-auth";

export default function DashboardPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = getAuthUser();
    if (!u) {
      window.location.href = "/study-plan/login/";
      return;
    }
    setUser(u);
    setLoading(false);
  }, []);

  if (loading) {
    return <p className="p-8 text-center text-slate-500">読み込み中...</p>;
  }

  if (!user) return null;

  function handleLogout() {
    logout();
    window.location.href = "/study-plan/login/";
  }

  const roleLabels: Record<string, string> = {
    student: "生徒",
    tutor: "講師",
    parent: "保護者",
    admin: "管理者",
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">ダッシュボード</h2>
          <p className="mt-1 text-slate-500">
            ようこそ、{user.username}さん（{roleLabels[user.role_type] || user.role_type}）
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100"
        >
          ログアウト
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {user.role_type === "student" && <StudentMenu />}
        {user.role_type === "tutor" && <TutorMenu />}
        {user.role_type === "parent" && <ParentMenu />}
        {user.role_type === "admin" && <AdminMenu />}
      </div>
    </div>
  );
}

function MenuCard({
  href,
  icon,
  title,
  desc,
  color,
}: {
  href: string;
  icon: string;
  title: string;
  desc: string;
  color: string;
}) {
  return (
    <a
      href={href}
      className={`block rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md`}
    >
      <span className={`text-3xl ${color}`}>{icon}</span>
      <h3 className="mt-3 text-lg font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{desc}</p>
    </a>
  );
}

function StudentMenu() {
  return (
    <>
      <MenuCard href="/study-plan/plans/" icon="📋" title="自習計画" desc="今週の学習計画を確認" color="text-blue-500" />
      <MenuCard href="/study-plan/lessons/" icon="📝" title="課題一覧" desc="未提出・提出済みの課題を確認" color="text-green-500" />
      <MenuCard href="/study-plan/plans/" icon="📊" title="学習進捗" desc="自分の学習状況を確認" color="text-purple-500" />
    </>
  );
}

function TutorMenu() {
  return (
    <>
      <MenuCard href="/study-plan/lessons/" icon="📝" title="課題管理" desc="課題の作成・編集" color="text-blue-500" />
      <MenuCard href="/study-plan/tests/" icon="📥" title="提出確認" desc="生徒の提出物を確認・採点" color="text-green-500" />
      <MenuCard href="/study-plan/students/" icon="👨‍🎓" title="生徒一覧" desc="担当生徒の進捗を確認" color="text-purple-500" />
      <MenuCard href="/study-plan/plans/" icon="📋" title="学習計画" desc="学習計画の管理" color="text-amber-500" />
    </>
  );
}

function ParentMenu() {
  return (
    <>
      <MenuCard href="/study-plan/plans/" icon="📊" title="学習進捗" desc="お子様の学習状況を確認" color="text-blue-500" />
      <MenuCard href="/study-plan/lessons/" icon="📝" title="課題状況" desc="課題の提出状況を確認" color="text-green-500" />
      <MenuCard href="/study-plan/plans/" icon="📋" title="学習計画" desc="今週の計画を確認" color="text-purple-500" />
    </>
  );
}

function AdminMenu() {
  return (
    <>
      <MenuCard href="/study-plan/students/" icon="👨‍🎓" title="生徒管理" desc="生徒の一覧・詳細" color="text-blue-500" />
      <MenuCard href="/study-plan/tutors/" icon="👨‍🏫" title="講師管理" desc="講師の一覧" color="text-purple-500" />
      <MenuCard href="/study-plan/plans/" icon="📋" title="学習計画" desc="全計画の管理" color="text-green-500" />
    </>
  );
}
