import Footer from "@/components/global/Footer";
import Header from "@/components/global/Header";
import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { Geist } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const defaultUrl = process.env.VERCEL_URL
 ? `https://${process.env.VERCEL_URL}`
 : "http://localhost:3000";

export const metadata: Metadata = {
 metadataBase: new URL(defaultUrl),
 title: "Next.js and Supabase Starter Kit",
 description: "The fastest way to build apps with Next.js and Supabase",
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
   <body
    className={`${geistSans.className} antialiased min-h-dvh flex flex-col relative`}>
    <ThemeProvider
     attribute="class"
     defaultTheme="system"
     enableSystem
     disableTransitionOnChange>
     <Header />
     <main className="flex-1 flex flex-col">{children}</main>
     <Footer />
     <Toaster richColors position="top-center" />
    </ThemeProvider>
   </body>
  </html>
 );
}
