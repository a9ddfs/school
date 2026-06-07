import { AdminPage } from "../../../../components/admin-page";

export default function AdminTracksPage() {
  return (
    <AdminPage
      title="المسارات"
      description="إدارة المسارات التعليمية وربطها بالصفوف المناسبة عبر واجهات الإدارة."
      requiredPermission="admin.catalog.manage"
      resourceLabel="مسارات"
    />
  );
}
