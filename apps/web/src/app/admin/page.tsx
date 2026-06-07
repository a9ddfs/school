import { AdminPage } from "../../components/admin-page";

export default function AdminHomePage() {
  return (
    <AdminPage
      title="الرئيسية"
      description="ملخص إداري آمن لمتابعة المحتوى والمستخدمين وسجلات التدقيق دون عرض أسرار أو تفاصيل داخلية."
      requiredPermission="admin.dashboard.read"
      resourceLabel="نظرة عامة"
    />
  );
}
