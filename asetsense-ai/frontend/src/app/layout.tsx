import type { Metadata } from "next";
import Sidebar from "@/components/Sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: "AsetSense AI — Sistem Manajemen Aset & BMN Multi-Agen",
  description:
    "Optimasi utilisasi perangkat laboratorium & BMN berbasis agen cerdas, data science, dan Human-in-the-Loop.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="font-sans antialiased flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="flex-1 min-w-0 overflow-x-hidden p-6 lg:p-8">
          {children}
        </main>
      </body>
    </html>
  );
}
