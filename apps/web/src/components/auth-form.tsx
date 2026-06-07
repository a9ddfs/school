"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const auth = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "login") {
      await auth.login(username, password);
    } else {
      await auth.register({ username, password, displayName, email });
    }
    router.push("/dashboard");
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      <label className="block">
        <span className="text-sm font-bold text-slate-700">اسم المستخدم</span>
        <input
          className="focus-ring mt-2 w-full rounded-lg border border-blue-100 bg-white px-3 py-3"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
      </label>
      {mode === "register" ? (
        <>
          <label className="block">
            <span className="text-sm font-bold text-slate-700">الاسم</span>
            <input
              className="focus-ring mt-2 w-full rounded-lg border border-blue-100 bg-white px-3 py-3"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-slate-700">البريد</span>
            <input
              className="focus-ring mt-2 w-full rounded-lg border border-blue-100 bg-white px-3 py-3"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
            />
          </label>
        </>
      ) : null}
      <label className="block">
        <span className="text-sm font-bold text-slate-700">كلمة المرور</span>
        <input
          className="focus-ring mt-2 w-full rounded-lg border border-blue-100 bg-white px-3 py-3"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          type="password"
          required
        />
      </label>
      {auth.error ? (
        <p className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          {auth.error}
        </p>
      ) : null}
      <button
        className="focus-ring w-full rounded-lg bg-blue-700 px-4 py-3 font-bold text-white disabled:opacity-60"
        disabled={auth.loading}
      >
        {auth.loading
          ? "جاري المعالجة..."
          : mode === "login"
            ? "دخول"
            : "إنشاء الحساب"}
      </button>
    </form>
  );
}
