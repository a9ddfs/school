import { AdminPage } from "../../../components/admin-page";

export default function AdminSystemStatusPage() {
  return (
    <AdminPage
      title="حالة النظام"
      description="متابعة حالة API وقاعدة البيانات وRedis عبر استجابات صحية مختصرة وآمنة."
      requiredPermission="admin.system.read"
      resourceLabel="نظام"
    />
  );
}
