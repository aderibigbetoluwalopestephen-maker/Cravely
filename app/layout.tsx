import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import "./portal.css";
import ThemeControl from "@/components/theme-control";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap"
});

export const metadata: Metadata = {
  title: "Cravely — Good food, closer to you",
  description: "Discover restaurants and get your favourite meals delivered across Ibadan.",
  applicationName: "Cravely",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        {children}
        <ThemeControl />
      </body>
    </html>
  );
}
