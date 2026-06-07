import Link from "next/link";
import { AuthForm } from "../../components/auth-form";

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="w-full max-w-md rounded-lg border border-blue-100 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-black text-slate-950">حساب طالب جديد</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          لا يتم حفظ رمز الدخول في localStorage؛ الجلسة النشطة تبقى في الذاكرة.
        </p>
        <div className="mt-6">
          <AuthForm mode="register" />
        </div>
        <Link className="mt-4 block text-sm font-bold text-blue-700" href="/login">
          لدي حساب بالفعل
        </Link>
      </section>
    </main>
  );
}
