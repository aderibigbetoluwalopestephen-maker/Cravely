import type { Metadata } from "next";
import "./globals.css";
import "./portal.css";

export const metadata: Metadata = {
  title: "Cravely — Good food, closer to you",
  description: "Discover restaurants and get your favourite meals delivered across Ibadan.",
  applicationName: "Cravely",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}