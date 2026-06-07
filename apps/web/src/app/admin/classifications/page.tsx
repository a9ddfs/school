import { AdminPage } from "../../../components/admin-page";

export default function AdminClassificationsPage() {
  return (
    <AdminPage
      title="تصنيفات الأسئلة"
      description="مراجعة تصنيفات الأسئلة وربطها بالفهرس التعليمي مع الحفاظ على سجل تدقيق واضح."
      requiredPermission="admin.questions.manage"
      resourceLabel="تصنيفات"
    />
  );
}
