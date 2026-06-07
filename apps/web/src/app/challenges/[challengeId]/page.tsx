import { StudentPage } from "../../../components/student-page";

export default async function ChallengeRoomPage({
  params,
}: {
  params: Promise<{ challengeId: string }>;
}) {
  const { challengeId } = await params;
  return (
    <StudentPage
      title="غرفة التحدي"
      description={`غرفة انتظار، لوحة نقاط مباشرة، وحالة الاتصال للتحدي: ${challengeId}`}
    />
  );
}
