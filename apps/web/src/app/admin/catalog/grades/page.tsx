import { AdminPage } from "../../../../components/admin-page";

export default function AdminGradesPage() {
  return (
    <AdminPage
      title="الصفوف"
      description="مراجعة الصفوف التعليمية وإنشاء التعديلات بعد تأكيد المستخدم وتسجيل أثر التدقيق."
      requiredPermission="admin.catalog.manage"
      resourceLabel="صفوف"
    />
  );
}
