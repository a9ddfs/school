"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";

const navItems = [
  { href: "/dashboard", label: "الرئيسية" },
  { href: "/catalog", label: "المواد" },
  { href: "/exams/new", label: "اختبار" },
  { href: "/challenges", label: "تحديات" },
  { href: "/profile", label: "حسابي" },
];

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();

  return (
    <div className="min-h-screen pb-20 lg:pb-0">
      <header className="sticky top-0 z-20 border-b border-blue-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="font-black text-blue-800">
            بنك الأسئلة
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-slate-600 sm:inline">
              {auth.user?.displayName ?? "زائر"}
            </span>
            {auth.user ? (
              <button
                className="focus-ring rounded-lg border border-blue-200 px-3 py-2 text-sm font-bold text-blue-700"
                onClick={() => void auth.logout().then(() => router.push("/login"))}
              >
                خروج
              </button>
            ) : (
              <Link
                href="/login"
                className="focus-ring rounded-lg bg-blue-700 px-3 py-2 text-sm font-bold text-white"
              >
                دخول
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block">
          <nav className="sticky top-20 space-y-2 rounded-lg border border-blue-100 bg-white p-3 shadow-sm">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`focus-ring block rounded-lg px-3 py-2 text-sm font-bold ${
                  pathname === item.href
                    ? "bg-blue-700 text-white"
                    : "text-slate-700 hover:bg-blue-50"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        <main>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-sky-700">مساحة الطالب</p>
              <h1 className="mt-1 text-2xl font-black text-slate-950 md:text-3xl">
                {title}
              </h1>
            </div>
          </div>
          {children}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-blue-100 bg-white lg:hidden">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`focus-ring px-2 py-3 text-center text-xs font-bold ${
              pathname === item.href ? "text-blue-700" : "text-slate-500"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
