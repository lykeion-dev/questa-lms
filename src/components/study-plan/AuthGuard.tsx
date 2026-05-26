"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";

type Role = AuthUser["role_type"];

interface AuthGuardProps {
  /** Roles allowed to access this page. Empty = any authenticated user. */
  allowedRoles?: Role[];
  children: React.ReactNode;
}

export default function AuthGuard({ allowedRoles, children }: AuthGuardProps) {
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined); // undefined = checking

  useEffect(() => {
    const u = getAuthUser();
    setUser(u);

    if (!u) {
      // Not logged in → redirect to login
      window.location.href = "/study-plan/login/";
      return;
    }

    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(u.role_type)) {
      // Wrong role → redirect to login with error
      alert("このページにアクセスする権限がありません。");
      window.location.href = "/study-plan/login/";
    }
  }, [allowedRoles]);

  // Still checking auth
  if (user === undefined) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-slate-500">認証確認中...</p>
      </div>
    );
  }

  // Not logged in (redirect will happen)
  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-slate-500">ログインページへ移動中...</p>
      </div>
    );
  }

  // Wrong role (redirect will happen)
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role_type)) {
    return null;
  }

  return <>{children}</>;
}
