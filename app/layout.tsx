import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "前端转全栈 · Node.js + Next.js 学习指南",
    template: "%s · 前端转全栈",
  },
  description:
    "面向前端开发者的 Node.js 全栈转型教学站。覆盖 Node 核心、Next.js 后端能力、HTTP/REST、鉴权安全、SQL 与 MySQL、ORM、缓存队列与部署。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
