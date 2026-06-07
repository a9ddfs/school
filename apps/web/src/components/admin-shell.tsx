"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "./auth-provider";
import { EmptyState, SkeletonRows, StatusPill } from "./ui";

const adminNavItems = [
  { href: "/admin", label: "الرئيسية" },
  { href: "/admin/catalog", label: "الفهرس" },
  { href: "/admin/catalog/grades", label: "الصفوف" },
  { href: "/admin/catalog/tracks", label: "المسارات" },
  { href: "/admin/catalog/subjects", label: "المواد" },
  { href: "/admin/catalog/units", label: "الوحدات" },
  { href: "/admin/catalog/lessons", label: "الدروس" },
  { href: "/admin/classifications", label: "التصنيفات" },
  { href: "/admin/questions", label: "الأسئلة" },
  { href: "/admin/ministerial-models", label: "النماذج الوزارية" },
  { href: "/admin/users", label: "المستخدمون" },
  { href: "/admin/audit-logs", label: "سجل التدقيق" },
  { href: "/admin/system-status", label: "حالة النظام" },
];

function hasAdminPermission(permissions: string[], requiredPermission: string) {
  return (
    permissions.includes(requiredPermission) ||
    permissions.includes("admin.manage") ||
    permissions.includes("admin.roles.manage") ||
    permissions.includes("*")
  );
}

export function AdminShell({
  title,
  requiredPermission,
  children,
}: {
  title: string;
  requiredPermission: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const allowed =
    !!auth.user && hasAdminPermission(auth.user.permissions, requiredPermission);

  useEffect(() => {
    if (!auth.user && !auth.loading) {
      router.replace("/login");
    }
  }, [auth.loading, auth.user, router]);

  if (!auth.user) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <SkeletonRows />
      </main>
    );
  }

  if (!allowed) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <EmptyState
          title="لا تملك صلاحية فتح لوحة الإدارة"
          body="واجهة الويب تمنع الوصول هنا، ويجب أن يرفض API أي طلب إداري غير مصرح به أيضًا."
        />
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/admin" className="font-black text-slate-950">
            إدارة بنك الأسئلة
          </Link>
          <div className="flex items-center gap-2">
            <StatusPill label="صلاحيات إدارية" tone="green" />
            <button
              className="focus-ring rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700"
              onClick={() => void auth.logout().then(() => router.push("/login"))}
            >
              خروج
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[17rem_1fr]">
        <aside className="hidden lg:block">
          <nav className="sticky top-20 space-y-1 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            {adminNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`focus-ring block rounded-lg px-3 py-2 text-sm font-bold ${
                  pathname === item.href
                    ? "bg-slate-950 text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        <main>
          <div className="mb-5">
            <p className="text-sm font-bold text-sky-700">لوحة الإدارة</p>
            <h1 className="mt-1 text-2xl font-black text-slate-950 md:text-3xl">
              {title}
            </h1>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
