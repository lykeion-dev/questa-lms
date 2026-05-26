"use client";

import { useEffect, useState } from "react";
import { getAuthUser, logout, type AuthUser } from "@/lib/study-plan-auth";
import { usePathname } from "next/navigation";

interface NavItem {
  label: string;
  href: string;
  icon: string;
  roles: AuthUser["role_type"][]; // empty = all authenticated
}

const navItems: NavItem[] = [
  { label: "ダッシュボード", href: "/study-plan/", icon: "📊", roles: [] },
  { label: "生徒一覧", href: "/study-plan/students/", icon: "👨‍🎓", roles: ["tutor", "admin"] },
  { label: "学習計画", href: "/study-plan/plans/", icon: "📋", roles: ["tutor", "admin"] },
  { label: "課題", href: "/study-plan/assignments/", icon: "📄", roles: [] },
  { label: "授業", href: "/study-plan/lessons/", icon: "📚", roles: ["tutor", "admin"] },
  { label: "コース", href: "/study-plan/courses/", icon: "📋", roles: ["tutor", "admin"] },
  { label: "予約", href: "/study-plan/bookings/", icon: "📅", roles: ["parent", "admin"] },
  { label: "テスト", href: "/study-plan/tests/", icon: "📝", roles: [] },
  { label: "配布物", href: "/study-plan/handouts/", icon: "📁", roles: [] },
  { label: "メッセージ", href: "/study-plan/messages/", icon: "✉️", roles: [] },
  { label: "お知らせ", href: "/study-plan/notifications/", icon: "🔔", roles: [] },
  { label: "管理画面", href: "/study-plan/admin/", icon: "⚙️", roles: ["admin", "tutor"] },
];

const roleLabels: Record<AuthUser["role_type"], string> = {
  admin: "管理者",
  tutor: "講師",
  student: "生徒",
  parent: "保護者",
};

export default function StudyPlanNav() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setUser(getAuthUser());
  }, []);

  function handleLogout() {
    logout();
    window.location.href = "/study-plan/login/";
  }

  if (!user) return null;

  const visibleItems = navItems.filter(
    (item) => item.roles.length === 0 || item.roles.includes(user.role_type)
  );

  function isActive(href: string) {
    if (href === "/study-plan/") return pathname === "/study-plan" || pathname === "/study-plan/";
    return pathname.startsWith(href);
  }

  return (
    <>
      {/* Mobile header bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
        <span className="text-sm font-semibold text-slate-800">📚 学習の管理</span>
        <div className="w-9" />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo area */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <span className="text-2xl">📚</span>
          <div>
            <h1 className="text-sm font-bold text-slate-800">学習の管理</h1>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto rounded p-1 text-slate-400 hover:text-slate-600 lg:hidden"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {visibleItems.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive(item.href)
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* User menu */}
        <div className="border-t border-slate-200 px-4 py-3">
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-50"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-700">{user.username}</p>
                <p className="text-xs text-slate-400">{roleLabels[user.role_type]}</p>
              </div>
              <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>

            {/* Dropdown */}
            {menuOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-full rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                <div className="border-b border-slate-100 px-4 py-2">
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                  </svg>
                  ログアウト
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
