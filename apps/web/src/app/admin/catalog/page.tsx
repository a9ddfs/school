import { AdminPage } from "../../../components/admin-page";

export default function AdminCatalogPage() {
  return (
    <AdminPage
      title="الفهرس التعليمي"
      description="إدارة بنية الصفوف والمسارات والمواد والوحدات والدروس عبر API مصرح فقط."
      requiredPermission="admin.catalog.read"
      resourceLabel="الفهرس"
    />
  );
}
