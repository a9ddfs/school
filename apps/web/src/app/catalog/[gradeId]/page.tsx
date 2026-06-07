import { StudentPage } from "../../../components/student-page";

export default async function GradePage({
  params,
}: {
  params: Promise<{ gradeId: string }>;
}) {
  const { gradeId } = await params;
  return (
    <StudentPage
      title="مواد الصف"
      description={`استعراض مواد الصف المحدد: ${gradeId}`}
    />
  );
}
