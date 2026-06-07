import { AdminPage } from "../../../../components/admin-page";

export default function AdminLessonsPage() {
  return (
    <AdminPage
      title="الدروس"
      description="إدارة الدروس والفلاتر والبحث مع تأكيد أي إجراء مؤثر قبل طلب API."
      requiredPermission="admin.catalog.manage"
      resourceLabel="دروس"
    />
  );
}
