import { AdminPage } from "../../../components/admin-page";

export default function AdminMinisterialModelsPage() {
  return (
    <AdminPage
      title="النماذج الوزارية"
      description="إدارة النماذج الوزارية وربط الأسئلة بها من خلال API مصرح ومسجل."
      requiredPermission="admin.ministerial.manage"
      resourceLabel="نماذج"
    />
  );
}
