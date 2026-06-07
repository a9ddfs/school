import { StudentPage } from "../../../components/student-page";

export default async function MinisterialModelPage({
  params,
}: {
  params: Promise<{ modelId: string }>;
}) {
  const { modelId } = await params;
  return (
    <StudentPage
      title="نموذج وزاري"
      description={`تفاصيل النموذج الوزاري وبدء المحاولة: ${modelId}`}
    />
  );
}
