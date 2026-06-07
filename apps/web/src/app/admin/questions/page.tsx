import { AdminPage } from "../../../components/admin-page";

export default function AdminQuestionsPage() {
  return (
    <AdminPage
      title="الأسئلة"
      description="بحث وفلترة الأسئلة للمراجعة الإدارية دون عرض الإجابات الحساسة خارج السياق المصرح."
      requiredPermission="admin.questions.manage"
      resourceLabel="أسئلة"
    />
  );
}
