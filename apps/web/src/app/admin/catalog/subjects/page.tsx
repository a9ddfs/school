import { AdminPage } from "../../../../components/admin-page";

export default function AdminSubjectsPage() {
  return (
    <AdminPage
      title="المواد"
      description="مراجعة المواد وتصنيفها ضمن الفهرس التعليمي دون تعديل بيانات الأسئلة الأصلية من الواجهة."
      requiredPermission="admin.catalog.manage"
      resourceLabel="مواد"
    />
  );
}
