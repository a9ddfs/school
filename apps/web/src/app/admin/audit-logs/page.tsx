import { AdminPage } from "../../../components/admin-page";

export default function AdminAuditLogsPage() {
  return (
    <AdminPage
      title="سجل التدقيق"
      description="استعراض أثر العمليات الإدارية مع بحث وترقيم صفحات ودون كشف بيانات حساسة."
      requiredPermission="admin.audit.read"
      resourceLabel="تدقيق"
    />
  );
}
