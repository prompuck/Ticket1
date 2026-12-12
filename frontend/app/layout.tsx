import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Concert Ticket Booking",
  description: "เลือกคอนเสิร์ต เลือกโซน เลือกที่นั่ง แล้วจองตั๋วได้ในไม่กี่ขั้นตอน",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      {/* suppressHydrationWarning: ส่วนขยายของเบราว์เซอร์บางตัวแอบใส่ attribute ลงบน body */}
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <header className="sticky top-0 z-30 border-b border-line bg-page/85 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="grid size-7 place-items-center rounded-lg bg-brand-600 text-sm">🎫</span>
              TicketHub
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>

        <footer className="border-t border-line px-4 py-5 text-center text-xs text-muted">
          Concert Ticket Booking Demo
        </footer>
      </body>
    </html>
  );
}
