import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import "./portal.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap"
});

export const metadata: Metadata = {
  title: "Cravely — Good food, closer to you",
  description: "Discover restaurants and get your favourite meals delivered across Ibadan.",
  applicationName: "Cravely",
  icons: { icon: "/cravely-logo.svg", shortcut: "/cravely-logo.svg" }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={inter.variable}>{children}</body>
    </html>
  );
}