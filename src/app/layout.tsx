import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  title: { default: "CampusCupid — Find Your Campus People", template: "%s · CampusCupid" },
  description: "CampusCupid helps UPES Dehradun students find friends, study partners, teammates and meaningful campus connections.",
};
export const viewport: Viewport = { themeColor: "#090711", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-ink text-white antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
