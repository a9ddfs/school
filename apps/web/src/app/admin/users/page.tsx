import { AdminPage } from "../../../components/admin-page";

export default function AdminUsersPage() {
  return (
    <AdminPage
      title="المستخدمون"
      description="متابعة المستخدمين وحالاتهم دون عرض كلمات مرور أو رموز أو أسرار جلسات."
      requiredPermission="admin.users.manage"
      resourceLabel="مستخدمون"
    />
  );
}
