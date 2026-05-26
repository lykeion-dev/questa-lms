"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";
import TestsClient from "./TestsClient";
import StudentTestsClient from "./StudentTestsClient";
import ParentTestsClient from "./ParentTestsClient";

export default function TestsPageClient() {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(getAuthUser());
  }, []);

  if (!user) {
    return <p className="p-8 text-center text-slate-500">読み込み中...</p>;
  }

  switch (user.role_type) {
    case "tutor":
    case "admin":
      return <TestsClient />;
    case "student":
      return <StudentTestsClient />;
    case "parent":
      return <ParentTestsClient />;
    default:
      return <TestsClient />;
  }
}
