import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { Geist } from "next/font/google";
import { Suspense } from "react";
import { Toaster } from "sonner";
import "./globals.css";

const defaultUrl = process.env.VERCEL_URL
 ? `https://${process.env.VERCEL_URL}`
 : "http://localhost:3000";

export const metadata: Metadata = {
 metadataBase: new URL(defaultUrl),
 title: "Orders Management",
 description: "Track orders, products and customers for your store",
};

const geistSans = Geist({
 variable: "--font-geist-sans",
 display: "swap",
 subsets: ["latin"],
});

export default function RootLayout({
 children,
}: Readonly<{
 children: React.ReactNode;
}>) {
 return (
  <html lang="en" suppressHydrationWarning>
   <body className={`${geistSans.className} antialiased relative`}>
    <ThemeProvider
     attribute="class"
     defaultTheme="system"
     enableSystem
     disableTransitionOnChange>
     <Suspense>
      {children}
      <Toaster richColors position="top-center" />
     </Suspense>
    </ThemeProvider>
   </body>
  </html>
 );
}
