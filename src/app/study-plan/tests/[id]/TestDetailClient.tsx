"use client";

import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "@/lib/study-plan-auth";
import TestTakeClient from "./TestTakeClient";

export default function TestDetailClient({ id }: { id: string }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(getAuthUser());
  }, []);

  if (!user) {
    return <p className="p-8 text-center text-slate-500">読み込み中...</p>;
  }

  // All roles use TestTakeClient for now (tutor view can be added later)
  return <TestTakeClient id={id} />;
}
