import Link from "next/link";

export function StatusPill({
  label,
  tone = "blue",
}: {
  label: string;
  tone?: "blue" | "green" | "amber";
}) {
  const toneClass =
    tone === "green"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : tone === "amber"
        ? "border-amber-200 bg-amber-50 text-amber-700"
        : "border-blue-200 bg-blue-50 text-blue-700";
  return (
    <span
      className={`inline-flex min-h-8 items-center rounded-full border px-3 text-sm font-semibold ${toneClass}`}
    >
      {label}
    </span>
  );
}

export function AppCard({
  title,
  body,
  href,
  meta,
}: {
  title: string;
  body: string;
  href: string;
  meta?: string;
}) {
  return (
    <Link
      href={href}
      className="focus-ring block rounded-lg border border-blue-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-bold text-slate-950">{title}</h3>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sky-50 text-sm font-black text-sky-700">
          {title.slice(0, 1)}
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">{body}</p>
      {meta ? <p className="mt-4 text-xs font-bold text-blue-700">{meta}</p> : null}
    </Link>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-dashed border-blue-200 bg-blue-50/60 p-6 text-center">
      <p className="font-bold text-slate-900">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
    </div>
  );
}

export function SkeletonRows() {
  return (
    <div className="space-y-3" aria-label="جاري التحميل">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-20 animate-pulse rounded-lg bg-gradient-to-l from-blue-50 via-white to-blue-50"
        />
      ))}
    </div>
  );
}
