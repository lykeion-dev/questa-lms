"use client";

import { usePathname } from "next/navigation";
import AuthGuard from "@/components/study-plan/AuthGuard";
import StudyPlanNav from "@/components/study-plan/StudyPlanNav";

export default function StudyPlanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/study-plan/login" || pathname === "/study-plan/login/";

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-slate-50">
        <StudyPlanNav />
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
