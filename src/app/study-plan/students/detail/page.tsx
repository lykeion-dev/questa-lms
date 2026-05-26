"use client";

import { useEffect, useState } from "react";
import StudentDetailClient from "./StudentDetailClient";

export default function StudentDetailPage() {
  const [documentId, setDocumentId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const docId = params.get("documentId");
    setDocumentId(docId);
  }, []);

  if (!documentId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-800">生徒IDが指定されていません</h2>
        <p className="mt-2 text-sm text-red-600">
          URLに ?documentId= パラメータを指定してください。
        </p>
      </div>
    );
  }

  return <StudentDetailClient documentId={documentId} />;
}
