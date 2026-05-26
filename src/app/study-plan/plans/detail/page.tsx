"use client";

import { useEffect, useState } from "react";
import PlanDetailClient from "../[id]/PlanDetailClient";

export default function PlanDetailByDocId() {
  const [documentId, setDocumentId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setDocumentId(params.get("documentId"));
  }, []);

  if (documentId === null) {
    return <p className="py-8 text-center text-slate-500">読み込み中...</p>;
  }

  if (!documentId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">学習計画IDが指定されていません</h2>
        <p className="mt-2 text-sm text-red-600">
          URLに ?documentId= パラメータを指定してください。
        </p>
      </div>
    );
  }

  return <PlanDetailClient id={documentId} />;
}
