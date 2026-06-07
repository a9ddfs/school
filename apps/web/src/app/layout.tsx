import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "../components/auth-provider";
import { PwaRegister } from "../components/pwa-register";

export const metadata: Metadata = {
  title: "منصة بنك الأسئلة",
  description: "واجهة الطلاب لمنصة بنك الأسئلة",
  applicationName: "بنك الأسئلة",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "بنك الأسئلة",
  },
};

export const viewport: Viewport = {
  themeColor: "#1565d8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <AuthProvider>
          {children}
          <PwaRegister />
        </AuthProvider>
      </body>
    </html>
  );
}
