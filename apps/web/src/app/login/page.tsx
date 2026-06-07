import Link from "next/link";
import { AuthForm } from "../../components/auth-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="w-full max-w-md rounded-lg border border-blue-100 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-black text-slate-950">تسجيل الدخول</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          استخدم حساب الطالب للوصول إلى الاختبارات والتحديات.
        </p>
        <div className="mt-6">
          <AuthForm mode="login" />
        </div>
        <Link className="mt-4 block text-sm font-bold text-blue-700" href="/register">
          إنشاء حساب جديد
        </Link>
      </section>
    </main>
  );
}
