import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Questa LMS - 学習管理システム",
  description: "Strapi-powered Learning Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
