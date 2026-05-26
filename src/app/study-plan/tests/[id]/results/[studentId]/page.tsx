import GradingClient from "./GradingClient";

export function generateStaticParams() {
  return [
    { id: "1", studentId: "1" },
    { id: "1", studentId: "2" },
    { id: "2", studentId: "1" },
  ];
}

export default async function GradingPage({ params }: { params: Promise<{ id: string; studentId: string }> }) {
  const { id, studentId } = await params;
  return <GradingClient testId={id} resultId={studentId} />;
}
