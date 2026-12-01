import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "預約連結",
  description: "3 分鐘開好預約頁，訂金防放鳥。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant-TW">
      <body>{children}</body>
    </html>
  );
}
