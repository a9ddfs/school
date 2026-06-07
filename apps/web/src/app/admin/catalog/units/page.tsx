import { AdminPage } from "../../../../components/admin-page";

export default function AdminUnitsPage() {
  return (
    <AdminPage
      title="الوحدات"
      description="تنظيم وحدات المواد ومتابعة حالة الربط والتدقيق قبل إرسال أي تعديل."
      requiredPermission="admin.catalog.manage"
      resourceLabel="وحدات"
    />
  );
}
