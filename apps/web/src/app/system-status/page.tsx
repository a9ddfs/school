import { StudentPage } from "../../components/student-page";

export default function SystemStatusPage() {
  return (
    <StudentPage
      title="حالة النظام"
      description="فحص صحة API وقاعدة البيانات وRedis والاتصال اللحظي."
    />
  );
}
