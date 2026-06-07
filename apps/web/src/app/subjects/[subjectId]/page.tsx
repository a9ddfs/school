import { StudentPage } from "../../../components/student-page";

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { subjectId } = await params;
  return (
    <StudentPage
      title="المادة"
      description={`التدريب والاختبارات الخاصة بالمادة: ${subjectId}`}
    />
  );
}
